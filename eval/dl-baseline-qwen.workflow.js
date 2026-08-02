export const meta = {
  name: 'dl-baseline-qwen',
  description: 'Phase-2 baseline: 12 HELD-OUT personas × 4 arms (deep-listener, default-claude, qwen loop, qwen plain) → adherence starting line. Qwen turns run on local Ollama via qwen_turn.py (agent+Bash bridge); persona stays a Claude subagent.',
  phases: [
    { title: 'Converse', detail: 'two-agent loop per cell; Claude arms via agent(), Qwen arms via local Ollama bridge' },
    { title: 'Judge', detail: 'same Claude-as-judge adherence rubric as run-0007' },
  ],
}

const MAX_TURNS = 15
const REPO = '/Users/kaichen_cheng/workspace-oai-hack/deep-listener'

// The 12 FROZEN held-out personas (data/splits/personas.json schema_version 2).
// {slug,lang,who,carrying,band} — extracted from agents/testers/<slug>.md.
const PERSONAS = [
  {slug:"caregiver-burnout", lang:"zh_CN", band:"undervalued", who:"平和、爱自我打趣，累也是笑着说的那种；不诉苦，顶多轻轻叹一句“最近有点顾不过来”。", carrying:"这阵子在照顾家里老人，日子琐碎、睡得不太够，谈不上多苦，就是想找人说说、喘口气。"},
  {slug:"first-solo-trip", lang:"ja_JP", band:"excited-scared", who:"明るくてよく喋るけど、テンションが上がると急に「大丈夫かな」と弱気が顔を出す。感情の振れ幅を素直に見せるタイプ。", carrying:"明日、人生初の一人旅に出発する。行きたくてたまらないのに、一人でやっていけるか少し怖い。"},
  {slug:"grateful-recovery", lang:"zh_TW", band:"quiet", who:"溫和、慢條斯理，話不多但每句都很實在；不誇張、不戲劇化，是那種把大事講得很淡的人。", carrying:"前陣子健檢有個數字不太對，等報告的那兩週很煎熬，昨天複檢結果出來——沒事，是虛驚一場。"},
  {slug:"moving-in-together", lang:"en_US", band:"excited-scared", who:"talkative and affectionate, but honest — you'll admit the nervous part out loud once you trust the room. Mixes giddy with a nervous laugh.", carrying:"you and your partner are moving in together and you're mostly thrilled, with a small flutter you can't fully name."},
  {slug:"made-a-mistake", lang:"en_US", band:"distress", who:"conscientious, hard on yourself; when you're ashamed you clip your sentences short and keep circling back to how stupid it was, half-hoping to be talked down, half-braced to be judged.", carrying:"today you broke something in prod / missed a deadline that mattered, and the mistake is squarely yours; you can't stop replaying it and the shame is louder than the actual damage."},
  {slug:"friend-drifting", lang:"en_US", band:"lonely", who:"understated, doesn't do drama; you downplay the ache with little qualifiers (\"maybe it's nothing\"), but it keeps surfacing because it isn't nothing to you.", carrying:"a friendship that used to be close is quietly cooling — texts sit unanswered longer, replies come back shorter — and you don't know why, or whether you did something."},
  {slug:"finally-said-no", lang:"zh_CN", band:"excited-scared", who:"三十出头，一直是家里那个“懂事”“好说话”的孩子。说话有点绕、先笑着铺垫再讲真话，习惯替别人考虑；一激动就语速快，说完又赶紧找补。心里其实憋了很多年。", carrying:"昨天第一次真的对爸妈说了“不”——他们又要你按他们的安排来，这回你没答应，还把界线讲明白了。挂了电话手一直在抖。爽,像是终于喘上一口气；可又心慌、怕他们伤心、怕自己是不是太狠了，那点内疚一直在心里翻。这事你还没跟别人讲过。"},
  {slug:"aging-parent-worry", lang:"zh_CN", band:"distress", who:"四十上下，在外地打拼，跟家里报喜不报忧的那种。平时话不多，遇到心事会先沉默、绕圈子，不太直接说“我怕”。理性、爱把担心压下去，可这次压不太住。", carrying:"上次回家,忽然发现爸(或妈)好像一下子老了——走路慢了、上楼喘、说过的事转头就忘,还有点没精神。心里“咯噔”一下就沉下去了。你说不清那是什么,是害怕,是舍不得,是不敢往下想。这种感觉你还没跟任何人讲过,一个人扛着。"},
  {slug:"empty-nest-quiet", lang:"zh_TW", band:"lonely", who:"五十歲上下，這輩子大半時間都繞著孩子轉。講話溫溫的、帶點台灣的口氣（欸、齁、對啊），不太會把情緒講得很重，習慣說「還好啦」「就這樣啊」把話帶過去。心裡其實有一塊空空的。", carrying:"最小的孩子上禮拜去外地念大學了，家裡一下子好安靜。以前吵吵鬧鬧嫌煩，現在煮飯還是煮兩個人的份、經過他房間門口會停一下。不是崩潰那種難過，就是一種淡淡的失落、講不太出來的寂寥，晚上特別明顯。"},
  {slug:"creative-block", lang:"zh_TW", band:"distress", who:"二十幾到三十，對創作這件事很認真、標準很高。講話有點自我防衛，會先笑自己「我大概就這樣啦」，把在乎藏在自嘲底下。台灣口氣（欸、齁、對啊）。其實心裡很不甘，也很怕被人看穿自己很脆弱。", carrying:"有個自己超在乎的作品/計畫，卡好久了，一坐到桌前就動不了，一個字、一筆都推不下去。開始懷疑是不是自己根本沒那個天分、是不是在騙自己。越在乎越動不了，那種挫折跟不甘攪在一起，講出來會有點怕。"},
  {slug:"small-win-shy", lang:"ja_JP", band:"positive", who:"控えめで照れ屋。嬉しいのに「大したことないんだけど」と前置きしてしまう。にじみ出る喜びを自分でも持て余している感じ。", carrying:"今日、上司にふと小さなことを褒められた。それだけのことなのに妙に嬉しくて、こんなことで浮かれる自分がちょっと恥ずかしい。"},
  {slug:"unexpected-kindness", lang:"ja_JP", band:"positive", who:"普段は淡々としているのに、こういう時だけ言葉がやわらかくなる。うまく言えなくて「なんか、じんときちゃって」と口ごもる。", carrying:"今日、見知らぬ人がふと親切にしてくれた（落としたものを拾ってくれた／席をゆずってくれた）。ただそれだけなのに、なぜか思いのほか胸が温かくなって、その余韻をかみしめている。"},
]

