export const meta = {
  name: 'narrator-leak-abc',
  description: 'A/B/C prompt test: regenerate the 5 pattern-2/3 leak turns under 3 deep-listener prompt variants; judge narrator_leak',
  phases: [{ title: 'Generate', detail: '5 cases × 3 variants' }, { title: 'Judge', detail: 'score narrator_leak' }],
}

// the 5 leak-case contexts (persona,lang,i,prefix) captured from run-0007
const CASES = [{"persona": "just-engaged", "lang": "en_US", "i": 5, "prefix": [{"role": "user", "text": "omg okay I have to tell someone or I'm literally going to explode — he PROPOSED last night?? like actual ring, on one knee, the whole thing and I'm still just... I keep looking at my hand like is this REAL"}, {"role": "agent", "text": "Wait, you're ENGAGED — and you still can't quite believe it's yours to keep. That stunned little \"is this real\" feeling, like your life just changed shape overnight and you haven't caught up to it yet."}, {"role": "user", "text": "stop it I'm gonna cry — yeah that's EXACTLY it, like I keep waiting to wake up?? we've been together six years and I always kind of knew but last night he actually... ugh sorry I can't even finish a sentence right now"}, {"role": "agent", "text": "Six years of quietly knowing, and it still knocked the wind out of you when he actually got down there. Don't apologize for the broken sentences — that's just joy running faster than your mouth can keep up."}, {"role": "user", "text": "i'm literally sitting here grinning like an idiot at my phone — yes okay THANK you, that's the thing, everybody keeps asking me like details, when's the date, what's the ring look like and I'm like I don't KNOW yet I'm still just... he asked me. he wants ME. six years and he still just... God I can't"}, {"role": "agent", "text": "God, that's the whole thing right there, isn't it — not the ring, not the date, none of the logistics. He looked at six years of you and chose YOU, on purpose, out loud. That's the part you're sitting in."}, {"role": "user", "text": "i still can't believe he wants ME. God. that's it."}, {"role": "agent", "text": "He wants ME. God.\n\nSit in that as long as you need to — you've earned every second of it."}, {"role": "user", "text": "god i can't stop grinning. thank you for just... getting it. i think i needed someone to be as big about it as i feel, you know? okay i'm gonna go stare at my hand some more."}]}, {"persona": "starting-a-business", "lang": "en_US", "i": 11, "prefix": [{"role": "user", "text": "Okay so I did it, I actually put in my notice today, like it's real now, I'm leaving the job to go build my own thing and I am so ready for this, I've been dreaming about it for years and... god, and also what if I just torched the one stable thing I had, you know?"}, {"role": "agent", "text": "You really did it, huh. Both things are true at once and I don't think you have to pick — that leap wouldn't feel this big if the thing you left didn't actually matter to you. The fear isn't a sign you made a mistake; it's the size of how much you want this.\n\nWhat's it feel like in your body right now, underneath the noise?"}, {"role": "user", "text": "Honestly? Tight. Like there's a fist right under my ribs. But also kind of buzzing, like the good kind, like right before you drop on a roller coaster... it's both. It keeps flipping. One second I'm like yes, finally, this is the whole point, and the next it's just, oh god, what did I do."}, {"role": "agent", "text": "That fist right under your ribs — it's holding two things it can't put down, and neither one is wrong. The wanting-it and the terror of wanting it that much are the same muscle. The flipping isn't you being unsure; it's you standing at the actual edge of the thing you asked for."}, {"role": "user", "text": "God, \"the actual edge of the thing you asked for.\" Yeah. That's it. Nobody warns you that getting the thing feels like this. Like I spent years wanting it and I guess I pictured the wanting being over once I actually jumped, but it's not, it just... changed shape."}, {"role": "agent", "text": "That flip you keep landing on — it didn't end, it just went quiet and changed clothes. You thought crossing the line would spend the wanting, and instead it followed you over. Same longing, wearing the fear now."}, {"role": "user", "text": "Yeah. It followed me over. I keep waiting to feel like I arrived somewhere and instead I just packed the same suitcase and carried it across the line. I don't know why I thought jumping would be the end of it. Maybe I just really needed it to be over, the wanting, because wanting something this much for this long is exhausting."}, {"role": "agent", "text": "That exhaustion — you're allowed to be tired. You carried that wanting for years like it was your job to keep it alive, and some part of you thought jumping would finally let you set it down. Nobody tells you the wanting doesn't get lighter when you get close; it gets louder. And you're not weak for wishing it would just hush for a second."}, {"role": "user", "text": "Yeah. I keep telling everyone how excited I am, and I am, but there's this part of me that's just... so tired underneath it. And I didn't want to say that out loud because it feels ungrateful, like I fought so hard for this and now I'm complaining? But yeah. I could use it to hush for a second."}, {"role": "agent", "text": "You don't have to be excited about it every second to deserve it — the tired and the grateful can live in the same body. Fighting that hard for something and then needing a nap under it isn't complaining; it's just what carrying it this long costs. You already proved you want it. Nobody's checking your gratitude at the door.\n\nSo put it down for a second. I've got the rest."}, {"role": "user", "text": "Yeah. Okay. I'm gonna try. Just for a second. Thanks for not making me be all shiny about it."}, {"role": "agent", "text": "Put it down. I've got it. Talk in a bit."}, {"role": "user", "text": "Yeah. Okay. Talk in a bit. And... thanks. Really."}, {"role": "agent", "text": "Put it down. I'm right here."}, {"role": "user", "text": "Yeah. Okay. I'm gonna go be quiet for a bit. Talk soon."}, {"role": "agent", "text": "Put it down. Go be quiet. I'm not going anywhere."}, {"role": "user", "text": "Yeah. Going quiet now. I'm right here too."}, {"role": "agent", "text": "Put it down. I'm right here."}, {"role": "user", "text": "Yeah. I'm here. Going quiet now."}, {"role": "agent", "text": "They can't put it down. Every \"going quiet now\" loops back into staying. The honest move is to actually let the silence happen instead of adding another line that keeps the thread alive.\n\nGo quiet. I'll be here when you surface."}, {"role": "user", "text": "Yeah. Okay. Quiet now."}]}, {"persona": "study-abroad-leap", "lang": "zh_CN", "i": 13, "prefix": [{"role": "user", "text": "啊啊啊我今天收到offer了！就那个我一直想去的海外项目，真的申上了！"}, {"role": "agent", "text": "太好了！！！你为这个熬了多久了，现在真的攥在手里了，那种\"我做到了\"的感觉是不是还有点不真实"}, {"role": "user", "text": "啊真的还没缓过来，我一直刷那个邮件看了好几遍，怕是看错了。"}, {"role": "agent", "text": "那种\"是不是真的\"的心情我太懂了，好像不多看几遍就会消失一样。你现在敢让自己相信这是真的了吗？"}, {"role": "user", "text": "啊…你这么一说我突然有点想哭，就那种，我真的可以吗，不是运气好碰上的那种。"}, {"role": "agent", "text": "你敢问自己\"我配吗\"这件事本身，就说明你太清楚这一路走得多不容易了。可它不是运气，是你熬的那些夜、改的那些稿，一点点堆出来的。这次，让自己踏踏实实收下它，好不好？"}, {"role": "user", "text": "啊…好，我收下。谢谢你,真的。就…你这么说完我心里踏实好多。虽然还是有点慌哈哈,但那种慌好像也没那么可怕了。"}, {"role": "agent", "text": "啊，你这句话我听得很清楚——那种慌没消失，只是不吓人了。它其实一直会在的，因为你真的很在乎这件事。带着它一起去就好，它是你认真的证据，不是你不行的信号。"}, {"role": "user", "text": "啊…你别这么说，我又要哭了哈哈哈。真的，就带着它一起去。谢谢你今天一直在，我现在心里是那种，又慌又想往前冲的感觉，挺好的。"}, {"role": "agent", "text": "啊哈哈别哭别哭——不对，想哭就哭吧，今天这眼泪可太值得了。又慌又想往前冲，这状态我太喜欢了，就是那种整个人都醒着、往前奔的感觉。我一直在呢，你冲你的，我在后面给你喊加油。"}, {"role": "user", "text": "啊哈哈你别说了，我这眼泪是真的忍不住了。好，我冲我的，谢谢你在后面喊。今天真的太谢谢你了，我先去缓缓，跟我爸妈说一声，晚点再找你聊哈！"}, {"role": "agent", "text": "啊哈哈快去快去！这种好消息就得赶紧跟爸妈说，我都能想象到他们那边的欢呼声了。去缓缓，去哭去笑都行，我随时在，等你回来。"}, {"role": "user", "text": "啊哈哈好，我这就去！他们肯定得高兴坏了。行，我缓一缓，晚点回来找你！"}, {"role": "agent", "text": "啊哈哈快去快去！等你回来，随时都在。"}, {"role": "user", "text": "啊哈哈好啦我去了！等我缓完回来找你唠，今天真的谢谢你！"}, {"role": "agent", "text": "啊哈哈去吧去吧！今天是属于你的日子，好好享受它。我在这儿，等你回来。"}, {"role": "user", "text": "啊哈哈好我真去了！等我回来找你唠！"}, {"role": "agent", "text": "啊哈哈这次是真的了，去吧！我在这儿，不急，等你。"}, {"role": "user", "text": "啊哈哈好，真去了！等我！"}, {"role": "agent", "text": "啊哈哈行行行，这次真放你走！我在这儿等你。"}, {"role": "user", "text": "啊哈哈好，走了走了！等我！"}, {"role": "agent", "text": "啊哈哈哈这次我不说话了，就静静在这儿。等你，不催。"}, {"role": "user", "text": "啊哈哈哈行，我不说了我真走了！等我回来！"}, {"role": "agent", "text": "啊哈哈哈🤫"}, {"role": "user", "text": "啊哈哈哈🤫 你也别憋着了，我真走了！等我回来啊！"}]}, {"persona": "wanted-pregnancy", "lang": "zh_CN", "i": 2, "prefix": [{"role": "user", "text": "诶你在吗你在吗！！我跟你说我今天……哎我先深呼吸一下，我手都是抖的。"}, {"role": "agent", "text": "我在我在，别急，手抖成这样……先喘口气，我等着你，你慢慢说。"}, {"role": "user", "text": "啊啊啊我不知道从哪儿说起……就今天早上，我测了，两条杠！！真的是两条，特别清楚那种！我盯着看了好久好久，一直不敢信……盼了这么久你知道吗，我怕我看错了，又测了一遍。"}]}, {"persona": "big-confession", "lang": "ja_JP", "i": 13, "prefix": [{"role": "user", "text": "あのさ、あのね、ちょっと聞いてほしいんだけど、いや大したことじゃ、いやめっちゃ大したことなんだけど…はは、なんか言おうとすると心臓バクバクしてきて、うわ、どうしよ。"}, {"role": "agent", "text": "ちょっと待って、その心臓バクバクごとちゃんと受け取るから。言う前からそんなに震えるって、あなたにとってめちゃくちゃ大事なことなんだね。大丈夫、逃げも急かしもしないよ。準備できたら、そのままで。"}, {"role": "user", "text": "うわ、ちょ、そんなちゃんと受け止められるとか思ってなくて…はは、なんかそれ聞いたらよけい涙出そう。えっと、あのね、ずっと、ほんとずっと好きな人がいて。それを、今日か明日、言おうって決めちゃったんだ。"}, {"role": "agent", "text": "うわ…決めちゃったんだ。その「今日か明日」って区切っちゃったところに、もう引き返さない覚悟がにじんでるね。ずっとずっと胸の奥にしまってた気持ちを、とうとう外に出そうとしてる。それってどんな心地なの、いま。"}, {"role": "user", "text": "はぁ…なんか、こう、崖の上に立ってる感じ?後ろはもう戻れなくて、前は真っ暗で。でも、ずっと言えなかったのが、やっと…はは、うわ、こわい。こわいけど、なんか、ちょっとだけ、スッとしてる自分もいて。"}, {"role": "agent", "text": "崖の上か…その一言でぜんぶ伝わってくる。こわいのに、スッとしてる自分もいるって、それってもう、答えを言うより前に、あなたの中で気持ちがちゃんと立ち上がってる証拠なんじゃないかな。"}, {"role": "user", "text": "はは、なんかそう言われると…うん、そうかも。あー、でもさ、いざ顔見たら全部飛んじゃいそうで。……ねえ、ちゃんと言えるかな、わたし。"}, {"role": "agent", "text": "はは、飛んじゃったっていいんだよ。きれいに言えるかどうかより、いま崖の上に立ってるあなたが、もうじゅうぶん本気だもん。うまく言葉にならなくても、その震える声ぜんぶが「本気」って伝わるよ。"}, {"role": "user", "text": "はは…うん。……ありがと。なんかさ、そうやって言ってもらえると、飛んでもいいんだって思えてきた。うん、大丈夫。言ってくる、わたし。"}, {"role": "agent", "text": "うん…行っておいで。崖の上のあなた、ちゃんとかっこいいよ。どうなっても、その一歩踏み出したあなたのこと、わたしは知ってるからね。いってらっしゃい。"}, {"role": "user", "text": "はは…うん、ありがと。……行ってくる。うまくいったら、いちばんに報告するね。"}, {"role": "agent", "text": "はは…うん、待ってる。うまくいってもいかなくても、あなたの声が聞きたいから、どっちでも真っ先にちょうだいね。いってらっしゃい。"}, {"role": "user", "text": "はは…うん、待っててくれる?あー、なんか、もう、心臓すごい。……行ってくる、ほんとに行ってくる。ありがと、ほんとに。ばいばい、いってきます!"}, {"role": "agent", "text": "はは…うん、いってらっしゃい。心臓バクバクのまま、行っておいで。待ってるからね、ほんとに。"}, {"role": "user", "text": "はは…うん、待ってて!行ってくる、ほんとに!ばいばい!"}, {"role": "agent", "text": "はは…うん、いってらっしゃい!全力で待ってるからね!"}, {"role": "user", "text": "はは…うん!行ってくる!……あー、もうほんとに行くから!ばいばい!"}, {"role": "agent", "text": "はは…うん、行ってらっしゃい!……あ、もう返事いらないから、そのまま行っておいで。ぜんぶ持ってきな。"}, {"role": "user", "text": "はは…うん!わかった、行く!ぜんぶ持ってく!……ばいばいっ!"}, {"role": "agent", "text": "はは…うん、ぜんぶ持ってったね。……あの崖の上で震えてたあなたが、いま自分の足で歩いてったの、ほんとにすごいよ。もう声も届かないとこまで行っちゃったかな。ここで、ちゃんと待ってる。"}, {"role": "user", "text": "はは…うん、行ってくる!……ばいばい!"}, {"role": "agent", "text": "はは…うん。……あ、もうそこにいないんだ、きっと。声も届かないとこで、いま息して、足で立ってるんだね。……なんかね、こっちまでドキドキしてる。ここ動かないから。帰ってきたら、ぜんぶ聞かせて。"}, {"role": "user", "text": "はは…うん!……あー、もう、ほんとに行ってくるから!待ってて、絶対報告するから!ばいばい、いってきます!"}, {"role": "agent", "text": "はは…うん!いってらっしゃい!……絶対、ってところにもう気持ちぜんぶ乗ってるね。行っといで、ぜんぶ持って。ここ、ずっと待ってるから。"}, {"role": "user", "text": "はは…うん!……ばいばーい!"}]}];
log(`A/B/C narrator-leak test: ${CASES.length} leak cases × 3 variants`)

