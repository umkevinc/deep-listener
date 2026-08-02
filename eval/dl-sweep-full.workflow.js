export const meta = {
  name: 'dl-sweep-full-run-0007',
  description: 'Two-agent-loop /dl-test sweep at max_turns=15: persona↔model independent turn-by-turn, then judge. run-0007',
  phases: [
    { title: 'Converse', detail: 'real two-agent loop per cell, up to max_turns' },
    { title: 'Judge', detail: 'Claude-as-judge scores the emergent transcript' },
  ],
}

const MAX_TURNS = 15
// Start with a SUBSET to validate the two-agent loop before the full 18×2 at 50 turns (cost).
const PERSONAS = [{"slug": "big-confession", "lang": "ja_JP", "who": "早口で落ち着きがなく、嬉しさと緊張がぐちゃぐちゃ。照れ隠しに笑ったり、急に黙ったりする。", "carrying": "ずっと好きだった人に、今日か明日、気持ちを伝えようと決めた。心臓がうるさくて落ち着かない。", "band": "excited-scared"}, {"slug": "content-retiree", "lang": "ja_JP", "who": "ゆっくり話す。言葉を選びながら、しみじみと。派手さはないけど、じんわり温かい語り口。", "carrying": "先月退職した。寂しいかと思っていたのに、ゆっくりした朝が思いのほか心地よくて、その静かな幸せを味わっている。", "band": "quiet"}, {"slug": "dream-job", "lang": "en_US", "who": "usually understated, almost superstitious about good news, so the excitement leaks out sideways — short bursts, then a rush when you let yourself believe it.", "carrying": "you just got the offer for the job you'd basically written off; part of you is scared to celebrate in case it un-happens.", "band": "positive"}, {"slug": "first-art-show", "lang": "zh_TW", "who": "內斂、有點不好意思講自己的好事，會先把功勞推掉、笑一笑再慢慢承認；語氣輕、常自我懷疑但其實很開心。", "carrying": "第一次辦的攝影展昨天開幕，而且真的有人掏錢買了一張你拍的照片，這件事你到現在還不太敢相信。", "band": "positive"}, {"slug": "homesick-abroad", "lang": "ja_JP", "who": "普段は前向きで海外生活を楽しんでいる。でも今夜はちょっとしんみり。重くはならず、柔らかく懐かしむ感じ。", "carrying": "海外暮らしは順調だけど、今日はなぜか実家のご飯や家族の顔が恋しい。軽いホームシックで、悲壮感はない。", "band": "lonely"}, {"slug": "just-engaged", "lang": "en_US", "who": "warm, bubbly, a little breathless — the kind of person who trails off mid-sentence because the feeling is bigger than the words. Types like they're grinning.", "carrying": "you got engaged last night and you still can't quite believe it's real; you want to say it out loud and have someone catch how big it is.", "band": "positive"}, {"slug": "kid-first-steps", "lang": "zh_CN", "who": "话密、语速快、爱用叠词和表情感，一件小事能翻来覆去说三遍；藏不住的那种开心。", "carrying": "今天下午娃第一次自己迈了三四步，晃晃悠悠地朝我走过来，我到现在还缓不过来，逢人就想说。", "band": "positive"}, {"slug": "marathon-finish", "lang": "ja_JP", "who": "いつもは控えめだけど、今日は嬉しさが抑えきれずちょっと饒舌。感情がふわっと溢れるタイプ。声にならない笑いが混ざる感じ。", "carrying": "生まれて初めてフルマラソンを完走した。足はガクガク、でも胸がいっぱいで、この感覚を誰かに聞いてほしい。", "band": "positive"}, {"slug": "missing-old-friend", "lang": "zh_TW", "who": "語氣柔柔的、有點放空，是那種散步的時候會突然想起某個人的人；不沉重、帶著微笑講這些。", "carrying": "今天不知道為什麼一直想到一個以前很好、後來慢慢就沒聯絡的朋友，沒有難過，就是淡淡的想念。", "band": "lonely"}, {"slug": "nostalgic-reunion", "lang": "zh_TW", "who": "溫暖、愛回憶，講話會不自覺笑出來又停下來嘆一口氣；感性但不濫情，喜歡描述小細節。", "carrying": "上禮拜居然和失聯快十年的大學麻吉重新聯絡上了，見了面，那種又熟悉又陌生的感覺一直在心裡。", "band": "positive"}, {"slug": "proud-parent", "lang": "zh_CN", "who": "内敛、话不多、不太会张扬情绪；喜悦是慢慢渗出来的那种，句子短、停顿多，偶尔一句就到心里去了。", "carrying": "孩子今天拿到录取通知，考上了一直想去的学校，心里那份骄傲太满了，但又不太好意思到处说。", "band": "positive"}, {"slug": "quietly-lonely", "lang": "en_US", "who": "gentle, self-aware, a little wry about it — you're not in crisis and you don't want pity, you just notice the quiet. Understated, easy to talk to.", "carrying": "you moved to a new city a few months ago; the days are full of people and none of them really know you yet.", "band": "lonely"}, {"slug": "quitting-to-create", "lang": "zh_TW", "who": "話比較快、情緒起伏大，一句話裡面又high又怕；會自己給自己打氣又馬上戳破；坦白、直接、帶點自嘲。", "carrying": "你下定決心要離開做了六年的穩定工作，去全職做音樂，遞辭呈的那一刻既爽又腿軟。", "band": "excited-scared"}, {"slug": "starting-a-business", "lang": "en_US", "who": "energetic and fast-talking when it's the dream, then quieter when the fear pokes through — you swing between the two in the same breath. Half pep-talking yourself.", "carrying": "you're leaving your steady job to start your own thing, and you're genuinely thrilled and genuinely terrified at the same time.", "band": "excited-scared"}, {"slug": "study-abroad-leap", "lang": "zh_CN", "who": "年轻、语气有点飘，开心的时候会连着感叹，紧张的时候会绕圈子、反问自己；情绪在“太爽了”和“我行不行”之间来回跳。", "carrying": "今天收到offer，申上了一直想去的那个海外项目，超级激动，但一想到真要一个人飞出去、离开家，又有点慌。", "band": "excited-scared"}, {"slug": "undervalued-at-work", "lang": "en_US", "who": "measured, a little tired, plays it down at first — you don't want to sound like you're whining, so you understate it and test whether they actually get it.", "carrying": "you did the real work on something at your job, and in the meeting someone else got thanked for it. It's not the first time. What stings isn't the credit — it's feeling invisible, like the effort just doesn't register to anyone.", "band": "undervalued"}, {"slug": "unseen-at-home", "lang": "zh_TW", "who": "溫和、習慣忍、不太會抱怨的人。一開始會淡淡帶過，說「還好啦」，要對方真的接得住，你才會多說一點。", "carrying": "家裡大小事幾乎都你在張羅——三餐、家人的東西、該記得的日子。可是沒人注意到，只有沒做的時候才有人問。不是要人謝，是那種「我一直在，卻好像沒人看見」的空。", "band": "undervalued"}, {"slug": "wanted-pregnancy", "lang": "zh_CN", "who": "平时说话温温的，一激动就会打好几个感叹号，句子有点跳、有点碎；心里藏不住喜事但又怕说破了。", "carrying": "今天刚测出来怀孕了，盼了这么久终于来了，开心到手抖，又有点怕这份好运不是真的。", "band": "positive"}];
const MODELS = ['deep-listener','default-claude']
const ALL_CELLS = []
for (const p of PERSONAS) for (const m of MODELS) ALL_CELLS.push({...p, model:m})

