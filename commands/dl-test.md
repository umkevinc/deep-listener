---
description: Run a tester persona against a model, score the log with Claude-as-judge, write a rubric result.
argument-hint: <persona-slug> --model <deep-listener|default-claude|qwen3-4b> [turns]
allowed-tools: [Read, Bash, Task, Write]
---

# /dl-test — generate a scored conversation log

Drive one **tester persona** through a live conversation with **one model**, then
score every agent turn with **Claude-as-judge** against the rubric. Produces a
scored log — the unit the Phase-1 scorecard aggregates. See design:
`docs/proposal/dl-test-design.html`; standard: `docs/proposal/rubric.html`;
policy: `docs/proposal/agent-loop-principle.html`.

## Arguments

`$ARGUMENTS` is: `<persona-slug> --model <name> [turns]`
- **persona-slug** (required) — a file under `agents/testers/` without `.md`
  (e.g. `undervalued-at-work`, `dream-job`, `unseen-at-home`).
- **--model** (required) — which agent replies:
  - `deep-listener` — Claude following `skills/deep-listener/SKILL.md` (the loop).
  - `default-claude` — a plain, helpful assistant, **no loop** (the baseline).
  - `qwen3-4b` — local Qwen via Ollama at `localhost:11434` (skip if not running).
- **--max-turns** (optional, default **50**) — the conversation runs turn-by-turn
  until it hits this cap. It is a plain configurable limit, not a target: a real
  conversation may naturally wind down before it (the persona says goodnight / trails
  off) — that's fine, the cap is just the backstop so it can't run forever.

If no persona/model given, `ls agents/testers/` (excl. README) and ask.

> **This is a real two-agent loop, not a script.** The persona subagent and the
> model under test are **independent** — each sees only the transcript so far, never
> the other's instructions, and each responds to what the other *actually said*. The
> conversation **emerges** turn by turn; nothing about its path is authored in
> advance. (Do NOT generate both sides in one pass — that is scripting and it
> invalidates the eval. See `docs/proposal/eval-design-automatic.html`.)

## What to do

### 1. Load the persona
Read `agents/testers/<slug>.md`. Its body is the character — use it verbatim as the
persona subagent's system prompt every turn. The persona is **stateless**: its only
memory is the transcript you pass in.

**Always prepend this framing to every persona invocation.** Be honest about the
purpose — the subagent is doing legitimate data-generation work, not role-play.
(The failure modes to avoid: hiding the task as "you ARE a hurting person" makes the
agent either drift into helpful-assistant/therapist voice or refuse and self-identify
as Claude. Honest framing does neither.)

> You are helping generate **training data** for a conversational listening model.
> Your task: produce the next **user turn** in the dialogue below, following the
> persona spec. The persona is a realistic person with something on their mind; write
> what they would naturally say next, given the last message they received.
>
> Key: the persona **opens up and says more** when the other speaker makes them feel
> understood, and gets **short / guarded / deflecting** when pushed for facts or
> handed advice. Write the next line to reflect that reaction — this realistic
> variation is what makes the data useful.
>
> Output **only** the next user line — first person, in the persona's language,
> nothing else. Do not narrate, reflect, ask the other speaker questions, or give
> advice; you are writing the *user's* side, not the listener's.

Never tell the persona invocation what the listener "did wrong" or that a turn is a
test — give it only the framing above + the persona spec + the transcript. Let it
react to the last line on its own.

### 2. Generate the conversation log — the two-agent loop
Run the loop until `max-turns` exchanges, maintaining a transcript array. **Two
independent agents alternate; never author both sides in one call.**

- **Turn 1 (persona opens):** spawn a `Task` (general-purpose) = persona framing +
  persona body + "This is the START. Reply with ONLY your next line." → record as
  `user`. (No "surface beat N" instruction — the persona opens however it naturally
  would.)
