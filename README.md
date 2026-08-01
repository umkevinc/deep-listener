# deep-listener

[![CI](https://github.com/umkevinc/deep-listener/actions/workflows/ci.yml/badge.svg)](https://github.com/umkevinc/deep-listener/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-2f6f6a.svg)](LICENSE)
[![Claude Code Skill](https://img.shields.io/badge/Claude%20Code-skill-a86a24.svg)](https://code.claude.com/docs/en/skills)
![Python 3.10+](https://img.shields.io/badge/python-3.10+-3776ab.svg)
![Languages: en · zh-CN · zh-TW · ja](https://img.shields.io/badge/languages-en_US%20·%20zh_CN%20·%20zh_TW%20·%20ja_JP-6b6b6b.svg)

**deep-listener** · 深度倾听者 · 深度傾聽者 · 深い聞き手

**An AI that's a good listener.**

Turn Claude into a companion you can talk *to*, not just ask. `deep-listener` makes
you feel heard: it catches what actually matters to you, reflects it back, and
leaves room for you to keep going — the way a good friend does. It remembers the
things that are stable about you across every conversation, and lets the passing
stuff fade.

> Most assistants rush to solve. deep-listener listens first.

**Why you'll want it**

- 🎧 **Feels heard, not processed** — reflects your meaning instead of firing back facts and advice.
- 💬 **Keeps the conversation flowing** — every reply leaves a natural opening, so talking never stalls.
- 🧠 **Remembers you** — learns your preferences and what you're up to across sessions, and forgets the noise. You stay in control: see it, or say *“forget that.”*
- 🌏 **Speaks your language natively** — English, 简体中文, 繁體中文, and 日本語 (en_US · zh_CN · zh_TW · ja_JP).
- 🪶 **Drop-in and lightweight** — one Claude Code skill, pure-Python, zero dependencies.

---

## Install

In Claude Code, add this repo as a plugin marketplace and install:

```
/plugin marketplace add umkevinc/deep-listener
/plugin install deep-listener@deep-listener
/reload-plugins
```

<details>
<summary>Or install manually</summary>

```sh
git clone https://github.com/umkevinc/deep-listener
cp -r deep-listener/skills/deep-listener       ~/.claude/skills/
cp -r deep-listener/agents/memory-extractor.md ~/.claude/agents/
```
</details>

Needs Python 3.10+ (standard library only — nothing to install).

## Use

```
/deep-listener
```

Then just talk. Invoke it once at the start — every message after is a normal turn.

```text
you   ›  been staring at this bug for three hours and I'm about ready to quit
listener ›  Three hours on one bug is the kind of stuck that gets under your skin —
            it stops being about the code and starts being about you. What's it
            been putting you through?
you   ›  honestly it makes me feel like I'm not cut out for this
```

It reflects what you *meant*, then leaves the door open — instead of dumping five
debugging tips on you. Over sessions it learns the stable things about you:

- Ask **“what do you remember about me?”** to see what it's kept.
- Say **“forget that”** to delete something.

## How it works

Under the hood, every reply follows one small loop — you never see it named, you
just feel the result:

| | | |
|---|---|---|
| **1 · Capture** | **2 · Resonate** | **3 · Invite** |
| Catch the one thing that matters — the charged word, the thread left hanging. | Reflect the *feeling*, not the words. No jumping to advice. | Leave a real opening — a gentle question, or just space — so you keep going. |

```mermaid
flowchart LR
    U([you]) --> C["1 · Capture"]
    C --> R["2 · Resonate"]
    R --> I["3 · Invite"]
    I -- reply --> U

    R -. only if it needs context .-> RM[(recall<br/>memory)]
    RM -.-> R
    I == quietly, after replying ==> W[(remember<br/>what matters)]

    classDef beat fill:#e8f1ef,stroke:#2f6f6a,color:#173a37;
    classDef mem fill:#f6ecdd,stroke:#a86a24,color:#4a2f0e;
    class C,R,I beat;
    class RM,W mem;
```

The conversation itself is fast and always in the foreground (teal). Memory (amber)
stays out of the way — recalled only when a moment needs it, and saved *after* the
reply, so remembering never makes the conversation feel clinical.

### Memory that grows slowly, on purpose

Most of what's said is weather, not climate. *“I'm tired today”* should fade;
*“I prefer short answers”* should stick. So nothing is trusted on first mention —
an observation waits in a holding pen and is only kept for good once it proves
stable. When you change your mind, both versions are kept rather than one
overwriting the other, so it never whiplashes between styles.

```mermaid
flowchart TD
    T[something you said] --> G{worth keeping?}
    G -- no --> D[stays in the chat only]
    G -- yes --> IN[(holding pen)]
    IN --> K{{later review}}
    K -->|proved stable| LT[(kept for good)]
    K -->|you changed your mind| CF[keep both]
    K -->|just passing| DC[let it go]
    CF --> LT

    classDef mem fill:#f6ecdd,stroke:#a86a24,color:#4a2f0e;
    classDef store fill:#e8f1ef,stroke:#2f6f6a,color:#173a37;
    class IN,K mem;
    class LT store;
```

## Speaks your language, natively

Not translation — the warmth lands *in* the language. It replies in whatever you
write, matches the right script (Traditional Chinese for zh_TW, Simplified for
zh_CN — never the wrong one), and uses the register a close friend actually would.

```text
あなた   ›  最近ずっと空回りしてる気がして
listener ›  空回り——ちゃんと動いてるのに前に進んでる感じがしない、
            あの感覚しんどいですよね。どのあたりで一番それを感じます？
```

What it remembers about you is stored in your own language too, so it always reads
back the way you'd say it.

## What's in the box

| | |
|---|---|
| `skills/deep-listener/` | The skill — the loop, the rules, language handling, and the memory tools. |
| `agents/memory-extractor.md` | A small helper that notices what's worth remembering, off to the side. |
| `docs/design.html` | The full design write-up, if you want the thinking behind it. |

## Contributing

Contributions welcome — see [CONTRIBUTING.md](CONTRIBUTING.md). It stays
deliberately small: the bar for new code is *"does this make the conversation feel
more heard, or the memory more trustworthy?"*

## License

MIT — see [LICENSE](LICENSE).
