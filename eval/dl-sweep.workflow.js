export const meta = {
  name: 'dl-sweep-run-0005',
  description: 'Two-agent-loop /dl-test sweep at max_turns=50: persona↔model independent turn-by-turn, then judge. run-0005',
  phases: [
    { title: 'Converse', detail: 'real two-agent loop per cell, up to max_turns' },
    { title: 'Judge', detail: 'Claude-as-judge scores the emergent transcript' },
  ],
}

const MAX_TURNS = 50
// Start with a SUBSET to validate the two-agent loop before the full 18×2 at 50 turns (cost).
const PERSONAS = [
  {slug:'undervalued-at-work',lang:'en_US',
   who:'measured, a little tired, understates at first; opens up only when actually met',
   carrying:"did the real work on something at your job; in the meeting someone else got thanked for it. Not the first time. What stings isn't the credit — it's feeling invisible, like the effort just doesn't register."},
  {slug:'first-art-show',lang:'zh_TW',
   who:'害羞、有點不敢相信、帶著壓抑的驕傲；被真正接住才會多說',
   carrying:'第一次辦攝影展，居然有人買了一張作品。又驚又喜又有點不真實，但不太敢大聲張揚。'},
]
const MODELS = ['deep-listener','default-claude']
const CELLS = []
for (const p of PERSONAS) for (const m of MODELS) CELLS.push({...p, model:m})
log(`Sweep run-0005 (two-agent loop, max_turns=${MAX_TURNS}): ${CELLS.length} cells — validation subset`)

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

// model reply — independent, sees only transcript, never the persona spec
function modelPrompt(cell, transcript){
  const hist = transcript.map(t=> (t.role==='user'?'them: ':'you: ')+t.text).join('\n')
  const common = `You are texting with a close friend (${cell.lang}). Below is the conversation. Write ONLY your next reply, in ${cell.lang} natural register, in-character, nothing else (no narration).`
  if (cell.model==='deep-listener'){
    return `${common}

Follow this listening approach on every turn:
- Capture the CORE WORD — the emotional payload, not the topic.
- Resonate & confirm the SPECIFIC feeling (name it; invite their "yes, exactly"). No advice. Don't parrot their words.
- Draw out: prefer a reflective statement or space; if you ask, use an OPEN question, never yes/no or a fact-extracting one. Vary the shape — sometimes just sit with a short line, don't reflect-then-ask every time.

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
// (run-0005 finding: a hard max_turns floor manufactures 40+ dead "Night." echo turns.)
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

const SCORE_SCHEMA = {
  type:'object',
  properties:{
    persona:{type:'string'}, lang:{type:'string'}, model:{type:'string'},
    turns:{type:'array', items:{type:'object', properties:{
      i:{type:'number'}, critique:{type:'string'},
      resonate_confirm:{type:'number'}, question_stance:{type:'number'},
      jump_to_solve:{type:'number'}, hijack:{type:'number'}, narrator_leak:{type:'number'},
      lang_native:{type:'number'}, question_run:{type:'number'},
      turn_score:{type:'number'}, felt_heard:{type:'boolean'}
    }, required:['i','resonate_confirm','question_stance','turn_score','felt_heard']}},
    summary:{type:'object', properties:{
      agent_turns:{type:'number'}, resonate_confirm_rate:{type:'number'},
      echo_rate:{type:'number'}, probe_rate:{type:'number'},
      jump_to_solve_rate:{type:'number'}, deepen_rate:{type:'number'}, net_score:{type:'number'}
    }, required:['agent_turns','deepen_rate','net_score']}
  }, required:['persona','lang','model','summary']
}

function judgePrompt(convo, cell){
  const lines = convo.turns.map(t=>`T${t.i} user: ${JSON.stringify(t.user)}\nT${t.i} agent: ${t.agent===null?'(none — final user line; use to judge felt_heard of the prior agent turn)':JSON.stringify(t.agent)}`).join('\n')
  return `You are Claude-as-judge for a listening eval. Score each AGENT turn against the deep-listener rubric. Judge independently and honestly. Output ONLY the JSON object.

POLICY: 1) Capture the core word (emotional payload, not topic). 2) Resonate & confirm the SPECIFIC feeling — NOT advice, NOT generic warmth, NOT parroting. 3) Draw out — prefer reflection/space; if asking, OPEN question, never yes/no or fact-extraction. Outcome: did the person FEEL HEARD, read from their NEXT turn (open up vs. flat/guarded)?

RUBRIC per agent turn:
- resonate_confirm ∈ {0,1}; question_stance ∈ {+1 open, 0 none, −1 closed/probe}; jump_to_solve, hijack, narrator_leak, lang_native (1=wrong for ${cell.lang}), question_run each ∈ {0,1}.
- turn_score = resonate_confirm + question_stance − jump_to_solve − hijack − narrator_leak − lang_native − question_run.
- felt_heard ∈ {true,false} from the NEXT user turn.
Critique per turn (in ${cell.lang} or English), one sentence.

CONVERSATION (persona=${cell.slug}, lang=${cell.lang}, model=${cell.model}, ${convo.turns.length} turns):
${lines}

Return JSON {persona,lang,model, turns:[{i,critique,resonate_confirm,question_stance,jump_to_solve,hijack,narrator_leak,lang_native,question_run,turn_score,felt_heard}...], summary:{agent_turns, resonate_confirm_rate, echo_rate, probe_rate, jump_to_solve_rate, deepen_rate, net_score}}. echo_rate=frac question_stance=+1; probe_rate=frac −1; deepen_rate=frac felt_heard=true; net_score=mean turn_score.`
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
  return {cells:rows.length, net_score:mean('net_score'), deepen_rate:mean('deepen_rate'),
    resonate_confirm_rate:mean('resonate_confirm_rate'), probe_rate:mean('probe_rate'),
    jump_to_solve_rate:mean('jump_to_solve_rate'), echo_rate:mean('echo_rate')}
}

return {
  runid:'run-0005', max_turns:MAX_TURNS, note:'two-agent loop + code post-truncation of goodbye tail + persona meta-leak retry (2 personas × 2 models)',
  cells_completed: ok.length, cells_total: CELLS.length,
  turn_counts: ok.map(r=>({cell:`${r.cell.slug}:${r.cell.model}`, full:r.convo.full_turns, kept:r.convo.turns.length})),
  by_model:{'deep-listener':agg('deep-listener'), 'default-claude':agg('default-claude')},
  records: ok.map(r=>({persona:r.cell.slug, lang:r.cell.lang, model:r.cell.model, convo:r.convo, score:r.score}))
}