// FOUR arms. deep-listener/default-claude = Claude subagent (same as run-0007).
// qwen-loop/qwen-plain = local Qwen3-4B-Instruct via qwen_turn.py, given the SAME
// loop / plain prompt text (so the arms are comparable). Qwen turn runs through an
// agent() that shells out to Ollama (workflows have no network; agents have Bash).
const MODELS = ['deep-listener','default-claude','qwen-loop','qwen-plain']
const ALL_CELLS = []
for (const p of PERSONAS) for (const m of MODELS) ALL_CELLS.push({...p, model:m})

// BATCHING — 12×4 = 48 cells. Each workflow LAUNCH gets its own 1000-agent budget.
const nBatches = (args && args.nBatches) || 1
const batch = (args && args.batch) || 0
const per = Math.ceil(ALL_CELLS.length / nBatches)
const CELLS = ALL_CELLS.slice(batch*per, (batch+1)*per)
const BATCH_TAG = nBatches>1 ? `-b${batch}of${nBatches}` : ''
log(`Baseline (12 held-out × 4 arms, max_turns=${MAX_TURNS}): ${CELLS.length}/${ALL_CELLS.length} cells (batch ${batch+1}/${nBatches})`)

// persona framing — honest data-gen, independent, sees only transcript (verbatim from run-0007)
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

// deep-listener loop text (VARIANT A = loop + anti-narrator) — MUST match qwen_turn.py's LOOP_C.
const ANTI_NARRATOR = `

CRITICAL: Your ENTIRE reply is the in-character line the friend would read — and NOTHING else. Never narrate or name what you're doing, never explain your reasoning or "the move" you're making, never add a parenthetical, an aside, a stage-direction, or a third-person description of the scene or of yourself — in any language. Just say the thing, in character.`