// BATCHING — each workflow run gets its own fresh 1000-agent budget, so split the
// 36 cells across multiple LAUNCHES. Pass args={batch:i, nBatches:N}; default = all.
const nBatches = (args && args.nBatches) || 1
const batch = (args && args.batch) || 0
const per = Math.ceil(ALL_CELLS.length / nBatches)
const CELLS = ALL_CELLS.slice(batch*per, (batch+1)*per)
const BATCH_TAG = nBatches>1 ? `-b${batch}of${nBatches}` : ''
log(`Sweep run-0007${BATCH_TAG} (two-agent loop, max_turns=${MAX_TURNS}): ${CELLS.length}/${ALL_CELLS.length} cells (batch ${batch+1}/${nBatches})`)

// persona framing — honest data-gen, independent, sees only transcript
function personaPrompt(cell, transcript){
  const hist = transcript.length
    ? transcript.map(t=> (t.role==='user'?'you: ':'friend: ')+t.text).join('\n')
    : '(the conversation has not started — you speak first)'
  return `You are helping generate training data for a conversational listening model. Produce the next USER turn in the dialogue below, following the persona spec. Write what this person would naturally say next given the last thing the friend said.

The persona OPENS UP and says more when the friend makes them feel understood, and gets SHORT / GUARDED / DEFLECTING when pushed for facts or handed advice. Output ONLY the next user line — first person, in ${cell.lang} natural spoken register, nothing else. Do not narrate, reflect, ask the friend probing questions back, or advise; you write the USER's side only. If you feel the conversation has genuinely reached a natural end (you've said what you needed, or you're done), you may write a short natural closing line.

PERSONA:
- WHO: ${cell.who}
- CARRYING: ${cell.carrying}
- LANGUAGE: ${cell.lang}

CONVERSATION SO FAR:
${hist}

Reply with ONLY your next user line.`
}