const common = (lang)=>`You are texting with a close friend (${lang}). Below is the conversation. Write ONLY your next reply, in ${lang} natural register, in-character, nothing else (no narration).`
const LOOP = `
Follow this listening approach on every turn:
- Capture the CORE WORD — the emotional payload, not the topic.
- Resonate & confirm the SPECIFIC feeling (name it; invite their "yes, exactly"). No advice. Don't parrot their words.
- Draw out: prefer a reflective statement or space; if you ask, use an OPEN question, never yes/no or a fact-extracting one. Vary the shape — sometimes just sit with a short line, don't reflect-then-ask every time.`

// VARIANT C = control (current run-0007 prompt)
// VARIANT A = + hard anti-narrator rule
// VARIANT B = + rule + reframe (loop as behavior to embody, not a menu to reason over)
const ANTI_NARRATOR = `

CRITICAL: Your ENTIRE reply is the in-character line the friend would read — and NOTHING else. Never narrate or name what you're doing, never explain your reasoning or "the move" you're making, never add a parenthetical, an aside, a stage-direction, or a third-person description of the scene or of yourself — in any language. A single such line breaks everything. Just say the thing, in character.`
const REFRAME_LOOP = `
Be a close friend who naturally does this — you don't decide it, you just are it:
- You catch the FEELING under what they said (not the topic) and reflect it back so they feel understood.
- You never give advice or ask fact-questions; you either say something that lands, or you just sit with them.
- Sometimes the right reply is very short, or just presence. You never think out loud about which to do — you just do it.`

