# Contributing to deep-listener

Thanks for wanting to help. deep-listener stays deliberately small — the bar for
new code is "does this make the conversation feel more heard, or the memory more
trustworthy?"

## Getting set up

```sh
git clone https://github.com/umkevinc/deep-listener
cd deep-listener
python3 -m pytest        # all tests should pass, nothing to install
```

Everything is standard-library Python 3.10+. There are no dependencies, and there
shouldn't be — `urllib` over `requests`, and so on.

## Conventions (see `CLAUDE.md` for the full version)

- **Pure core, thin CLI.** Logic lives in pure functions; the `argparse` handlers
  are thin wrappers. This keeps the core testable and portable.
- **Every behavior change needs a test.** If you touch the memory logic or the
  retrieval tokenizer, add a case. CJK retrieval in particular is easy to regress —
  the tokenizer must keep matching Chinese/Japanese, not just Latin text.
- **Bias toward forgetting.** When unsure whether to persist something, don't.
- **Keep the loop invisible.** Changes to `SKILL.md` should never make the agent
  narrate its own steps.

## Adding a language

The four supported languages are wired through the prompts (`SKILL.md`,
`memory-extractor.md`) and the retrieval tokenizer (`scripts/memory.py`). To add
one: extend the language guidance in both prompts, add its script ranges to the
tokenizer's `_CJK`/word regex if needed, add it to `VALID_LANGS`, and add a
retrieval-overlap test.

## Submitting

Fork, branch, make sure `pytest` is green, and open a PR describing what changes
and — for any behavior change — the before/after number it moves.
