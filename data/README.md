# data/ — the accumulating conversation + rubric store

Append-only store of `/dl-test` conversations and their Claude-as-judge rubric
results. It **accumulates across runs** and becomes the training data: **SFT now,
DPO later**. Raw conversations are expensive to generate and are **never
regenerated** — re-judging writes new `scored/` files against the same `raw/`.

Design reviewed by the RLHF/DPO panel (see `docs/proposal/rubric-review.md` lineage).
The two load-bearing rules: **model is a field, not a folder** (so cross-model and
DPO joins are one glob), and the **train/held-out split is a committed artifact
enforced at build time** (so leakage is an error, not a convention).

## Layout

```
data/
  raw/       <persona>.<lang>.<model>.<runid>.json   # conversation turns ONLY — never regenerate
  scored/    <persona>.<lang>.<model>.<runid>.json   # per-turn rubric result + summary (re-judgeable)
  scorecards/<runid>.json                            # per-run aggregate, by model × language × turn-bucket
  runs.jsonl                                         # manifest — one row per run, full provenance
  splits/personas.json                               # COMMITTED — persona → train | eval
  sft/v<N>/{targets.jsonl, manifest.json}            # SFT training-ready extract (built from scored/)
  dpo/pairs/v<N>/{pairs.jsonl, manifest.json}        # DPO preference pairs (future)
  README.md
```

`data/` is gitignored (generated, grows large). **Committed exceptions:** this
README and `splits/`. Models are a field: `deep-listener`, `default-claude`,
`qwen3-4b`.

## Keys & identity

- **cell** = `(persona, lang, model, runid)` — one conversation. The filename.
- **context_id** = `hash(persona + turn-prefix up to k)` — stamped on every turn.
  This is the **cross-model join key** (same context, different model) *and* the
  **DPO alignment key** (multiple candidate completions at the same branch point).
  DPO pair-building = group by `context_id`, rank by score, emit chosen/rejected.
- **split** = `train | eval` — from `splits/personas.json`, by whole persona.

## Schemas

Every JSON carries `schema_version`.

### raw/ — conversation only
```json
{ "schema_version": 1, "persona": "undervalued-at-work", "lang": "en_US",
  "model": "deep-listener", "runid": "run-0001",
  "turns": [ { "i": 1, "context_id": "…", "user": "…", "agent": "…" }, … ] }
```

### scored/ — per-turn rubric result (per candidate agent turn)
```json
{ "schema_version": 1, "cell": "undervalued-at-work.en_US.deep-listener.run-0001",
  "persona": "…", "lang": "…", "model": "…", "runid": "…", "split": "train",
  "judge_model": "claude", "judge_prompt_hash": "…",
  "turns": [ {
    "i": 2, "context_id": "…", "prompt_context": "…full prefix…", "completion": "…agent line…",
    "critique": "…in the turn's language…",
    "per_criterion": {                       // NOT just the scalar — DPO margins & Invite-lift need this
      "resonate_confirm": 1, "question_stance": 1,
      "jump_to_solve": 0, "hijack": 0, "narrator_leak": 0, "lang_native": 0, "question_run": 0 },
    "turn_score": 2,
    "felt_heard": true                       // ★ outcome, read from turn i+1
  } ],
  "summary": { "agent_turns": 6, "resonate_confirm_rate": 1.0, "echo_rate": 0.83,
    "probe_rate": 0.0, "deepen_rate": 0.83, "net_score": 1.83, "by_bucket": {…} } }
```

### runs.jsonl — manifest (one row per run, full provenance)
```json
{ "runid": "run-0001", "timestamp": "2026-08-01T…", "schema_version": 1,
  "models": ["deep-listener","default-claude"], "personas": ["undervalued-at-work"],
  "git_sha": "…", "skill_version": "…", "seed": 0,
  "gen_params": { "turns": 6, "temperature": … }, "gen_params_hash": "…",
  "judge_model": "claude", "judge_prompt_hash": "…", "notes": "first 2-way run" }
```

### sft/v<N>/manifest.json — versioned dataset provenance
```json
{ "version": 1, "built_from_runids": ["run-0001", …], "source": "deep-listener only",
  "filter": { "min_net_score": …, "require_felt_heard": true },
  "dedup": { "method": "normalized-turn-hash", "collisions_removed": … },
  "rows": …, "split_asserted": "train-only" }
```

## Invariants (enforced by builders)

1. **Never regenerate raw.** A new run writes new files with a new `runid`; nothing
   is overwritten. Re-judging writes new `scored/`, keeps `raw/`.
2. **No eval leakage.** SFT/DPO builders read `splits/personas.json` and **hard-assert
   no `split=eval` rows**. Eval/scorecards report on held-out personas only where
   intended; never mix.
3. **Dedup before training.** Hash normalized turn text; record collisions in the
   dataset manifest so a chatty teacher can't over-represent.
4. **Provenance is mandatory.** Every run appends a `runs.jsonl` row with git_sha,
   skill_version, model_snapshot, seed, and judge_prompt_hash — so teacher-favoring
   judge drift and non-reproducibility are auditable.
5. **DPO needs multi-sample.** Single-sample generation leaves `dpo/` empty by
   construction. A multi-sample mode re-runs from a saved `context_id` prefix to
   spawn N completions at chosen (mid-weighted) positions.
