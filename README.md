# deep-listener

A Claude Code skill for conversations that make a person feel **heard**.

Most assistants optimize for information density — they pack every reply with
facts, options, and next steps. `deep-listener` optimizes for something else:
**emotional value**. It runs a hidden three-component loop on every turn to make
you feel understood first, and draw you out, rather than rushing to solve.

> **The premise:** a conversation isn't an exchange of information — it's an
> exchange of emotional value. Understand first; solve only when asked.

Supports **English (en_US), Simplified Chinese (zh_CN), Traditional Chinese
(zh_TW), and Japanese (ja_JP)** — natively, not as translation.

---

## The idea: a three-component loop

Everything in this skill is support for one small loop, run silently on every turn:

| Component | What it does |
|-----------|--------------|
| **1. Capture** | Find the single most meaningful thread — the emotionally charged word, the recurring subject, the thing left unresolved. |
| **2. Resonate** | Reply so the person feels understood. Reflect the *feeling*, not the words. Don't jump to advice. |
| **3. Invite** | Continue the same thread with one open prompt, a reflective statement, or intentional space. |

**The hypothesis:** the third component — **Invite** — is what *opens up* the
conversation. A reply that resonates and then leaves a real opening gets the
person to keep going and go deeper, where a flat, closed answer shuts it down.
The skill logs every turn so this is a measurable number, not a vibe (see
[Testing the hypothesis](#testing-the-hypothesis)).

The loop stays **invisible** — the agent sounds like a friend who's paying
attention, never a therapist narrating its steps.

## Memory that grows slowly, on purpose

Most of what's said in a conversation is weather, not climate. *"I'm tired today"*
should evaporate; *"I prefer concise answers"* should stick. So memory is biased
toward forgetting:

- **Working memory** — the conversation itself. No scratchpad.
- **Intraday memory** — a per-day holding pen. Observations land here first as
  *candidates*; nothing is trusted on first sight.
- **Long-term memory** — semi-structured, earned. A daily/per-session
  **compaction** pass promotes only what proved stable, reinforces agreements,
  and **logs conflicts while keeping both** (so oscillating preferences don't
  cause style thrash).

Memory is retrieved *rarely* (only when the conversation lacks needed context) and
written *quietly* (off the reply path, by a separate extraction pass).

## Install

This is a Claude Code plugin/skill. Copy it where Claude Code discovers skills:

```sh
# project-local
cp -r deep-listener/.claude/skills/deep-listener   .claude/skills/
cp -r deep-listener/.claude/agents/memory-extractor.md .claude/agents/

# or user-global
cp -r deep-listener/.claude/skills/deep-listener   ~/.claude/skills/
cp -r deep-listener/.claude/agents/memory-extractor.md ~/.claude/agents/
```

## Use

```
/deep-listener
```

Then just talk. Invoke it once at the start of a chat; every message after is a
normal turn. It will reply in your language and, over sessions, start to remember
the stable things about you.

Ask *"what do you remember about me?"* any time to see your memory; say
*"forget that"* to delete it.

## Testing the hypothesis

Every turn is logged to `memory/<user>/rollout.jsonl` — which loop beats fired,
and what you did next. Aggregate it into the scorecard:

```sh
python3 .claude/skills/deep-listener/scripts/rollout.py --user <you> --metrics
```

The headline number is the **Invite-lift**: continuation rate on turns *with* an
Invite minus turns *without* one, broken out per language. Positive lift supports
the bet that the loop opens conversations up.

## How it's built

| Piece | Role |
|-------|------|
| `.claude/skills/deep-listener/SKILL.md` | The main agent — the loop, the rules, the language handling. |
| `.claude/agents/memory-extractor.md` | A subagent for cold, structured memory extraction — kept separate so it never stiffens the warm prose. |
| `scripts/memory.py` | The two-tier store: read / write / show / forget. CJK-aware retrieval. |
| `scripts/compaction.py` | Promote / reinforce / conflict-keep-both / discard / forward. |
| `scripts/rollout.py` | Per-turn eval trace → the hypothesis lift + per-language scorecard. |

Scripts are pure-core / thin-CLI (standard-library Python, zero install), so the
same functions lift straight into a server when this graduates from a prototype
skill to a hosted API app.

See [`docs/design.html`](docs/design.html) for the full engineering design note,
and [`CLAUDE.md`](CLAUDE.md) for maintainer conventions.

## Status

Prototype (Phase 1). This is the harness to **prove and measure the behavior**.
A Claude Code skill has no per-turn hook, so memory housekeeping relies on the
model following the spec, and compaction runs between sessions. Once the
hypothesis holds, the pure-core logic ports to a real runtime.

## License

MIT — see [LICENSE](LICENSE).
