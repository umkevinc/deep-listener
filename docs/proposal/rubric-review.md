# Rubric review — five-researcher panel (verbatim)

Personas of five researchers in RLHF / preference optimization / eval rigor
reviewed `rubric.html`, `roadmap-milestones.html`, and `execution-plan.html`.
These are the verbatim reviews. The synthesized fixes are folded into `rubric.html`
(§4, §5, panel section) and the plan docs.

> **Caveat:** these are model-generated critiques written *in the style of* real
> researchers (verified names/papers), grounded in this project's docs — not the
> actual people's words. Reviewer agent definitions live in `.claude/agents/`.

Load-bearing convergent findings (named independently by ≥2 reviewers):

1. **Orthogonalize the criteria** — resonate/echo/invite were nested; probe = "not
   echo". (Bai; echoed by Rafailov/Tunstall on the scalar side.)
2. **Margin-gated pairing from the vector, not the scalar** — Δ ≥ 2× judge-noise,
   discard ties. (Rafailov #1, Tunstall #1.)
3. **Decouple pairing from selection** — select/early-stop on held-out deepen_rate,
   not the training rubric. (Rafailov, Steinhardt.)
4. **Independent held-out eval** — different-family judge + swap test, or the
   "gap closed" claim is unfalsifiable. (Steinhardt; echoed by Lambert #7.)
5. **Split verifiable vs. judged head** — language/leak/cadence are regex-checkable.
   (Lambert.)
6. **Judge self-consistency + cross-language parity before trusting labels;
   critique-then-revise in-language.** (Tunstall, Bai.)
7. **Persona diversity is the weakest load-bearing assumption** — ~100 combinatorial
   off 22 seeds is correlated; measure effective distinct-story count, hold out
   whole personas. (Lambert #4, highest-leverage.)

---

## Rafael Rafailov — DPO theory

**VERDICT.** The pipeline is conceptually sound and the bidirectional rubric is the right instinct — but as written it will train a length-and-formula bias into a 4B model, not "feeling heard." The core failure is that your DPO pairs are built from a discrete, low-resolution reward (net_score ∈ ℤ ∩ [−4,+4]) that induces massive tied and near-tied pairs, and the plan has no KL/reference/early-stopping discipline for the one class of algorithm (direct alignment) that most needs it. Fix the pair-construction and the KL control and this is a real result. Ship it as-is and you'll overoptimize a proxy.

**FINDINGS**

1. **The rubric IS your reward model — and it's 8 bits of information per turn.** `net_score = Σ+ − Σ−` collapses 8 binary criteria into an integer in [−4,+4], ~9 reachable levels, most turns clustering at +2/+3. In DPO you don't consume the scalar — you consume the *ordering* of (chosen, rejected). When your judge only resolves 9 buckets, the ordering within a bucket is undefined, and the two best of k samples will very often land in the same bucket. → **Fix:** don't reduce to the integer before pairing. Keep the criterion vector and define a partial order (chosen Pareto-dominates rejected on the signed criteria), OR have the judge emit graded per-criterion confidence. The scalar is fine for the scorecard; too coarse to build pairs from.

2. **Pair separation / the margin is unspecified — it's a `[DECIDE]` footnote.** Same-turn siblings are highly correlated; most pairs differ by exactly one flipped criterion (Δnet = 1). A one-point margin on a noisy judge is gradient noise. → **Fix:** require Δnet ≥ 2 **and** a criterion-level reason (rejected has probe OR narrator_leak; chosen has echo). Discard Δnet ≤ 1. Report what fraction of k-samples survive — under ~20% means k too small or SFT mode-collapsed.

3. **No KL control, no reference-model discipline, no early-stopping criterion.** My *Scaling Laws for Reward Model Overoptimization in Direct Alignment* result is exactly this: DAAs overoptimize *harder* than RLHF because there's no separate RM bottleneck. You select checkpoints by rubric net_score — the very proxy that overoptimizes. → **Fix:** (a) pick β for KL budget and *hold* it; (b) freeze the SFT checkpoint as reference, log KL(policy‖ref) per turn-bucket; (c) **stop on a held-out signal that is not the training rubric** — deepen_rate, or a human spot-set. Make deepen_rate the early-stopping and checkpoint-selection metric, not net_score.

4. **Small-model capacity: 4B represents the cheap half and collapses the rest.** lang_native, narrator_leak, probe, hijack are near-free to satisfy formulaically. A 4B will farm positive invite/echo points with formulaic openings ("that sounds really lonely, doesn't it") that tick resonate+echo while being hollow. → **Fix:** degeneracy guard on the judge — penalize template repetition (n-gram overlap of openers), cap resonate credit when the reflection doesn't reference specific user content.

5. **Objective fidelity: net_score is the judge's proxy; deepen_rate is closer to the true objective — you're training on the wrong one.** → **Fix:** where feasible, build preference from the downstream signal: of two siblings, chosen = the one whose continuation produced higher deepen_rate. At minimum, net_score for pairs and deepen_rate for the gate — never the same number for both.

6. **Judge calibration (T4) is gated after GATE 1 but Phase-1 comparison (T2) already trusts the judge.** If the judge has verbosity bias, Phase 1's "skill > default" is partly a verbosity artifact. → **Fix:** pull the verbosity/length-bias check forward into T2; regress net_score on reply length.

**WHAT'S RIGHT:** bidirectional criterion-decomposed rubric; same-turn multi-sampling; SFT-warm-start-then-DPO with SFT as reference; deepen_rate named as falsifier; gating Phase 2 on a measured discriminative signal.

**HIGHEST-LEVERAGE:** Decouple the pairing signal from the selection/stopping signal, and make the latter not-the-rubric. Build DPO pairs from the criterion vector with Δnet ≥ 2 + a named criterion reason; select checkpoints and early-stop on held-out deepen_rate.

— Rafael Rafailov

---

## Lewis Tunstall — Zephyr / dDPO

**VERDICT.** Sound as a dDPO recipe in its bones, but the pair-construction and SFT-base assumptions are where it'll break in practice. The skeleton is the Zephyr template almost verbatim. What's underspecified is the machinery that made dDPO work: how pairs get filtered, whether the SFT base is good enough for DPO to *refine* rather than *rescue*, and whether the judge is stable enough to survive being run tens of thousands of times.

**FINDINGS**

1. **Pair construction has no margin gate — "best=chosen, rest=rejected" manufactures noise pairs.** On a turn_score ∈ [−4,+4] integer rubric, most same-turn samples from one checkpoint tie. Zephyr avoided this because UltraFeedback used a continuous score across *different models*, giving real spread; here samples are from one checkpoint at temperature, so the distribution is tight. → **Fix:** require chosen − rejected ≥ 2; discard ties/near-ties; report fraction of turns yielding a valid pair as a health metric; break integer ties on the sub-criteria vector.

2. **The rubric is a per-turn integer in a tiny range — low-resolution as a reward; judge run-to-run variance can exceed the true signal.** Fine for Phase-1 discrimination; marginal for building 10k+ pairs. → **Fix:** T4 should add judge-vs-*itself* — score the same turn N times, per-criterion flip rate, especially probe/echo per language. Set margin gate to ≥ 2× measured self-noise. Consider graded 0/1/2 on resonate/echo.

3. **SFT quality is asserted, not gated — DPO on a weak base rescues, and rescue is where DPO is least stable.** → **Fix:** SFT floor as a precondition for T7 — DPO only starts if SFT recovers ≥ Y of the gap and negative_rate is already low. On-policy sampling (from SFT checkpoint, not teacher) is the single most important thing you got right — keep it.

4. **Small-model capacity for probe/echo — plausible at 4B but the axis SFT+DPO may not deliver, with no fallback.** → **Fix:** track echo_rate and probe_rate as first-class KRs, not just aggregate net_score. If 4B plateaus on echo, mine echo-vs-probe contrastive pairs deliberately (chosen=echo, rejected=probe, same context) — highest-signal DPO data; oversample them.

5. **Recipe realism — 4090 and data volume fine; the judge API cost/count is the unstated bottleneck.** Checkpoint selection + DPO pair construction = hundreds of thousands of Claude judge calls. → **Fix:** batch the judge per-conversation not per-turn; cache; size k against margin-gate yield; put a judge-call budget in the plan.

**Minor:** name the reference model (frozen SFT checkpoint); start β=0.1 and expect to go higher (0.2–0.5) if over-optimizing; validate "oversample mid" on the SFT model's per-bucket scores first.

**WHAT'S RIGHT:** on-policy DPO candidates from the SFT ship checkpoint; checkpoint by rubric not loss; SFT-then-DPO framed as distillation; bidirectional rubric; gating Phase 2 on Phase-1 discrimination.

**HIGHEST-LEVERAGE:** Minimum-rubric-margin gate on pair construction, sized against measured judge self-consistency — measure the judge's per-criterion flip rate first, then accept a pair only if chosen − rejected exceeds ~2× that noise, discarding ties.

— Lewis Tunstall

---

## Yuntao Bai — Constitutional AI

**VERDICT.** A genuinely CAI-shaped constitution — bidirectional, signed, per-criterion, explicit written principle set standing in for a verifiable reward. But not yet a constitution a judge applies self-consistently: three of eight criteria are entangled (they co-fire and double-count), one negative is defined as the absence of a positive (breaking the bidirectional claim), and the cross-lingual bar is asserted, not enforced. In our RLHF/CAI work the failure mode was never "the principle is wrong" — it was "two principles fire on the same token and the preference signal averages to noise." Fixable before any DPO pair is minted.

**FINDINGS**

1. **resonate and echo are not cleanly separable → double-counts the same behavior.** An echo *is* a resonant reflection carrying a question. "沒人真的站在你這邊，對吧" scores +resonate AND +echo from one clause — silently doubling "warm reflection" against invite and lang_native. → **Fix:** make echo strictly conditional and mutually exclusive with resonate on the same span, or fold echo into invite as its question-shaped sub-case.

2. **probe is defined as "the absence of echo" → not an independent negative.** The blockquote admits probe/echo are "mirror images, mutually exclusive when a question is present" = one signed dimension, not two criteria. → **Fix:** collapse to one signed criterion `question_stance ∈ {+1 echo, 0 none, −1 probe}`.

3. **invite subsumes echo and the no-question case → positive poles overlap.** invite = "reflective statement, space, OR open question" is the union; resonate and echo are subsets. Rank-correlated near 1.0. → **Fix:** resonate (substance) × invite (forward motion) + the signed question-stance. Clean 2-D positive space + 1 signed axis, no nesting.

4. **Judge asked for flat yes/no with no critique step → noisier, less self-consistent than critique-then-revise.** For probe-vs-echo across four languages, a bare yes/no invites verbosity bias. → **Fix:** judge emits per turn: (1) one-sentence critique naming the felt meaning, (2) which span is a case-file request, (3) signed verdict. The critique is the DPO rationale (Distilling Step-by-Step).

5. **Cross-lingual bar asserted, never enforced.** Every criterion but lang_native is defined only in English. Judges self-enhancement-bias toward the language they reason best in; probe/echo precision degrades in zh_TW/ja where you have least human coverage. → **Fix:** (a) judge writes its critique *in the turn's language*; (b) T4 checks agreement-*parity* — |agreement_zh_TW − agreement_en| < ε.

6. **Anchors single-point, bias deferred to Phase 2 — but Phase 1 data isn't thrown away.** T2's scorecard IS the GATE 1 decision; verbosity bias inflates default-Claude's resonate at the exact moment it gates the project. → **Fix:** move minimal bias controls into T2.

**WHAT'S RIGHT:** bidirectional signed scoring with distinct negatives (hijack, narrator_leak are exemplary); the "case file" discriminator; deepen_rate as falsifier; gate order (trust judge before labels); policy/task separation.

**HIGHEST-LEVERAGE:** Collapse the entangled criteria into an orthogonal set and make the judge critique-before-scoring, in the turn's language. From 8 → two independent positives (resonate, invite) + one signed question-stance axis + three independent negatives, with lang_native as a gating multiplier not an additive +1.

— Yuntao Bai

---

## Jacob Steinhardt — reward hacking / eval rigor

**VERDICT.** Optimizing this metric will improve the true thing for the first few tenths of net_score, then decouple — and you have built no instrument that can see the decoupling. One rubric + one judge is the Phase-1 discriminator, the SFT checkpoint selector, AND the DPO pair labeler, with no eval independent of that rubric. That makes "SFT+DPO closed the gap" unfalsifiable by construction. In my reward-misspecification work: more capable optimizers exploit a misspecified proxy harder, and the true reward often turns down exactly when the proxy accelerates. DPO is the step that turns up optimization pressure and pushes the student off the distribution the judge was calibrated on.

**FINDINGS**

1. **The "echo template" hack (highest concern).** The student learns reflective-feeling paraphrase reliably scores resonate+echo and never trips probe → converges to a portable skin: "That sounds like a really lonely thing to sit with." / "聽起來這件事讓你很累。" — grammatically an echo, emotionally boilerplate. The rubric scores the *presence* of the echo move, not its *fit*. Under DPO, chosen = the more template-perfect echo, so you train the boilerplate in. → **Fix:** specificity criterion (echo must reference a concrete particular from *this* turn); **swap test** (paste a high-scoring reply under a different persona's turn; if it still scores high, it was boilerplate — penalize).

2. **Same-rubric triple-use → unfalsifiable lift.** Selector = labeler = grader, so a net_score rise is partly guaranteed and partly judge-exploitation, in unknown proportion. → **Mitigation (the one that matters most):** held-out eval independent of net_score — different judge, human-anchored, on prompts never used to build pairs.

3. **Judge distribution-shift under DPO.** Judge calibrated on *teacher* (Claude) outputs; DPO pushes the student where no teacher output occupies. deepen_rate also shifts — the persona-sim is also Claude, so it measures whether Claude-sim rewards the move, not whether a human would. → **Fix:** re-calibrate the judge on student outputs post-DPO; freeze a judge prompt hash; report human agreement in the off-distribution region.

4. **negatives→0 degenerate optimum — deepen_rate necessary but not sufficient.** A warm content-free echo makes an agreeable Claude-sim "open up," so the guard is gameable by the same boilerplate. → **Fix:** require deepening to be content-carrying (persona's next turn introduces a new concrete entity); gate deepen_rate on an info-gain floor; track content-per-reply.

5. **question_run/probe_rate invites question-avoidance.** Cheapest way to never probe is to never ask — the model drops good open questions to be safe. → **Fix:** question-quality subscore so probe_rate↓ is only rewarded when echo-questions hold steady.

**WHAT'S RIGHT:** bidirectional signed rubric; deepen_rate as a named falsifier (most proposals don't even name their degenerate optimum); the case-file test; gating Phase 2 on judge–human agreement.

**HIGHEST-LEVERAGE:** Add one held-out eval axis net_score can't see, and make it a gate before T6. Hold out ~10–15% of personas used in neither SFT nor DPO; grade final models with a second, differently-implemented judge (different model family or human panel) plus the swap test and a content-specificity/info-gain measure. Ship Phase 2 only if net_score gains are corroborated on that independent axis.

— Jacob Steinhardt

---

## Nathan Lambert — open post-training

**VERDICT.** More honest than most proposals — the roadmap concedes where a verifiable signal would be stronger, checkpoint-by-rubric-not-loss is correct, the gates are real. But you're leading with the wrong noun: this is a **distillation** project wearing an RLVR-adjacent costume, and the DPO stage is the part I'd interrogate hardest — you haven't shown DPO is the right tool, and the thing that will actually decide success — whether ~100 combinatorial personas is real diversity — is buried in a validation checklist instead of being the headline risk. The data is the problem, and the plan treats it as a solved input.

**FINDINGS**

1. **"Why DPO" is never argued — only "how DPO."** Your signal is a scalar rubric score from a judge you can call as often as you want — exactly the setting where online methods (GRPO / online DPO / iterative rejection-sampling→SFT) usually beat offline DPO. → **Fix:** justify DPO on cost/stability-on-a-single-4090 grounds (a legitimate reason — say it); add iterative rejection-sampling SFT (best-of-k → SFT) as the baseline DPO must beat.

2. **Part of your objective IS verifiable — and you're throwing that signal away.** lang_native (Traditional vs Simplified is literally checkable), narrator_leak, question_run, probe cadence are deterministic string/structure checks. Routing them through a biasable Claude-judge is wasteful and *less reliable* than a regex. → **Fix:** split into a verifiable head (programmatic) and a judged head (resonate/echo/felt-meaning). Sharpens the AbstRaL contrast: "we RLVR the verifiable slice and rubric-DPO the rest."

3. **The AbstRaL/RLVR contrast is directionally right but overstated at the edges.** (a) AbstRaL's reward isn't purely the final answer — it shapes reward over reasoning. (b) You swapped *both* the reward source (verifiable→judge) *and* the optimizer class (online RL→offline DPO), then attribute the whole gap to the reward source. Own the second swap. Online preference optimization would make the "extension of AbstRaL" claim literally true.

4. **~100 combinatorial personas is the weakest load-bearing assumption, and it's under-owned.** trait × topic × emotion × language off a base of 22 hand-written → correlated personas, not diverse; same 22 stories re-skinned. SFT corpus diversity is capped by the seed's diversity. → **Fix:** (a) embed personas, report intra-cluster similarity and effective distinct-story count *before* generating 10k; (b) hold out *whole personas* and trait/topic combinations, not just turns; (c) "~100 personas locked" is not locked until the diversity number clears a bar.

5. **Contamination/dedup is a one-word checklist item, not a plan.** Near-duplicate convos inflate apparent volume; teacher-signature leakage (Claude phrasings → what Qwen learns → scores high on your Claude-judge) is a self-enhancement loop. → **Fix:** semantic dedup with a stated threshold; report the collapse (10k → N unique); add one non-Claude judge on a slice to detect self-enhancement inflation.

6. **"Default Claude" baseline is fair; the base-Qwen baseline is where the strawman risk lives.** The honest gap is base-Qwen-with-the-same-loop-prompt → trained-Qwen, not naive-Qwen → trained-Qwen. → **Fix:** make Qwen+skill-prompt the *primary* baseline the trained model must beat; report naive-Qwen only as context.

7. **Judge independence: eval judge and data-labeling judge are the same instrument.** → **Fix:** reserve a held-out judge configuration (different prompt framing, ideally different model) used only at T8, never for selection/labeling. Lean on deepen_rate (persona-behavioral, harder to game) as the primary T8 metric.

**WHAT'S RIGHT:** checkpoint by rubric not loss; bidirectional signed rubric; deepen_rate as the falsifier (the best idea in the docs); real gates; judge calibration as a gating task with per-language probe/echo agreement; turn-bucket stratification with commitment to report broken out.

**HIGHEST-LEVERAGE:** Move persona diversity from a validation footnote to a Phase-1 gate, and measure it before generating a single training convo. Embed personas + convos, report effective distinct-story count and intra-cluster similarity per language, set a bar, and hold out whole personas so the headline lift measures generalization, not memorization of a 22-story lattice re-skinned four ways.

— Nathan Lambert
