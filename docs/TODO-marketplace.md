# TODO — verify & restore the plugin-marketplace install

The `marketplace.json` manifest is **held out of the repo** until the one-line
plugin install is verified to actually work. Once verified, restore the manifest
and the install command, and commit them together.

## Why it's held

`/plugin marketplace add umkevinc/deep-listener` makes an external claim. We don't
want the README promising an install path that hasn't been confirmed. So the repo
currently ships **manual install only**, with a "coming soon" note.

## The held file

`marketplace.json` was moved to the session scratchpad:

```
/private/tmp/claude-503/-Users-kaichen-cheng-workspace-oai-hack-chatting-agent/b33b7caa-b0d4-46a7-a666-f317918d6bb1/scratchpad/marketplace.json.held
```

> Scratchpad is session-temporary — if it's gone, the manifest can be
> regenerated from `.claude-plugin/plugin.json` + the git history of this commit.

## Steps to verify (do these when ready)

1. Restore the manifest locally:
   ```sh
   cp "<scratchpad>/marketplace.json.held" .claude-plugin/marketplace.json
   ```
2. Test against the LOCAL repo first (no push needed):
   ```
   /plugin marketplace add ~/workspace-oai-hack/deep-listener
   /plugin install deep-listener@deep-listener
   ```
   Confirm `/deep-listener` shows up and runs.
3. If it works, also test the remote form once pushed:
   ```
   /plugin marketplace add umkevinc/deep-listener
   ```

## Once verified

- Restore `.claude-plugin/marketplace.json`.
- Put the one-line install back at the top of the README's **Install** section
  (above the manual `git clone` fallback), and drop the "coming soon" note.
- Commit both together, e.g.:
  `feat: plugin-marketplace install (verified)`

---
_Ping Claude to do the restore + commit — it has the context._
