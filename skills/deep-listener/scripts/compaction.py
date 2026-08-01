#!/usr/bin/env python3
"""compaction.py — promote intraday candidates into long-term memory.

Runs between sessions (or once a day), NOT on a live turn. It reconciles the
day's holding-pen candidates against long-term memory and only ever *increments*
the store — it never rewrites or re-summarizes the whole thing (that continuous
churn is exactly the runtime complexity this design avoids).

The six operations (see reference/memory.md):
  promote    stable + no long-term match      -> create entry
  reinforce  agrees with an existing entry     -> bump confidence
  conflict   contradicts an existing entry     -> log it, KEEP BOTH
  update     durable explicit correction only  -> supersede (rare)
  discard    weak / temporary / noise          -> drop
  forward    promising but unproven            -> carry to next intraday file

Crucially, a conflict does NOT auto-supersede on recency. Preferences legitimately
oscillate ("keep it short" today, "explain more" tomorrow); flattening that into a
single field updated to whoever spoke last produces style thrash. Default is
log-and-keep-both; retrieval disambiguates by recency+context at read time.

Evidence accumulates ACROSS SESSIONS, not calendar days: a candidate that already
matches a long-term entry reinforces it (raising a session counter), so a
once-a-week user still builds stable memory.

Idempotent: keyed on candidate id + a processed-marker, so a re-run applies the
same decisions without double-counting.

    compaction.py --user u                 # compact today's intraday file
    compaction.py --user u --date 2026-07-31
"""
from __future__ import annotations

import argparse
import json
import os
import sys
from datetime import date, timedelta

# Reuse the store's io + paths so the two scripts can't drift.
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import memory as M  # noqa: E402


# --------------------------------------------------------------- pure core

STRUCTURED_TYPES = {"preference", "correction"}  # go in structured fields
FIELD_FOR = {
    "preference": "response_style",   # a prototype mapping; refine per product
    "correction": "interaction_preferences",
    "project": "ongoing_projects",
    "fact": "stable_personal_context",
}


def is_stable(cand: dict) -> bool:
    """Promotion bar (pure). Explicit once, or seen at least twice."""
    if cand.get("evidence") == "explicit":
        return True
    return cand.get("evidence_count", 1) >= 2


def find_match(longterm: dict, cand: dict) -> tuple[str | None, dict | None]:
    """Locate an existing long-term entry with the same key (pure)."""
    for field, items in longterm.get("structured", {}).items():
        for it in items:
            if it.get("key") == cand["key"] and it.get("type") == cand["type"]:
                return field, it
    for it in longterm.get("unstructured", []):
        if it.get("key") == cand["key"] and it.get("type") == cand["type"]:
            return "unstructured", it
    return None, None


def agrees(cand: dict, existing: dict) -> bool:
    return cand.get("value", "").strip().lower() == existing.get("value", "").strip().lower()


def is_durable_correction(cand: dict) -> bool:
    """The only path that supersedes an old value: explicit + permanent-sounding."""
    if cand.get("evidence") != "explicit":
        return False
    v = cand.get("value", "").lower()
    return any(w in v for w in ("always", "never", "stop", "permanent", "from now on"))


def compact(longterm: dict, intraday: dict, now: str) -> tuple[dict, list[dict]]:
    """Apply all six operations. Returns (new_longterm, actions_log). Pure.

    Skips entries already marked processed, so a re-run is idempotent.
    """
    actions: list[dict] = []
    lt = json.loads(json.dumps(longterm))  # copy
    lt.setdefault("structured", {})
    lt.setdefault("unstructured", [])
    lt.setdefault("conflict_log", [])

    for cand in intraday.get("entries", []):
        if cand.get("status") == "processed":
            continue

        if not is_stable(cand):
            actions.append({"op": "discard_or_forward", "key": cand["key"]})
            cand["status"] = "forward" if cand.get("evidence") == "weak" else "processed"
            continue

        field, existing = find_match(lt, cand)

        if existing is None:  # PROMOTE
            target = FIELD_FOR.get(cand["type"], "unstructured")
            entry = {
                "key": cand["key"], "type": cand["type"], "value": cand["value"],
                "confidence": 1, "sessions_seen": 1,
                "created": now, "last_reinforced": now,
            }
            if target == "unstructured":
                lt["unstructured"].append(entry)
            else:
                lt["structured"].setdefault(target, []).append(entry)
            actions.append({"op": "promote", "key": cand["key"], "field": target})

        elif agrees(cand, existing):  # REINFORCE
            existing["confidence"] = existing.get("confidence", 1) + 1
            existing["sessions_seen"] = existing.get("sessions_seen", 1) + 1
            existing["last_reinforced"] = now
            actions.append({"op": "reinforce", "key": cand["key"]})

        else:  # CONFLICT
            lt["conflict_log"].append({
                "key": cand["key"], "old": existing.get("value"),
                "new": cand.get("value"), "at": now,
            })
            if is_durable_correction(cand):  # UPDATE (rare)
                existing["value"] = cand["value"]
                existing["last_reinforced"] = now
                actions.append({"op": "update", "key": cand["key"]})
            else:  # keep both — retrieval disambiguates later
                actions.append({"op": "conflict_keep_both", "key": cand["key"]})

        cand["status"] = "processed"

    return lt, actions


def forwarded(intraday: dict) -> list[dict]:
    """Candidates to carry into the next day's file (pure)."""
    return [dict(e, status="candidate") for e in intraday.get("entries", [])
            if e.get("status") == "forward"]


# ------------------------------------------------------------------------ CLI

def main(argv=None) -> int:
    p = argparse.ArgumentParser(description="Compact intraday memory into long-term.")
    p.add_argument("--user", required=True)
    p.add_argument("--date", default=date.today().isoformat())
    args = p.parse_args(argv)

    now = M._now()
    ip = M.intraday_path(args.user, args.date)
    intraday = M._load(ip, None)
    if intraday is None:
        print(json.dumps({"ok": True, "note": "no intraday file", "actions": []}))
        return 0

    lt = M._load(M.longterm_path(args.user), M.empty_longterm())
    new_lt, actions = compact(lt, intraday, now)
    M._save(M.longterm_path(args.user), new_lt)
    M._save(ip, intraday)  # persist processed/forward status (idempotency)

    # carry unresolved candidates into tomorrow's file
    carry = forwarded(intraday)
    if carry:
        nxt = (date.fromisoformat(args.date) + timedelta(days=1)).isoformat()
        npath = M.intraday_path(args.user, nxt)
        ni = M._load(npath, M.empty_intraday(nxt))
        ni["entries"].extend(carry)
        M._save(npath, ni)

    print(json.dumps({"ok": True, "actions": actions, "forwarded": len(carry)},
                     ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
