#!/usr/bin/env python3
"""rollout.py — per-turn eval trace, so quality is a NUMBER not a vibe.

Borrowed discipline from plan-a-date: every turn appends one structured line to
memory/<user>/rollout.jsonl. That log is the substrate the design's metrics are
computed from — nothing is eyeballed.

THE CENTRAL HYPOTHESIS we are testing: the three-component loop — Capture →
Resonate → **Invite** — is what *opens up* the conversation. So the headline
metric is not "was memory correct", it's whether the loop actually got the person
to keep going and go deeper.

Per turn, the agent logs which beats fired and what the user did NEXT:
  - beat_invite   : did this reply end with an Invite (open prompt / reflective
                    space), vs. a flat closed answer?
  - user_continued: did the user send another substantive message after it?
  - user_deepened : did they open a NEW thread or go deeper (not just "yeah"/"ok")?

The hypothesis test = continuation/deepening rate on turns WITH an Invite vs.
turns WITHOUT one. If Invite opens conversations, the lift is positive.

Support metrics (guardrails, not the point): retrieval rate, write rate,
premature-advice rate, language match.

    rollout.py --user u --lang zh_TW \\
      --invite true --resonate true --continued true --deepened true \\
      --retrieved false --candidates 0 --written 0 --advice false
    rollout.py --user u --metrics          # aggregate -> the scorecard + hypothesis lift
"""
from __future__ import annotations

import argparse
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import memory as M  # noqa: E402


def _path(user: str) -> str:
    return os.path.join(M._user_dir(user), "rollout.jsonl")


def append(user: str, row: dict) -> None:
    path = _path(user)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "a", encoding="utf-8") as f:
        f.write(json.dumps(row, ensure_ascii=False) + "\n")


def _bool(s: str) -> bool:
    return str(s).lower() in ("1", "true", "yes", "y")


def load(user: str) -> list[dict]:
    path = _path(user)
    if not os.path.exists(path):
        return []
    with open(path, encoding="utf-8") as f:
        return [json.loads(ln) for ln in f if ln.strip()]


def _rate(rows: list[dict], k: str) -> float | None:
    return round(sum(1 for r in rows if r.get(k)) / len(rows), 3) if rows else None


def metrics(rows: list[dict]) -> dict:
    """Aggregate the trace + test the loop hypothesis (pure)."""
    n = len(rows)
    if not n:
        return {"turns": 0}

    # --- THE HYPOTHESIS: does Invite open the conversation? ---
    with_invite = [r for r in rows if r.get("invite")]
    without_invite = [r for r in rows if not r.get("invite")]
    cont_with = _rate(with_invite, "continued")
    cont_without = _rate(without_invite, "continued")
    lift = (round(cont_with - cont_without, 3)
            if cont_with is not None and cont_without is not None else None)

    return {
        "turns": n,
        "hypothesis_invite_opens_convo": {
            "continuation_with_invite": cont_with,
            "continuation_without_invite": cont_without,
            "lift": lift,   # >0 supports the hypothesis
            "deepen_rate_with_invite": _rate(with_invite, "deepened"),
            "invite_rate": _rate(rows, "invite"),
        },
        "conversation": {
            "continuation_rate": _rate(rows, "continued"),
            "deepen_rate": _rate(rows, "deepened"),
            "resonate_rate": _rate(rows, "resonate"),
        },
        "guardrails": {
            "advice_rate": _rate(rows, "advice"),
            "retrieval_rate": _rate(rows, "retrieved"),
            "write_rate": _rate(rows, "written_any"),
            "lang_match_rate": _rate(rows, "lang_ok"),
            "avg_candidates": round(sum(r.get("candidates", 0) for r in rows) / n, 2),
        },
        "by_lang": _by_lang(rows),
    }


def _by_lang(rows: list[dict]) -> dict:
    """Continuation lift broken out per language — so we can see the loop works
    natively in zh_CN / zh_TW / ja_JP, not just en_US."""
    out = {}
    langs = {r.get("lang") for r in rows if r.get("lang")}
    for lg in sorted(langs):
        sub = [r for r in rows if r.get("lang") == lg]
        wi = [r for r in sub if r.get("invite")]
        wo = [r for r in sub if not r.get("invite")]
        cw, co = _rate(wi, "continued"), _rate(wo, "continued")
        out[lg] = {
            "turns": len(sub),
            "continuation_lift": (round(cw - co, 3) if cw is not None and co is not None else None),
            "lang_match_rate": _rate(sub, "lang_ok"),
        }
    return out


def main(argv=None) -> int:
    p = argparse.ArgumentParser(description="Per-turn eval trace + metrics.")
    p.add_argument("--user", required=True)
    p.add_argument("--metrics", action="store_true", help="print aggregate instead of logging")
    p.add_argument("--lang", default="en_US")
    # loop beats + what the user did next (the hypothesis signals)
    p.add_argument("--invite", default="false", help="did the reply end with an Invite?")
    p.add_argument("--resonate", default="false", help="did the reply resonate (reflect meaning)?")
    p.add_argument("--continued", default="false", help="did the user reply again substantively?")
    p.add_argument("--deepened", default="false", help="did the user go deeper / open a new thread?")
    p.add_argument("--lang-ok", dest="lang_ok", default="true", help="did the reply match the user's language?")
    # support signals
    p.add_argument("--retrieved", default="false")
    p.add_argument("--candidates", type=int, default=0)
    p.add_argument("--written", type=int, default=0)
    p.add_argument("--advice", default="false")
    args = p.parse_args(argv)

    if args.metrics:
        print(json.dumps(metrics(load(args.user)), ensure_ascii=False, indent=2))
        return 0

    append(args.user, {
        "lang": args.lang,
        "invite": _bool(args.invite),
        "resonate": _bool(args.resonate),
        "continued": _bool(args.continued),
        "deepened": _bool(args.deepened),
        "lang_ok": _bool(args.lang_ok),
        "retrieved": _bool(args.retrieved),
        "candidates": args.candidates,
        "written": args.written,
        "written_any": args.written > 0,
        "advice": _bool(args.advice),
    })
    print(json.dumps({"ok": True}))
    return 0


if __name__ == "__main__":
    sys.exit(main())