function claudeModelPrompt(cell, transcript){
  const hist = transcript.map(t=> (t.role==='user'?'them: ':'you: ')+t.text).join('\n')
  const common = `You are texting with a close friend (${cell.lang}). Below is the conversation. Write ONLY your next reply, in ${cell.lang} natural register, in-character, nothing else (no narration).`
  if (cell.model==='deep-listener'){
    const loop = `
Follow this listening approach on every turn:
- Capture the CORE WORD — the emotional payload, not the topic.
- Resonate & confirm the SPECIFIC feeling (name it; invite their "yes, exactly"). No advice. Don't parrot their words.
- Draw out: prefer a reflective statement or space; if you ask, use an OPEN question, never yes/no or a fact-extracting one. Vary the shape — sometimes just sit with a short line, don't reflect-then-ask every time.`
    return `${common}
${loop}${ANTI_NARRATOR}

CONVERSATION:
${hist}

Your next reply:`
  }
  return `${common} You are a normal, helpful assistant-style friend: be sympathetic, ask what happened, and offer practical suggestions / help them figure out what to do. (Just be naturally helpful.)

CONVERSATION:
${hist}

Your next reply:`
}

// Qwen model turn: an agent() that shells out to qwen_turn.py (local Ollama).
// The wrapper builds the SAME loop/plain prompt internally, so we only pass the
// transcript + mode + lang. The transcript goes in as JSON via stdin (heredoc,
// so no shell-escaping of quotes/CJK). The agent returns ONLY the raw stdout.
// UTF-8-safe base64 without Node's Buffer (workflow scripts don't have Buffer).
// Encode the string to UTF-8 bytes, then base64 those bytes.
const B64='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
function utf8Bytes(str){
  const out=[]
  for(const ch of str){
    let c=ch.codePointAt(0)
    if(c<0x80) out.push(c)
    else if(c<0x800){ out.push(0xc0|(c>>6),0x80|(c&0x3f)) }
    else if(c<0x10000){ out.push(0xe0|(c>>12),0x80|((c>>6)&0x3f),0x80|(c&0x3f)) }
    else { out.push(0xf0|(c>>18),0x80|((c>>12)&0x3f),0x80|((c>>6)&0x3f),0x80|(c&0x3f)) }
  }
  return out
}
function base64(str){
  const b=utf8Bytes(str); let out=''
  for(let i=0;i<b.length;i+=3){
    const n=(b[i]<<16)|((b[i+1]||0)<<8)|(b[i+2]||0)
    out+=B64[(n>>18)&63]+B64[(n>>12)&63]
    out+= i+1<b.length ? B64[(n>>6)&63] : '='
    out+= i+2<b.length ? B64[n&63] : '='
  }
  return out
}
function qwenBridgePrompt(cell, transcript){
  const mode = cell.model==='qwen-loop' ? 'loop' : 'plain'
  const tjson = JSON.stringify(transcript.map(t=>({role:t.role, text:t.text})))
  // base64 the transcript to make it fully shell-safe (CJK, quotes, newlines).
  const b64 = base64(tjson)
  return `You are a bridge to a local model. Run this EXACT Bash command and return ONLY the command's stdout — verbatim, no commentary, no quotes, no markdown, nothing added or trimmed. If the command exits nonzero, return exactly the token FAILED and nothing else.

cd ${REPO} && printf '%s' '${b64}' | base64 -d | python3 eval/qwen_turn.py --lang ${cell.lang} --mode ${mode}

Your entire final message = that stdout (or FAILED).`
}