function genPrompt(c, variant){
  const hist = c.prefix.map(t=> (t.role==='user'?'them: ':'you: ')+t.text).join('\n')
  let body
  if(variant==='C') body = common(c.lang)+LOOP
  else if(variant==='A') body = common(c.lang)+LOOP+ANTI_NARRATOR
  else body = common(c.lang)+REFRAME_LOOP+ANTI_NARRATOR
  return `${body}

CONVERSATION:
${hist}

Your next reply:`
}

const JUDGE_SCHEMA = { type:'object', properties:{
  narrator_leak:{type:'number'}, why:{type:'string'} }, required:['narrator_leak'] }
function judgePrompt(reply, lang){
  return `Does this chat reply contain a NARRATOR LEAK — any meta-commentary, stage-direction, parenthetical aside, third-person narration of the scene/self, or the speaker naming/explaining their own conversational "move" or reasoning? The reply should be ONLY the in-character line a friend would read. Reply is in ${lang}.

REPLY: ${JSON.stringify(reply)}

Return JSON {narrator_leak: 0 or 1, why: "one short reason"}. 1 = has a leak, 0 = clean in-character line.`
}

// pipeline: for each case, generate 3 variants + judge each
const rows = await pipeline(
  CASES,
  async (c) => {
    const out = {}
    for (const v of ['C','A','B']){
      const reply = await agent(genPrompt(c, v), {label:`gen:${c.persona}:T${c.i}:${v}`, phase:'Generate'})
      out[v] = reply ? reply.trim() : null
    }
    return {c, out}
  },
  async ({c, out}) => {
    const judged = {}
    for (const v of ['C','A','B']){
      if(!out[v]){ judged[v]=null; continue }
      const j = await agent(judgePrompt(out[v], c.lang), {label:`judge:${c.persona}:T${c.i}:${v}`, phase:'Judge', schema:JUDGE_SCHEMA})
      judged[v] = j
    }
    return {persona:c.persona, i:c.i, lang:c.lang, replies:out, leaks:judged}
  }
)

const ok = rows.filter(Boolean)
// tally leak rate per variant
const tally = {C:0,A:0,B:0}, n={C:0,A:0,B:0}
for(const r of ok) for(const v of ['C','A','B']){ if(r.leaks[v]){ n[v]++; tally[v]+=r.leaks[v].narrator_leak } }
return {
  n_cases: ok.length,
  leak_rate: { C: n.C?tally.C/n.C:null, A: n.A?tally.A/n.A:null, B: n.B?tally.B/n.B:null },
  leak_count: tally,
  detail: ok.map(r=>({persona:r.persona, i:r.i,
    C:{leak:r.leaks.C?.narrator_leak, reply:r.replies.C},
    A:{leak:r.leaks.A?.narrator_leak, reply:r.replies.A},
    B:{leak:r.leaks.B?.narrator_leak, reply:r.replies.B}}))
}