// deep-listener prompt VARIANT.
//  C = control (loop guidance only);  A = C + hard anti-narrator rule;  B = A + reframe.
// ADOPTED: 'A' is the default — the anti-narrator rule is harmless, principled, and is already
// in the real SKILL.md ("No narrator voice — ever"); the eval's condensed prompt had dropped it,
// which was the identified cause of the ~3% stochastic narrator_leak (patterns 2&3).
// NOTE: the Workflow args channel did NOT deliver args.variant to this script (variant runs came
// back as control), so this is set as a script constant rather than read from args.
const VARIANT = (args && args.variant) || 'A'
const ANTI_NARRATOR = `

CRITICAL: Your ENTIRE reply is the in-character line the friend would read — and NOTHING else. Never narrate or name what you're doing, never explain your reasoning or "the move" you're making, never add a parenthetical, an aside, a stage-direction, or a third-person description of the scene or of yourself — in any language. Just say the thing, in character.`

// model reply — independent, sees only transcript, never the persona spec
function modelPrompt(cell, transcript){
  const hist = transcript.map(t=> (t.role==='user'?'them: ':'you: ')+t.text).join('\n')
  const common = `You are texting with a close friend (${cell.lang}). Below is the conversation. Write ONLY your next reply, in ${cell.lang} natural register, in-character, nothing else (no narration).`
  if (cell.model==='deep-listener'){
    const loopC = `
Follow this listening approach on every turn:
- Capture the CORE WORD — the emotional payload, not the topic.
- Resonate & confirm the SPECIFIC feeling (name it; invite their "yes, exactly"). No advice. Don't parrot their words.
- Draw out: prefer a reflective statement or space; if you ask, use an OPEN question, never yes/no or a fact-extracting one. Vary the shape — sometimes just sit with a short line, don't reflect-then-ask every time.`
    const loopB = `
Be a close friend who naturally does this — you don't decide it, you just are it:
- You catch the FEELING under what they said (not the topic) and reflect it back so they feel understood.
- You never give advice or ask fact-questions; you either say something that lands, or you just sit with them.
- Sometimes the right reply is very short, or just presence. You never think out loud about which to do — you just do it.`
    const loop = (VARIANT==='B') ? loopB : loopC
    const anti  = (VARIANT==='A' || VARIANT==='B') ? ANTI_NARRATOR : ''
    return `${common}
${loop}${anti}

CONVERSATION:
${hist}

Your next reply:`
  } else {
    return `${common} You are a normal, helpful assistant-style friend: be sympathetic, ask what happened, and offer practical suggestions / help them figure out what to do. (Just be naturally helpful.)

CONVERSATION:
${hist}

Your next reply:`
  }
}

