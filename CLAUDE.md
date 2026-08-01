# deep-listener — maintainer notes

This repo is `deep-listener`, a Claude Code **skill** (skill + one subagent +
pure-Python scripts) for conversations that make a person feel heard. The design
is the source of truth — read `docs/design.html` before changing behavior.

## The one idea

A hidden **three-component loop** runs on every turn: **Capture → Resonate →
Invite**. Everything else (memory, compaction, eval) is support. The loop must
stay **invisible** — never named or narrated to the user.

**The hypothesis under test:** the *Invite* component is what opens the
conversation up. `rollout.py` measures it as the **Invite-lift** (continuation
with Invite − without). That number is what proves or kills the design — don't
change loop behavior without checking the lift.

## Conventions

- **Pure core, thin shell.** All logic (tokenize, gate, promote, conflict-resolve,
  metrics) lives in pure functions; the CLIs are thin wrappers. This is deliberate:
  the same functions lift into a server when this graduates from skill to API app.
  Keep it that way — no business logic in `argparse` handlers.
- **Standard library only.** Python 3, `urllib` over `requests`, zero install. A
  contributor clones and runs `pytest` with nothing to set up.
- **Quantify quality work — name the number, move the number.** No behavior change
  ships on vibes. Before a change to the loop or memory judgment, answer:
  1. **Test** — what pytest proves the deterministic part is correct?
  2. **Number** — what metric in `rollout.py --metrics` quantifies "better"
     (Invite-lift, continuation rate, memory precision, lang-match)? Report
     before → after. A test says "it does what I coded"; the number says "it's
     measurably better at what we care about."
- **Bias toward forgetting.** When unsure whether to persist something, don't. A
  missed candidate is cheap (it recurs); a false one is costly (it pollutes memory
  and the prompt). The write gate and extractor both encode this.
- **Conflicts don't auto-supersede.** On a memory conflict, log and keep both;
  retrieval disambiguates by recency+context. Only a durable explicit correction
  supersedes. Never flatten oscillating preferences into a last-writer-wins field.
- **Runtime state is not committed.** `memory/<user>/` is scratch (per-user memory
  + rollout traces), gitignored like a database.

## Language support

Supports **en_US, zh_CN, zh_TW, ja_JP**. Three places this matters:
1. **Replies** — the agent mirrors the user's language and script (Traditional for
   zh_TW, never Simplified). Native register, not translation.
2. **Retrieval** — `memory.py`'s tokenizer is CJK-aware (Han/kana unigrams +
   bigrams). Latin-only tokenizing silently returns zero matches for Chinese/
   Japanese — that was a real bug; don't regress it. Any tokenizer change needs a
   CJK-overlap test.
3. **Storage** — memory `value`/`quote` are stored in the user's language with a
   `lang` tag; `key` is a language-neutral slug so a concept matches across a
   user's languages.

## Layout

```
skills/deep-listener/      # plugin-root layout (NOT .claude/ — this is a distributable plugin)
  SKILL.md                 # the main agent: the loop, rules, language, memory ops
  reference/memory.md      # two-tier model, compaction, privacy (loaded on demand)
  scripts/
    memory.py              # store: read/write/show/forget; CJK tokenizer; pure core
    compaction.py          # promote/reinforce/conflict-keep-both/discard/forward
    rollout.py             # per-turn eval trace -> Invite-lift + per-lang scorecard
agents/
  memory-extractor.md      # subagent: cold structured extraction, isolated context
docs/
  design.html              # the full engineering design note (source of truth)
  design-v1-summary.html   # the original brainstorm summary
memory/                    # RUNTIME scratch — gitignored
```

## Scripts — env + entry points

All scripts honor `CHAT_MEMORY_ROOT` (defaults to `./memory`). Test with it set to
a temp dir so runs don't touch real memory.

```sh
memory.py     write|read|show|forget --user <id> ...
compaction.py --user <id> [--date YYYY-MM-DD]
rollout.py    --user <id> [--metrics] [beat/outcome flags]
```

## Roadmap

- **Phase 1 (here):** skill as prototype + eval harness. Prove the Invite-lift.
- **Phase 2:** port pure-core to a hosted API app with a real per-turn loop, a DB,
  and a compaction cron. The SKILL.md becomes the server's system prompt verbatim.
- **Tests:** a `tests/` pytest suite for the pure core (tokenizer overlap,
  promote/conflict logic, hypothesis-lift math) is the next thing to add.
