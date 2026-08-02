---
description: Run a tester persona against the deep-listener skill and write a conversation log.
argument-hint: <persona-slug> [turns]
allowed-tools: [Read, Bash, Task, Write]
---

# /dl-test — generate a conversation log

Drive one **tester persona** through a live conversation with the **deep-listener**
skill and save the transcript as a JSON log. This is how we collect conversation
logs programmatically instead of hand-chatting.

## Arguments

`$ARGUMENTS` is: `<persona-slug> [turns]`
- **persona-slug** (required) — a file under `agents/testers/` without the `.md`,
  e.g. `undervalued-at-work`, `dream-job`, `unseen-at-home`.
- **turns** (optional, default **6**) — number of user↔agent exchanges to run.

If no persona-slug is given, list the available personas (`ls agents/testers/`,
excluding `README.md`) and ask which one.

## What to do

1. **Load the persona.** Read `agents/testers/<slug>.md`. Its body is the character
   (WHO / CARRYING / SURFACES IN PIECES / LANGUAGE / reaction rule). You will use it
   as the *system prompt* for the persona subagent on every turn.

2. **Run the loop** for `turns` exchanges. Maintain a running transcript array.

   **Turn 1 — persona opens:** spawn a `Task` (general-purpose) whose prompt is the
   persona body + "This is the START. Surface only the first beat, understated.
   Reply with ONLY your next line." Record its line as `user`.

   **Each turn — you (the skill) reply:** generate the deep-listener reply *yourself*,
   following `skills/deep-listener/SKILL.md` faithfully — the hidden Capture →
   Resonate → **Invite** loop, native language match, and the **echo-not-probe** rule
   (prefer reflection/space; if you ask, echo points at *them*, never probe for the
   next fact). Keep the loop invisible: the reply is in-character only, no narration.
   Record it as `agent`.

   **Feed it back:** spawn the persona `Task` again, passing the persona body PLUS the
   full conversation so far (all prior `user`/`agent` lines) PLUS "Continue in
   character. React per your rule — open up if you felt heard, go flat/guarded if you
   were interrogated. Reply with ONLY your next line." Record its line as the next
   `user`.

   Repeat until `turns` exchanges are done.

   > Each persona turn is a **fresh Task** (personas are stateless subagents); their
   > memory is the transcript you pass in. You are the only stateful party.

3. **Score each agent turn** with the rubric (`docs/proposal/rubric.md`): for every
   `agent` line record `resonate`, `invite`, `probe`, `echo`, `advice_unprompted`,
   `lang_ok` (booleans). Also note the persona's next-turn reaction: `deepened`
   (opened up / new thread) vs. flat.

4. **Write the log** to `logs/<slug>.json` (create `logs/` if missing). Shape:

   ```json
   {
     "persona": "<slug>",
     "lang": "<en_US|zh_CN|zh_TW|ja_JP>",
     "turns": [
       {"user": "...", "agent": "...",
        "score": {"resonate": true, "invite": true, "probe": false,
                  "echo": true, "advice_unprompted": false, "lang_ok": true},
        "reaction": {"deepened": true}}
     ],
     "summary": {"agent_turns": 6, "probe_rate": 0.0, "echo_rate": 0.83,
                 "resonate_rate": 1.0, "deepen_rate": 0.83,
                 "question_run": 2, "advice_rate": 0.0, "lang_match": 1.0}
   }
   ```

   Compute `summary` from the per-turn scores (rates = count / agent_turns;
   `question_run` = longest streak of agent lines ending in `?` / `？`).

5. **Report** to the user: the log path, the summary line, and a one-sentence read
   of whether the persona opened up or shut down — plus any turn where you caught
   yourself probing.

## Notes

- `logs/` is runtime scratch — keep it gitignored like `memory/`.
- To compare **before vs. after** the §1.3 change, run twice: once replying under the
  current wording, once under the proposed echo-not-probe wording, and diff the
  `summary` blocks. See `docs/proposal/invite-echo-not-probe.html`.
- Never let the persona see the rubric or the loop mechanics — it only ever receives
  its character + the transcript. Scoring is yours, off to the side.
