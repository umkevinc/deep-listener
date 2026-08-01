# DONE — plugin-marketplace install verified

The one-line `/plugin marketplace add` install is **verified working** as of the
plugin-layout fix. `marketplace.json` is committed and the README leads with the
marketplace command.

## What it took (for the record)

The repo originally used the *project* layout (`.claude/skills/`, `.claude/agents/`),
which works for a local project but is wrong for a **distributable plugin**. The
fixes:

1. **Plugin-root layout** — components live at `skills/` and `agents/`, not under
   `.claude/`. Claude Code auto-discovers them there.
2. **`plugin.json` is metadata only** — declaring `skills`/`agents` alongside a
   root `source` triggers "conflicting manifests". Auto-discovery handles them.
3. **`author` is an object** — `{ "name": "...", "url": "..." }`, not a string.
   `claude plugin validate .` catches this.
4. **Memory store lives at `~/.claude/deep-listener/memory`** — the plugin installs
   to a read-only cache, so the store needs a stable writable home
   (override with `CHAT_MEMORY_ROOT`).

## Validate before every release

```sh
claude plugin validate .    # schema-checks plugin.json, marketplace.json, frontmatter
python3 -m pytest           # pure-core logic
```

Both must pass. `claude plugin validate` is the deterministic, CI-safe check for
the plugin structure itself.