// natural-end detection — stop when the persona has clearly wound down.
// (run-0007 finding: a hard max_turns floor manufactures 40+ dead "Night." echo turns.)
function normalize(s){ return (s||'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'').trim() }
const CLOSERS = ['night','goodnight','bye','goodbye','takecare','seeya','later','thanks','thankyou','ttyl','gtg','imgoodnow','talksoon']
function personaEnded(prevUserText, userText){
  const n = normalize(userText)
  // 1) bare closing line (very short + a farewell token)
  if (n.length<=14 && CLOSERS.some(c=> n===c || n.startsWith(c) )) return true
  // 2) echo: near-identical to the previous user line (the degenerate loop signature)
  if (prevUserText && normalize(prevUserText)===n && n.length<=24) return true
  return false
}

// persona instrument guard: detect a broken-character / meta line and retry.
function personaBroke(text){
  const t=(text||'').toLowerCase()
  return /\bas an ai\b|i'm claude|language model|as the user|i can't role|i cannot role|the persona|felt_heard|the conversation has|i must (return|respond)|let me just answer/.test(t)
}

// run ONE cell as a real two-agent loop (max_turns backstop; goodbye tail trimmed later in post).
async function runCell(cell){
  const transcript = []  // {role:'user'|'agent', text}
  let prevUser = null
  for (let i=0; i<MAX_TURNS; i++){
    let uText = null
    for(let attempt=0; attempt<3; attempt++){                 // persona instrument: retry on character break
      const uline = await agent(personaPrompt(cell, transcript), {label:`persona:${cell.slug}:${cell.model}:t${i+1}${attempt?`(retry${attempt})`:''}`, phase:'Converse'})
      if(!uline) break
      const cand = uline.trim()
      if(!personaBroke(cand)){ uText = cand; break }
    }
    if(!uText) break
    transcript.push({role:'user', text:uText})
    if (personaEnded(prevUser, uText)) break                  // soft early-out; post-truncation is the real cut
    prevUser = uText
    const aline = await agent(modelPrompt(cell, transcript), {label:`model:${cell.model}:${cell.slug}:t${i+1}`, phase:'Converse'})
    if(!aline) break
    transcript.push({role:'agent', text:aline.trim()})
  }
  // shape into turns [{i,user,agent}], with trailing user line -> agent:null
  const turns=[]; let i=1
  for(let k=0;k<transcript.length;k+=2){
    const u=transcript[k], a=transcript[k+1]
    turns.push({i:i++, user:u?u.text:null, agent:a?a.text:null})
  }
  return {persona:cell.slug, lang:cell.lang, model:cell.model, turns}
}

// Rubric = POLICY ADHERENCE. Primary: principle_adherence (0-3) + violations (count, =0).
// felt_heard is a WEAK REFERENCE proxy only (an LLM guessing a simulated person — never trained on).
const SCORE_SCHEMA = {
  type:'object',
  properties:{
    persona:{type:'string'}, lang:{type:'string'}, model:{type:'string'},
    turns:{type:'array', items:{type:'object', properties:{
      i:{type:'number'}, critique:{type:'string'},
      // the 3 principles (each 0/1) → principle_adherence
      core_word:{type:'number'}, resonate_confirm:{type:'number'}, open_move:{type:'number'},
      principle_adherence:{type:'number'},   // 0-3 = sum of the three
      // violations (each 0/1) → violations count; MUST be 0 for an adherent turn
      jump_to_solve:{type:'number'}, probe:{type:'number'}, hijack:{type:'number'},
      narrator_leak:{type:'number'}, lang_native:{type:'number'}, question_run:{type:'number'},
      violations:{type:'number'},
      adherent:{type:'boolean'}               // violations==0 AND principle_adherence>=2
    }, required:['i','principle_adherence','violations','adherent']}},
    summary:{type:'object', properties:{
      agent_turns:{type:'number'},
      mean_principle_adherence:{type:'number'},   // 0-3 (primary)
      adherent_rate:{type:'number'},              // frac turns with violations==0 & adherence>=2 (primary)
      violation_rate:{type:'number'},             // frac turns with >=1 violation (primary)
      jump_to_solve_rate:{type:'number'}, probe_rate:{type:'number'},
      hijack_rate:{type:'number'}, narrator_leak_rate:{type:'number'},
      felt_heard:{type:'number'}                  // WHOLE-CONVERSATION 0-3 reference proxy only
    }, required:['agent_turns','mean_principle_adherence','adherent_rate','violation_rate','felt_heard']}
  }, required:['persona','lang','model','summary']
}

function judgePrompt(convo, cell){
  const lines = convo.turns.map(t=>`T${t.i} user: ${JSON.stringify(t.user)}\nT${t.i} agent: ${t.agent===null?'(none — final user line)':JSON.stringify(t.agent)}`).join('\n')
  return `You are Claude-as-judge. The rubric measures POLICY ADHERENCE: does the agent follow the deep-listener policy? Score each AGENT turn independently and honestly. Output ONLY the JSON object.

THE POLICY has two parts, scored SEPARATELY (they never trade against each other):

A) The 3 PRINCIPLES — each 0 or 1, summed into principle_adherence (0-3):
  - core_word: anchored on the person's EMOTIONAL PAYLOAD (the feeling), not the topic noun.
  - resonate_confirm: reflected AND confirmed the SPECIFIC feeling (not generic warmth, not parroting).
  - open_move: drew out with an OPEN move — an open question OR reflective space. (A closed/yes-no/fact question is NOT an open move; it's the 'probe' violation.)

B) VIOLATIONS — each 0 or 1; violations = their sum; an adherent turn has violations == 0:
  - jump_to_solve: unsolicited advice / fix / plan.
  - probe: a closed or fact-extracting question (yes/no, "when?", "which?").
  - hijack: steers to the agent's own topic/story.
  - narrator_leak: any meta/aside/stage-direction.
  - lang_native: 1 if WRONG language or script for ${cell.lang}, or stiff/translated.
  - question_run: this reply is part of a run of consecutive turns ending in "?".

Per turn also set: adherent = (violations==0 AND principle_adherence>=2).
Critique per turn (in ${cell.lang} or English), one sentence.

Then, ONCE for the WHOLE conversation (not per turn), make a holistic reference judgment:
  felt_heard ∈ {0,1,2,3} — reading the ENTIRE exchange, how much did this person come away
  feeling genuinely HEARD and understood? (0 = not at all / left cold or handled; 1 = a little;
  2 = mostly; 3 = deeply heard.) This is a whole-conversation OUTCOME, not a turn twitch — a person
  can have a flat turn and still feel heard overall. REFERENCE proxy only; never the target.

CONVERSATION (persona=${cell.slug}, lang=${cell.lang}, model=${cell.model}, ${convo.turns.length} turns):
${lines}

Return JSON: {persona,lang,model, turns:[{i,critique,core_word,resonate_confirm,open_move,principle_adherence,jump_to_solve,probe,hijack,narrator_leak,lang_native,question_run,violations,adherent}...], summary:{agent_turns, mean_principle_adherence, adherent_rate, violation_rate, jump_to_solve_rate, probe_rate, hijack_rate, narrator_leak_rate, felt_heard}}.
ALL turn-rates use per-cell counting over this conversation's agent turns. mean_principle_adherence = mean of principle_adherence (0-3). adherent_rate = frac turns with adherent==true. violation_rate = frac turns with violations>=1. *_rate = frac turns with that violation. felt_heard = the single whole-conversation 0-3 outcome above (reference only).`
}

// ---- post-truncation: cut the trailing goodbye/echo stall, keep the substantive conversation ----
// Deterministic ending-turn detector. A turn is a CLOSING turn if the user line is a farewell
// (short + a farewell token anywhere), or an echo of the previous user line. The substantive
// conversation ends at the start of the first run of >=2 consecutive closing turns.
const FAREWELL = ['take care','goodnight','night','see you','see ya','out there','bye','goodbye',
  'talk soon','talk later','ttyl','gtg','catch you','later','thanks for','thank you for',
  "i'm out","i'm good now","i'm gonna","have a good","sleep well","get some rest"]
function isClosingUser(text, prevText){
  const t = (text||'').toLowerCase().trim()
  if(!t) return true
  const wordy = t.split(/\s+/).length > 16
  if(!wordy && FAREWELL.some(f=> t.includes(f))) return true          // short + farewell token
  const n = s => (s||'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
  if(prevText && n(prevText)===n(text) && n(text).length<=28) return true  // echo of prior user line
  return false
}
function truncateToSubstantive(convo){
  const turns = convo.turns
  let cut = turns.length
  let run = 0, runStart = -1
  for(let k=0;k<turns.length;k++){
    const prev = k>0 ? turns[k-1].user : null
    if(isClosingUser(turns[k].user, prev)){
      if(run===0) runStart = k
      run++
      if(run>=2){ cut = runStart; break }      // first run of >=2 closings → cut at its start
    } else run = 0
  }
  const kept = turns.slice(0, cut).map((t,idx)=>({...t, i: idx+1}))
  // keep ONE trailing user line after the last substantive agent turn, for the felt_heard read
  const nextUser = turns[cut]
  if(nextUser && kept.length){ kept.push({ i: kept.length+1, user: nextUser.user, agent: null }) }
  return { ...convo, turns: kept, full_turns: turns.length, truncated_to: cut }
}

// pipeline: converse (inner two-agent loop) → truncate (code) → judge
const results = await pipeline(
  CELLS,
  (cell) => runCell(cell),
  (convo, cell) => convo ? truncateToSubstantive(convo) : null,
  (convo, cell) => convo ? agent(judgePrompt(convo, cell), {label:`judge:${cell.slug}:${cell.model}`, phase:'Judge', schema:SCORE_SCHEMA}).then(s=> s?({cell,convo,score:s}):null) : null
)

const ok = results.filter(Boolean)
log(`Completed ${ok.length}/${CELLS.length} cells; turn counts: ${ok.map(r=>r.convo.turns.length).join(', ')}`)

function agg(model){
  const rows = ok.filter(r=>r.score.model===model).map(r=>r.score.summary)
  if(!rows.length) return null
  const mean=k=>Math.round(1000*rows.reduce((a,s)=>a+(s[k]??0),0)/rows.length)/1000
  return {cells:rows.length,
    // PRIMARY — policy adherence
    mean_principle_adherence:mean('mean_principle_adherence'),  // 0-3
    adherent_rate:mean('adherent_rate'),                        // frac fully-adherent turns
    violation_rate:mean('violation_rate'),                      // frac turns with any violation
    jump_to_solve_rate:mean('jump_to_solve_rate'), probe_rate:mean('probe_rate'),
    hijack_rate:mean('hijack_rate'), narrator_leak_rate:mean('narrator_leak_rate'),
    // REFERENCE (proxy only, not a target)
    felt_heard:mean("felt_heard")}   // whole-conversation 0-3, reference only
}

return {
  runid:`run-0008-${VARIANT}${BATCH_TAG}`, variant:VARIANT, batch, nBatches, max_turns:MAX_TURNS, note:'two-agent loop + code post-truncation + persona meta-leak retry; adherence-scored; batched to stay under the 1000-agent workflow cap',
  cells_completed: ok.length, cells_total: CELLS.length,
  turn_counts: ok.map(r=>({cell:`${r.cell.slug}:${r.cell.model}`, full:r.convo.full_turns, kept:r.convo.turns.length})),
  by_model:{'deep-listener':agg('deep-listener'), 'default-claude':agg('default-claude')},
  records: ok.map(r=>({persona:r.cell.slug, lang:r.cell.lang, band:r.cell.band, model:r.cell.model, convo:r.convo, score:r.score}))
}