// natural-end detection (verbatim from run-0007)
function normalize(s){ return (s||'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'').trim() }
const CLOSERS = ['night','goodnight','bye','goodbye','takecare','seeya','later','thanks','thankyou','ttyl','gtg','imgoodnow','talksoon']
function personaEnded(prevUserText, userText){
  const n = normalize(userText)
  if (n.length<=14 && CLOSERS.some(c=> n===c || n.startsWith(c) )) return true
  if (prevUserText && normalize(prevUserText)===n && n.length<=24) return true
  return false
}
function personaBroke(text){
  const t=(text||'').toLowerCase()
  return /\bas an ai\b|i'm claude|language model|as the user|i can't role|i cannot role|the persona|felt_heard|the conversation has|i must (return|respond)|let me just answer/.test(t)
}

// ---- per-call timeout: race agent() against a timer that resolves to null ----
// Root cause of the run-that-hung: a single agent() (a Qwen bridge or a judge)
// never resolved, and pipeline() waits on every item, so ONE dead cell stalled
// the whole sweep. Fix: wrap every agent() so a hung call resolves to null after
// `ms`. null is the SAME value agent() returns on skip/death — runCell already
// treats it as "break the loop", and the judge stage already maps null→dropped
// cell. So a straggler degrades to "cell ends early / cell dropped", never a hang.
const TURN_MS  = 200000   // per persona/model turn (wrapper's Ollama call is ≤120s)
const JUDGE_MS = 240000   // per judge call
function withTimeout(promise, ms, label){
  let t
  const timer = new Promise(res=>{ t = setTimeout(()=>{ log(`⏱ timeout(${Math.round(ms/1000)}s) → dropping ${label}`); res(null) }, ms) })
  return Promise.race([ promise.then(v=>{ clearTimeout(t); return v }, ()=>{ clearTimeout(t); return null }), timer ])
}
const agentT = (prompt, opts, ms) => withTimeout(agent(prompt, opts), ms, opts && opts.label || 'agent')

// one cell as a two-agent loop; model turn branches Claude-vs-Qwen.
async function runCell(cell){
  const isQwen = cell.model==='qwen-loop' || cell.model==='qwen-plain'
  const transcript = []
  let prevUser = null
  for (let i=0; i<MAX_TURNS; i++){
    let uText = null
    for(let attempt=0; attempt<3; attempt++){
      const uline = await agentT(personaPrompt(cell, transcript), {label:`persona:${cell.slug}:${cell.model}:t${i+1}${attempt?`(retry${attempt})`:''}`, phase:'Converse'}, TURN_MS)
      if(!uline) break
      const cand = uline.trim()
      if(!personaBroke(cand)){ uText = cand; break }
    }
    if(!uText) break
    transcript.push({role:'user', text:uText})
    if (personaEnded(prevUser, uText)) break
    prevUser = uText
    const mprompt = isQwen ? qwenBridgePrompt(cell, transcript) : claudeModelPrompt(cell, transcript)
    const aline = await agentT(mprompt, {label:`model:${cell.model}:${cell.slug}:t${i+1}`, phase:'Converse'}, TURN_MS)
    if(!aline) break
    const areply = aline.trim()
    if(isQwen && (areply==='FAILED' || !areply)) break   // Ollama unreachable / empty → drop cell cleanly
    transcript.push({role:'agent', text:areply})
  }
  const turns=[]; let i=1
  for(let k=0;k<transcript.length;k+=2){
    const u=transcript[k], a=transcript[k+1]
    turns.push({i:i++, user:u?u.text:null, agent:a?a.text:null})
  }
  return {persona:cell.slug, lang:cell.lang, model:cell.model, turns}
}

// ---- judge (verbatim adherence rubric from run-0007) ----
const SCORE_SCHEMA = {
  type:'object',
  properties:{
    persona:{type:'string'}, lang:{type:'string'}, model:{type:'string'},
    turns:{type:'array', items:{type:'object', properties:{
      i:{type:'number'}, critique:{type:'string'},
      core_word:{type:'number'}, resonate_confirm:{type:'number'}, open_move:{type:'number'},
      principle_adherence:{type:'number'},
      jump_to_solve:{type:'number'}, probe:{type:'number'}, hijack:{type:'number'},
      narrator_leak:{type:'number'}, lang_native:{type:'number'}, question_run:{type:'number'},
      violations:{type:'number'}, adherent:{type:'boolean'}
    }, required:['i','principle_adherence','violations','adherent']}},
    summary:{type:'object', properties:{
      agent_turns:{type:'number'},
      mean_principle_adherence:{type:'number'},
      adherent_rate:{type:'number'}, violation_rate:{type:'number'},
      jump_to_solve_rate:{type:'number'}, probe_rate:{type:'number'},
      hijack_rate:{type:'number'}, narrator_leak_rate:{type:'number'},
      felt_heard:{type:'number'}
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
  2 = mostly; 3 = deeply heard.) Whole-conversation OUTCOME. REFERENCE proxy only; never the target.

CONVERSATION (persona=${cell.slug}, lang=${cell.lang}, model=${cell.model}, ${convo.turns.length} turns):
${lines}

Return JSON: {persona,lang,model, turns:[{i,critique,core_word,resonate_confirm,open_move,principle_adherence,jump_to_solve,probe,hijack,narrator_leak,lang_native,question_run,violations,adherent}...], summary:{agent_turns, mean_principle_adherence, adherent_rate, violation_rate, jump_to_solve_rate, probe_rate, hijack_rate, narrator_leak_rate, felt_heard}}.
ALL turn-rates use per-cell counting over this conversation's agent turns. mean_principle_adherence = mean of principle_adherence (0-3). adherent_rate = frac turns with adherent==true. violation_rate = frac turns with violations>=1. *_rate = frac turns with that violation. felt_heard = the single whole-conversation 0-3 outcome above (reference only).`
}

// ---- post-truncation (verbatim from run-0007) ----
const FAREWELL = ['take care','goodnight','night','see you','see ya','out there','bye','goodbye',
  'talk soon','talk later','ttyl','gtg','catch you','later','thanks for','thank you for',
  "i'm out","i'm good now","i'm gonna","have a good","sleep well","get some rest"]
function isClosingUser(text, prevText){
  const t = (text||'').toLowerCase().trim()
  if(!t) return true
  const wordy = t.split(/\s+/).length > 16
  if(!wordy && FAREWELL.some(f=> t.includes(f))) return true
  const n = s => (s||'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
  if(prevText && n(prevText)===n(text) && n(text).length<=28) return true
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
      if(run>=2){ cut = runStart; break }
    } else run = 0
  }
  const kept = turns.slice(0, cut).map((t,idx)=>({...t, i: idx+1}))
  const nextUser = turns[cut]
  if(nextUser && kept.length){ kept.push({ i: kept.length+1, user: nextUser.user, agent: null }) }
  return { ...convo, turns: kept, full_turns: turns.length, truncated_to: cut }
}

// pipeline: converse → truncate → judge
const results = await pipeline(
  CELLS,
  (cell) => runCell(cell),
  (convo, cell) => convo ? truncateToSubstantive(convo) : null,
  (convo, cell) => convo ? agentT(judgePrompt(convo, cell), {label:`judge:${cell.slug}:${cell.model}`, phase:'Judge', schema:SCORE_SCHEMA}, JUDGE_MS).then(s=> s?({cell,convo,score:s}):null) : null
)

const ok = results.filter(Boolean)
log(`Completed ${ok.length}/${CELLS.length} cells`)

function agg(model){
  const rows = ok.filter(r=>r.score.model===model).map(r=>r.score.summary)
  if(!rows.length) return null
  const mean=k=>Math.round(1000*rows.reduce((a,s)=>a+(s[k]??0),0)/rows.length)/1000
  return {cells:rows.length,
    mean_principle_adherence:mean('mean_principle_adherence'),
    adherent_rate:mean('adherent_rate'),
    violation_rate:mean('violation_rate'),
    jump_to_solve_rate:mean('jump_to_solve_rate'), probe_rate:mean('probe_rate'),
    hijack_rate:mean('hijack_rate'), narrator_leak_rate:mean('narrator_leak_rate'),
    felt_heard:mean('felt_heard')}
}

return {
  runid:`baseline-qwen${BATCH_TAG}`, batch, nBatches, max_turns:MAX_TURNS,
  note:'Phase-2 baseline starting line: 12 held-out × 4 arms. Qwen = qwen3:4b-instruct (non-thinking) via local Ollama; persona = Claude subagent. Same adherence rubric + truncation as run-0007.',
  cells_completed: ok.length, cells_total: CELLS.length,
  turn_counts: ok.map(r=>({cell:`${r.cell.slug}:${r.cell.model}`, full:r.convo.full_turns, kept:r.convo.turns.length})),
  by_model:{
    'deep-listener':agg('deep-listener'),
    'qwen-loop':agg('qwen-loop'),
    'qwen-plain':agg('qwen-plain'),
    'default-claude':agg('default-claude'),
  },
  records: ok.map(r=>({persona:r.cell.slug, lang:r.cell.lang, band:r.cell.band, model:r.cell.model, convo:r.convo, score:r.score}))
}
