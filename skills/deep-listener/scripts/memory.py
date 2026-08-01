#!/usr/bin/env python3
"""memory.py — the two-tier memory store over the filesystem.

The directory tree IS the store. Each user gets a folder; intraday candidates
live in a per-day file; earned-permanent facts live in one long-term file.

    memory/<user>/
      intraday-YYYY-MM-DD.json   # today's candidates (the holding pen)
      long-term.json             # promoted, stable memory

Design (see reference/memory.md):
  - Writes land in intraday first as CANDIDATES — nothing is trusted on first sight.
  - Retrieval returns the smallest relevant subset of long-term memory, never the
    whole store, so prompts stay short and stale memory can't dominate the chat.
  - Compaction (compaction.py) is what promotes intraday -> long-term.

Pure core (load/save/gate/rank/upsert) is plain functions, unit-testable offline;
the CLI at the bottom is a thin wrapper. This split is deliberate: the same core
functions drop straight into a server when this graduates from skill to API app.

    memory.py read  --user u --query "how they like replies" --limit 5
    memory.py write --user u --type preference --key response_style \
                    --value "prefers concise replies" --evidence explicit
    memory.py show  --user u          # dump long-term (for "what do you remember?")
    memory.py forget --user u --key response_style   # delete across tiers
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys
from datetime import date

# Root of the store. A stable, writable location that survives plugin installs
# (the plugin itself lives in a read-only cache dir, so memory can't live beside
# the scripts). Overridable via CHAT_MEMORY_ROOT so tests / a server point elsewhere.
ROOT = os.environ.get("CHAT_MEMORY_ROOT") or os.path.join(
    os.path.expanduser("~"), ".claude", "deep-listener", "memory",
)


# ----------------------------------------------------------------- paths / io

def _user_dir(user: str) -> str:
    safe = re.sub(r"[^A-Za-z0-9_.@-]", "_", user or "default")
    return os.path.join(ROOT, safe)


def intraday_path(user: str, day: str | None = None) -> str:
    day = day or date.today().isoformat()
    return os.path.join(_user_dir(user), f"intraday-{day}.json")


def longterm_path(user: str) -> str:
    return os.path.join(_user_dir(user), "long-term.json")


def _load(path: str, default):
    if not os.path.exists(path):
        return default
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def _save(path: str, data) -> None:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    os.replace(tmp, path)  # atomic


def empty_intraday(day: str) -> dict:
    return {"date": day, "entries": []}


def empty_longterm() -> dict:
    return {"structured": {}, "unstructured": [], "conflict_log": []}


# --------------------------------------------------------------- pure core: write

VALID_EVIDENCE = {"explicit", "repeated", "weak"}


VALID_LANGS = {"en_US", "zh_CN", "zh_TW", "ja_JP"}


def make_candidate(*, type: str, key: str, value: str, evidence: str,
                   quote: str = "", lang: str = "en_US", now: str) -> dict:
    """Build one intraday candidate entry (pure).

    `value`/`quote` are stored in the user's own language; `lang` tags which one
    so it reads back naturally. `key` is a language-neutral slug so the same
    concept matches across languages (a zh_TW user and their en_US session both
    key 'response_style').
    """
    ev = evidence if evidence in VALID_EVIDENCE else "weak"
    return {
        "id": f"{key}-{now}",
        "type": type,
        "key": key,
        "value": value,
        "lang": lang if lang in VALID_LANGS else "en_US",
        "evidence": ev,
        "evidence_count": 1,
        "quote": quote,
        "first_seen": now,
        "last_seen": now,
        "status": "candidate",
    }


def upsert_candidate(intraday: dict, cand: dict) -> dict:
    """Add a candidate, or reinforce an existing same-key one (pure).

    Reinforcement is the whole reason intraday tracks evidence: a preference
    that recurs within the day gets its count bumped, which is what later lets
    compaction judge it stable.
    """
    for e in intraday["entries"]:
        if e["key"] == cand["key"] and e["type"] == cand["type"]:
            e["evidence_count"] += 1
            e["last_seen"] = cand["last_seen"]
            # upgrade evidence strength if the new sighting is stronger
            order = {"weak": 0, "repeated": 1, "explicit": 2}
            if order[cand["evidence"]] > order[e["evidence"]]:
                e["evidence"] = cand["evidence"]
            if e["evidence_count"] >= 2 and e["evidence"] == "weak":
                e["evidence"] = "repeated"
            return e
    intraday["entries"].append(cand)
    return cand


# --------------------------------------------------------------- pure core: read

_STOP = set("a an the of to for and or is are how what when i you they me my your "
            "do does like about with".split())

# CJK ranges: Han, Hiragana, Katakana, fullwidth. Kept explicit so the tokenizer
# works for zh_CN / zh_TW / ja_JP as well as en_US.
_CJK = (
    r"一-鿿"   # CJK Unified (Han — Chinese hanzi / Japanese kanji)
    r"぀-ゟ"   # Hiragana
    r"゠-ヿ"   # Katakana
    r"㐀-䶿"   # CJK Extension A
    r"＀-￯"   # fullwidth forms
)
_WORD_RE = re.compile(rf"[a-z0-9]+|[{_CJK}]")


def _tokens(s: str) -> set[str]:
    """Language-agnostic tokens.

    Latin/digits tokenize on word runs (with stopwords dropped); CJK has no
    spaces, so each Han/kana character is its own token plus every adjacent
    bigram — overlap on shared characters is what makes keyword retrieval work
    for Chinese and Japanese, where whole "words" rarely repeat verbatim.
    """
    low = (s or "").lower()
    toks: set[str] = set()
    cjk_run: list[str] = []

    def flush():
        # add unigrams + bigrams of the current CJK run, then reset it
        for i, ch in enumerate(cjk_run):
            toks.add(ch)
            if i + 1 < len(cjk_run):
                toks.add(ch + cjk_run[i + 1])
        cjk_run.clear()

    for m in _WORD_RE.finditer(low):
        t = m.group(0)
        if len(t) == 1 and re.match(rf"[{_CJK}]", t):
            cjk_run.append(t)
        else:
            flush()
            if t not in _STOP:
                toks.add(t)
    flush()
    return toks


def retrieve(longterm: dict, query: str, limit: int) -> list[dict]:
    """Return the smallest relevant slice of long-term memory (pure).

    Deliberately dumb keyword overlap — a prototype gate. It never returns the
    whole store: no query, or no overlap, yields nothing rather than everything,
    because flooding the prompt with stale memory is worse than a miss.
    """
    q = _tokens(query)
    if not q:
        return []
    flat: list[tuple[float, dict]] = []
    for field, items in longterm.get("structured", {}).items():
        for it in items:
            score = len(q & _tokens(f"{it.get('key','')} {it.get('value','')} {field}"))
            if score:
                flat.append((score, {**it, "field": field}))
    for it in longterm.get("unstructured", []):
        score = len(q & _tokens(it.get("value", it.get("text", ""))))
        if score:
            flat.append((score, {**it, "field": "unstructured"}))
    flat.sort(key=lambda x: x[0], reverse=True)
    return [it for _, it in flat[:limit]]


# ------------------------------------------------------------------------ CLI

def _now() -> str:
    # Timestamp is provided by the OS at CLI time only; core functions take it as
    # an arg so they stay pure and testable.
    from datetime import datetime, timezone
    return datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")


def cmd_write(a) -> None:
    path = intraday_path(a.user)
    intraday = _load(path, empty_intraday(date.today().isoformat()))
    cand = make_candidate(type=a.type, key=a.key, value=a.value,
                          evidence=a.evidence, quote=a.evidence_quote or "",
                          lang=a.lang, now=_now())
    saved = upsert_candidate(intraday, cand)
    _save(path, intraday)
    print(json.dumps({"ok": True, "entry": saved}, ensure_ascii=False))


def cmd_read(a) -> None:
    lt = _load(longterm_path(a.user), empty_longterm())
    hits = retrieve(lt, a.query, a.limit)
    print(json.dumps({"results": hits}, ensure_ascii=False, indent=2))


def cmd_show(a) -> None:
    lt = _load(longterm_path(a.user), empty_longterm())
    print(json.dumps(lt, ensure_ascii=False, indent=2))


def cmd_forget(a) -> None:
    """Honor 'forget this' across every tier — the privacy requirement."""
    removed = 0
    lt = _load(longterm_path(a.user), empty_longterm())
    for field in list(lt.get("structured", {})):
        before = len(lt["structured"][field])
        lt["structured"][field] = [x for x in lt["structured"][field]
                                   if x.get("key") != a.key]
        removed += before - len(lt["structured"][field])
    lt["unstructured"] = [x for x in lt.get("unstructured", [])
                          if x.get("key") != a.key]
    _save(longterm_path(a.user), lt)
    # and today's intraday
    ip = intraday_path(a.user)
    if os.path.exists(ip):
        intr = _load(ip, empty_intraday(date.today().isoformat()))
        before = len(intr["entries"])
        intr["entries"] = [e for e in intr["entries"] if e["key"] != a.key]
        removed += before - len(intr["entries"])
        _save(ip, intr)
    print(json.dumps({"ok": True, "removed": removed}, ensure_ascii=False))


def main(argv=None) -> int:
    p = argparse.ArgumentParser(description="Two-tier conversational memory store.")
    sub = p.add_subparsers(dest="cmd", required=True)

    w = sub.add_parser("write", help="add/reinforce an intraday candidate")
    w.add_argument("--user", required=True)
    w.add_argument("--type", required=True,
                   choices=["preference", "fact", "project", "correction"])
    w.add_argument("--key", required=True)
    w.add_argument("--value", required=True)
    w.add_argument("--evidence", default="weak", choices=sorted(VALID_EVIDENCE))
    w.add_argument("--evidence-quote", dest="evidence_quote", default="")
    w.add_argument("--lang", default="en_US", choices=sorted(VALID_LANGS),
                   help="language the value/quote are written in")
    w.set_defaults(func=cmd_write)

    r = sub.add_parser("read", help="retrieve a small relevant slice of long-term memory")
    r.add_argument("--user", required=True)
    r.add_argument("--query", required=True)
    r.add_argument("--limit", type=int, default=5)
    r.set_defaults(func=cmd_read)

    s = sub.add_parser("show", help="dump long-term memory")
    s.add_argument("--user", required=True)
    s.set_defaults(func=cmd_show)

    fg = sub.add_parser("forget", help="delete a key across all tiers")
    fg.add_argument("--user", required=True)
    fg.add_argument("--key", required=True)
    fg.set_defaults(func=cmd_forget)

    args = p.parse_args(argv)
    args.func(args)
    return 0


if __name__ == "__main__":
    sys.exit(main())