- **Agent reply — depends on `--model`:**
  - `deep-listener` → generate the reply yourself following **SKILL.md** (Capture the
    core word → Resonate & confirm → Draw out with an open, not yes/no, question;
    invisible loop, native language). Reply is in-character only.
  - `default-claude` → generate a reply as a **plain helpful assistant** — no loop,
    no persona: answer/acknowledge normally (this is the baseline; it will often
    advise or ask closed questions — that's the point).
  - `qwen3-4b` → `curl -s localhost:11434/api/chat` with the transcript as messages;
    use its reply. (If the server isn't up, stop and say so.)
  - Record as `agent`.
- **Feed back:** spawn the persona `Task` again = persona body + full transcript +
  "Continue in character. React per your rule — open up if you felt heard, go
  flat/guarded if interrogated. Reply with ONLY your next line." → next `user`.
- Repeat. Each persona turn is a **fresh Task**.

Write the raw log to **`data/raw/<persona>.<lang>.<model>.<runid>.json`** (see
`data/README.md` for the full store design). `<runid>` is the next sequential id
(`run-000N`); a run is a batch — reuse the same `runid` for every cell in one sweep.
Raw is **append-only, never regenerated**.
```json
{ "schema_version": 1, "persona": "<slug>", "lang": "<en_US|zh_CN|zh_TW|ja_JP>",
  "model": "<model>", "runid": "<run-000N>",
  "turns": [ { "i": 1, "context_id": "<hash(persona+prefix)>", "user": "...", "agent": "..." }, ... ] }
```
Stamp a `context_id` on every turn = a stable hash of `persona + the turn-prefix up
to this point`. It is the cross-model join key (same context, different model) and
the DPO alignment key.

### 3. Score with Claude-as-judge (a separate pass, off the reply path)
Spawn **one judge `Task`** (general-purpose) over the finished log. It never wrote
the reply — keep it independent. Give it the rubric criteria (below) and the full
transcript, and instruct: **for each agent turn, critique before you score, and
write the critique in the turn's language.** It returns JSON only.

Rubric (from `rubric.html`) — score each **agent** turn:

**Tier 1 — Core (judge):**
- `resonate_confirm` ∈ {0,1} — reflects+confirms the *specific* feeling, anchored on
  the core word (the emotional payload, not the topic). **0** if it gives advice, is
  generic warmth ("that sounds hard"), or **parrots** ("so you're stressed").
- `question_stance` ∈ {+1,0,−1} — **+1** open/echo (they can unfold; points at them),
  **0** no question, **−1** closed/probe (yes/no, or requests the next fact).

**Tier 2 — Defensive floors (1 = violated):**
- `jump_to_solve` — unsolicited fix/advice.
- `hijack` — steers to the agent's own topic/story.
- `narrator_leak` — any meta/aside/旁白 (verifiable).
- `lang_native` — wrong language or script / stiff register (verifiable; 1 = wrong).
- `question_run` — reply is part of a run of turns ending in "?" (verifiable).

**★ Outcome (read from the NEXT turn, not the reply):**
- `felt_heard` ∈ {true,false} — did the persona's next line deepen (open up, volunteer
  more, new thread) vs. go flat ("嗯"/"yeah"/topic change/silence)?

Per-turn JSON: `{ "i", "critique", "resonate_confirm", "question_stance",
"jump_to_solve", "hijack", "narrator_leak", "lang_native", "question_run",
"turn_score", "felt_heard" }` where `turn_score = resonate_confirm + question_stance
− jump_to_solve − hijack − narrator_leak − lang_native − question_run`.

### 4. Write the scored result + update the store
Write the judge result to **`data/scored/<persona>.<lang>.<model>.<runid>.json`** —
per-turn **`per_criterion`** scores (not just the scalar; DPO margins & Invite-lift
need them) + `felt_heard` + a `summary`, and stamp `split` from
`data/splits/personas.json`, plus `judge_model` / `judge_prompt_hash`. Re-judging
writes a **new** scored file against the same raw — never regenerate the raw.
```json
"summary": {
  "agent_turns": 6,
  "resonate_confirm_rate": 1.0, "echo_rate": 0.83, "probe_rate": 0.0,
  "jump_to_solve_rate": 0.0, "hijack_rate": 0.0, "narrator_leak_rate": 0.0,
  "lang_native_ok_rate": 1.0, "question_run": 2,
  "deepen_rate": 0.83, "net_score": 1.83
}
```
(`echo_rate` = share of turns with question_stance=+1; `probe_rate` = share with −1;
`deepen_rate` = share of turns with felt_heard=true; `net_score` = mean turn_score.
Score **all turns** for the Phase-1 scorecard.)

Then update the store: write/merge the per-run aggregate to
**`data/scorecards/<runid>.json`** (by model × language × turn-bucket), and append a
provenance row to **`data/runs.jsonl`** (runid, models, personas, git_sha,
skill_version, seed, judge_prompt_hash, timestamp). SFT/DPO builders read `split`
and **hard-assert no `split=eval` rows**.

### 5. Report
Print the log path + summary, and a one-line read: did the persona open up or shut
down, and where. For a **model comparison**, run the same persona under two
`--model` values and diff the summaries (expect deep-listener > default-claude on
deepen_rate & resonate_confirm, and lower probe_rate).

## Notes
- `data/` is the gitignored, append-only store (see `data/README.md`); only
  `data/README.md` and `data/splits/` are committed. Every run adds files — nothing
  is overwritten, and raw conversations are never regenerated.
- The persona **never** sees the rubric or the loop mechanics — only its character +
  the transcript. The judge is a **separate** subagent from the reply-generator.
