# Memory model (loaded on demand)

The full two-tier memory design. The main SKILL.md carries the summary; this is
the reference for the details of promotion, conflict handling, and privacy.

## Why two tiers

Most of what's said in a conversation is weather, not climate. "I'm tired today"
should evaporate; "I prefer concise answers" should stick. So memory is biased
toward forgetting: observations are captured cheaply, held tentatively in
**intraday** memory, and promoted to **long-term** only after they prove stable.
Permanence is earned, not granted on first mention.

## Tier 1 — intraday (the holding pen)

`memory/<user>/intraday-YYYY-MM-DD.json`. One file per user per day. Every
candidate lands here first with `status: "candidate"` and an `evidence` grade
(`explicit` / `repeated` / `weak`) plus an `evidence_count` that a recurring
observation bumps within the day. Nothing here is trusted yet.

## Tier 2 — long-term (earned permanence)

`memory/<user>/long-term.json`. Semi-structured:

- `structured` — a few fields for common durable preferences, so updates are
  simple: `response_style`, `interaction_preferences`, `ongoing_projects`,
  `stable_personal_context`. Fields fill in gradually as the product evolves.
- `unstructured` — free text for valuable observations that don't yet deserve a
  schema.
- `conflict_log` — contradictions, kept visible instead of silently overwritten.

Retrieval (`memory.py read`) returns the **smallest relevant slice**, never the
whole store, so prompts stay short and stale memory can't dominate the live chat.

## Compaction — the six operations

Runs between sessions (or daily), off any live turn. It only *increments* — never
rewrites the whole store.

| Op | When |
|----|------|
| **promote**   | stable candidate, no long-term match → new entry |
| **reinforce** | agrees with an existing entry → raise confidence + sessions_seen |
| **conflict**  | contradicts an existing entry → log it, **keep both** |
| **update**    | durable explicit correction only → supersede (rare) |
| **discard**   | weak / temporary / noise → drop |
| **forward**   | promising but unproven → carry into tomorrow's file |

### Conflicts don't auto-supersede on recency

Preferences legitimately oscillate ("keep it short" today, "explain more"
tomorrow). Flattening that into one field updated to whoever spoke last causes
**style thrash** — the voice flips day to day. So the default on conflict is
**log-and-keep-both**, and retrieval disambiguates by recency + context at read
time. Only a durable, explicit correction ("stop asking me that — always")
supersedes the old value.

### Evidence accrues across sessions, not days

"Daily" is a default. Compaction runs per-user relative to *their* activity, and
promotion counts **sessions**, not calendar days — so a once-a-week user still
builds stable memory. `sessions_seen` on a long-term entry is the cross-session
counter.

## Stability heuristics (promotion bar)

| Signal | Weight |
|--------|--------|
| Explicit preference statement | High |
| Direct correction | High |
| Repeats across turns | Medium–High |
| Repeats across sessions | Very High |
| One-off remark | Low |
| Unconfirmed inference | Very Low |

Prototype rule (`is_stable`): explicit once, **or** seen ≥2 times.

## Privacy, retention, user control

- **Visibility** — the store is human-readable; `memory.py show` reads it back
  plainly when the user asks "what do you remember about me?"
- **Correction & deletion** — `memory.py forget --key K` deletes a key across
  **all** tiers (intraday, long-term, and future reads), honoring "forget this".
- **Retention** — long-term entries carry `last_reinforced`; a decay pass can drop
  entries untouched for a long window. Intraday files are ephemeral once compacted.
- **Sensitivity** — the extractor refuses health specifics, credentials, and
  third-party personal data unless the user is explicitly setting a durable
  preference. Bias toward forgetting is also a bias toward not hoarding.
