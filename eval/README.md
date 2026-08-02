# eval/ — the /dl-test evaluation harness (runnable)

The **runnable** eval engine. Design lives in `docs/proposal/dl-test-design.html`
and `docs/proposal/eval-design-automatic.html`; this is the code that executes it.

## `dl-sweep.workflow.js`

A Claude Code **Workflow** script (JS, run via the Workflow tool — not `node`). It
runs the real **two-agent loop** eval over a set of persona × model cells and
produces rubric-scored records.

Pipeline per cell: **converse → truncate → judge**

1. **Converse** — a real two-agent loop: an independent **persona subagent**
   (knows trait + scenario, *not* the listener's method) and the **model under
   test** (knows the method, *not* the persona) alternate turn-by-turn, each
   seeing only the transcript. The conversation *emerges*; neither authors the
   other. `MAX_TURNS` is a backstop, not a target.
   - Persona framing is honest data-generation (no role-play) — avoids the
     refuse-as-Claude / drift-to-assistant failure modes.
   - **Persona meta-leak retry:** if a persona line breaks character
     (`personaBroke`), it's regenerated (up to 3×). The persona is the instrument;
     it must stay in character.
2. **Truncate** (`truncateToSubstantive`) — deterministic **code**, no model: cut
   the trailing goodbye/echo stall so only the substantive conversation is scored.
   A conversation ends where the first run of ≥2 closing/echo user turns begins;
   one trailing user line is kept for the final `felt_heard` read. *(This exists
   because a hard length cap manufactures dead "Night." turns that otherwise
   contaminate `deepen_rate` — see the research journal.)*
3. **Judge** — Claude-as-judge scores each agent turn on the rubric
   (`docs/proposal/rubric.html`): per-criterion + `felt_heard` + `turn_score`.

## Run it

Via the Workflow tool (Claude Code), not a shell:
```
Workflow({ scriptPath: "eval/dl-sweep.workflow.js" })
```
Edit `PERSONAS` / `MODELS` / `MAX_TURNS` at the top to scope a run. It returns
scored records + a by-model aggregate; persist them into `data/` (see
`data/README.md`).

## Config knobs (top of the file)

- `MAX_TURNS` — safety backstop for conversation length (default 15; kept low
  because length is observational-only and it controls per-cell agent-call count).
- `PERSONAS` — `{slug, lang, who, carrying, band}` cells.
- `MODELS` — `deep-listener` / `default-claude` / `qwen3-4b`.

## Batching — stay under the 1000-agent workflow cap

The **1000-agent cap is per workflow RUN** (one Workflow invocation), not a
parallelism limit — parallel vs. sequential within one run share the same budget.
A two-agent loop costs ~2 calls/turn, so the full 36-cell sweep (~1,400+ calls) can
exceed 1000 in a single run. Fix: split across **separate workflow launches**, each
gets a fresh 1000 budget. `dl-sweep-full.workflow.js` takes `args={batch, nBatches}`:

```
Workflow({ scriptPath: "eval/dl-sweep-full.workflow.js", args: {batch:0, nBatches:2} })  # cells 0–17
Workflow({ scriptPath: "eval/dl-sweep-full.workflow.js", args: {batch:1, nBatches:2} })  # cells 18–35
```
Each is a separate run (its own budget, its own `runid` suffix `-b0of2` / `-b1of2`);
merge the records after. Default (`nBatches:1`) = all 36 in one run.

## Provenance note

Runs are numbered (`runid`). Keep this script's meaningful changes in git so a
`runid` maps to a known version of the harness — the results are only reproducible
if the engine that produced them is versioned. (run-0002 used an earlier *scripted*
one-shot generator; run-0003+ use this two-agent loop. See the research journal for
the methodology history.)
