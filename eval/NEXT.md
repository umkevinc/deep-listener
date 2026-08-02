# Next up (agreed)

> ## THE WIN (so far): the two models behave SIGNIFICANTLY DIFFERENTLY.
> Same base model; only the loop differs. deep-listener reflects & stays with the
> feeling and ~never advises/probes; default-claude advises and probes heavily.
> Two fundamentally different behavioral profiles — that IS "the loop works," and
> it's clean: it does NOT depend on how we weight net (the per-criterion behavioral
> gap is stark either way). What's still open — is it good enough to compress
> as-is, or do we tune it (joy) — is a good problem: it only exists because there's
> a real, significant difference to compress.

> ## RUBRIC CALIBRATION (decided): the rubric measures POLICY ADHERENCE.
> Not a vague quality score — literally: does the agent follow the policy? Two
> SEPARATE scores, never traded against each other:
>   - **principle_adherence (0–3)** — did it follow the 3 principles: capture the
>     core word · resonate & confirm the feeling · draw out with an OPEN question.
>   - **violations (count, must be 0)** — advice / probe / hijack / narrator_leak.
>     Each is a policy VIOLATION, not a negative traded against positives.
> A good SFT/DPO target = high principle_adherence AND zero violations. No amount
> of resonate buys back a violation. This REPLACES net (the equation that hid
> violations) as the training-target selector.
>
> **Outcome is a SECONDARY REFERENCE SCORE.** felt_heard / deepen_rate is NOT the
> training target — we distill the BEHAVIOR (policy adherence), not a downstream
> reaction. Training on outcome would teach the student to MANIPULATE people into
> opening up, possibly via the forbidden behaviors. Instead, keep outcome as a
> reference to CROSS-CHECK the policy itself:
>   - adherence high AND felt_heard high → the policy is good, distill it.
>   - adherence high BUT felt_heard low → the policy is followed but not WORKING →
>     revise the policy before compressing it.
> So: train on adherence; reference-check against outcome.
>
> **Conversation length is OBSERVATIONAL only** — one tier below reference. We just
> observe/report it as context; it is NOT a target and NOT a validator. It swings
> both ways (deep-listener sometimes longer, sometimes shorter) and is downstream
> of depth. Never reward length — a good listener sometimes ENDS a conversation
> (the person feels complete). Purely descriptive.
>
> THREE TIERS: (1) primary = adherence [train on this]; (2) secondary reference =
> felt_heard [cross-check the policy]; (3) observational = length [just watch].
>
> **What the secondary/observational tiers are FOR: supporting evidence that the
> behavioral difference produces a different RESULT.** Adherence alone proves the
> models BEHAVE differently. felt_heard + conversation dynamics add that the
> different behavior also yields a different EFFECT (people open up more, the
> conversation goes deeper). Behavior-differs AND result-differs is a stronger,
> fuller claim than either alone — and it's what makes the policy worth compressing
> (a behavioral difference with no effect wouldn't be).
>
> → Revise rubric.html scoring to (principle_adherence, violations); demote net &
>   deepen_rate to secondary/validation. Deliberate change to the locked standard.


> ## CORE CLAIM: a significant difference proves the loop works.
> deep-listener and default-claude are the SAME base model; the ONLY variable is
> the agent loop. So a **significant, replicated difference** between them is
> caused by the loop — which IS the proof the loop works, and the Phase-1 gate for
> compression. "Significant" = holds across samples (hence 2×) and shows up on the
> criteria that matter (advice→0, probe→0, deepen up), not just a lucky net_score.
> No significant difference → the loop does nothing → nothing worth compressing.

> **Two separate questions.** (a) *Does the loop work?* = is there a SIGNIFICANT,
> replicated difference at all. (b) *Is it good enough to compress as-is?* = does
> it WIN per-criterion across bands/languages. If (a) yes but (b) not everywhere
> (e.g. struggles on joy), that's a FORK, not a failure: **tune the agent loop**
> (fix SKILL.md) or **leave it** (compress a distress-specialist). The loop being
> tunable is a feature.

> **net is an equation, not the truth.** net = Σ(positives) − Σ(negatives) bakes in
> an arbitrary 1-for-1 weighting — it asserts "one advice cancels one resonate,"
> which we don't actually believe. advice=0 is a hard win we care about regardless
> of resonate. So net can HIDE a real win. The per-criterion scoreboard is the
> truth; WE decide which criteria matter, not the equation.

> ## ⚠ HIGH STAKES: the rubric's scoring IS the training objective.
> net is not just a report metric — it is the rubric's scoring function, and the
> rubric directly drives **SFT target selection** and **DPO preference pairs**. So
> a mis-weighted net doesn't just mislead a report; it **distills the wrong policy
> into the student**: flat 1-for-1 net could pick an advising-but-warm turn as an
> SFT target, or mark it "chosen" in a DPO pair — training the student that
> advising is fine if warm enough. Therefore: **net needs to be REVISED** before
> it drives training. Candidate revisions (better than flat Σ+ − Σ−):
>   - **Hard floors** — advice / probe / narrator_leak are disqualifying; no amount
>     of resonate buys them back (a violating turn can't be a high SFT target).
>   - **Weighted** — the negatives the loop exists to prevent weigh more.
>   - **Lexicographic** — pass the floors first, THEN rank by quality.
> This feeds back into rubric.html (the locked standard — revise deliberately).
> run-0006's report shows per-criterion AND flags net-as-defined as provisional.


> **Ultimate goal: conversation policy compression.** Everything here serves
> distilling the deep-listener policy from the frontier model into a small
> on-device model (Phase 2). The eval is not the goal — it (a) proves the policy
> is worth compressing and (b) generates + vets the training data to compress it.
> So: real (non-scripted) conversations = valid SFT data; per-criterion (not net)
> = the student must learn each behavior; replication = don't distill from a fluke;
> the distress-vs-joy finding = the teacher's blind spots become the student's
> unless fixed before distilling.

> **Sequencing — Phase 1 gates compression.** First PROVE the policy is worth
> compressing: that deep-listener is **measurably different from AND winning
> against** default Claude. No proof → nothing worth distilling. "Winning" =
> per-criterion (never advises, never probes, resonates, opens people up), not
> just net_score. The distress-vs-joy finding is a live risk to this: if the loop
> only clearly wins on distress, "different + winning" is only half-proven. So
> run-0006 (sample 1) + run-0007 (sample 2), reported per-criterion by emotion
> band × language, ARE the Phase-1 gate: does different+winning hold everywhere,
> or just for pain?


## After run-0006 (the full two-agent-loop sweep): expand personas + scenarios

**Why:** run-0005 suggested the loop behaves differently by emotion band (wins
distress, struggles with joy). To confirm that and to build SFT data, we need
denser, more balanced coverage — not 1–2 personas per band.

**Expansion matrix:** band × scenario × language × trait
- **Bands** — balance the thin ones (currently positive 8 / excited-scared 4 /
  lonely 3 / undervalued 2 / quiet 1).
- **Scenarios per trait** — same feeling across life contexts (work / family /
  health / relationships / identity).
- **Languages** — each band represented across en_US / zh_CN / zh_TW / ja_JP.
- **Traits** — guarded vs. effusive, terse vs. verbose, humor-deflecting vs. flat.

**Shape:** minimal — trait + scenario + language only (the locked design; reaction
rule lives in the driver, not the persona). See eval-design-automatic.html.

**Open (decide after 0006):**
- one push to the ~100-persona SFT target, or a balanced ~20–30 second batch
  first to firm up the by-band eval?

## Reporting rigor (apply from run-0006/0007 on)

**1. Per-criterion scoreboard — net_score is NOT the headline.**
net_score is lossy: it trades a negative against a positive and can look neutral
while hiding a real failure. Report EACH criterion as its own win/loss:
- `advice_rate → 0` is a win on its own (the "don't be a task assistant" behavior
  the loop exists to prevent). Same for `probe_rate → 0`, `narrator_leak → 0`.
- `resonate` / `echo` / `deepen` up are wins.
- net_score = a demoted summary line, not the lead.
Example: run-0005 joy cell — default "won" net (+0.50) while advising 38%;
deep-listener advised 0%. On the criterion that matters most, DL wins. net hid it.

**2. Replication — run each cell 2× (min).**
One conversation per (persona × model) is a single noisy sample; persona and model
are both stochastic. Run each cell twice; show variance; trust results that hold
across both. run-0006 = sample 1; run-0007 = same 36 cells = sample 2; report
combines them.

## Scaling — batching makes the harness the SFT data generator

The 1000-agent cap is per workflow run, so the harness now takes args={batch,nBatches}
to slice a sweep across separate workflow launches (each a fresh budget). This is not
just a run-0007 fix — it's what lets the SAME harness scale to the Phase-2 SFT corpus:
~10k conversations (~100 personas × replication × models) ≈ ~300k agent calls, run as
N batches and merged. The eval that PROVES the policy (Phase 1) becomes the generator
that produces the data to COMPRESS it (Phase 2), at volume.
