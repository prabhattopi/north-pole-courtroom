# ⚖️ North Pole Courtroom — Santa's Workshop Gift Finder

![North Pole Courtroom Thumbnail](./public/thumbnail.jpg)

> An **Ace Attorney-style AI Christmas Courtroom** built for the **AI Sprouts Winter Hackathon**. Enter any recipient's interests and strict budget, and watch three opinionated elves battle it out with dramatic courtroom stamps, synced browser TTS voices, a live Chaos-O-Meter, and Judge Santa's candy-cane gavel verdict!

---

## 🗺️ How It Works (Architecture & Courtroom Flow)

```mermaid
flowchart TD
    U["🎁 User Files Gift Case (Name, Budget, Interests, Vibe)"] --> API["⚡ Next.js API Route (/api/courtroom)"]
    API -->|"Primary (<3.5s, Low Reasoning)"| GROQ["🧠 Groq Free Tier (openai/gpt-oss-120b / 20b)"]
    API -->|"Automatic Failover"| GEM["✨ Google Gemini (gemini-3.5-flash-lite)"]
    API -->|"Zero-Crash Fallback"| SIM["❄️ Workshop Sim Engine"]

    GROQ --> ZOD["🛡️ Zod Schema & Budget Clamping ($5 - Max Budget)"]
    GEM --> ZOD
    SIM --> ZOD

    ZOD --> STAGE["🏛️ Live Courtroom Stage"]

    subgraph DEBATE["⚖️ Three-Elf Cross-Examination"]
        direction LR
        E1["🔧 Barnaby (Practical Elf)"] <-->|"HOLD IT! / OVERPRICED!"| E3["⚡ Jinx (Chaotic Elf)"]
        E2["💛 Pip (Sentimental Elf)"] <-->|"OBJECTION! / BORING!"| E3
        E1 <-->|"Utility vs. Heart"| E2
    end

    STAGE --> DEBATE
    DEBATE --> METER["📊 Live Chaos-O-Meter & 🎙️ Synced Voice Mode"]
    METER -->|"Judge Interjection? (Too Expensive / More Chaos / Custom)"| API
    METER -->|"Turn 6: ORDER!"| SANTA["🎅 Judge Santa Candy-Cane Gavel Verdict"]

    SANTA --> OUT["🎉 Confetti + Winning Pick + AI Gift Tag Poem + Shopping Links"]
    OUT --> VAULT["📋 Nice List Vault (localStorage Multi-Recipient List)"]
```

---

## ✨ Key Features

* **🎭 Three Arguing Elves:**
  * **Barnaby (Practical Elf):** Fights for durability, daily utility, and strict budget discipline.
  * **Pip (Sentimental Elf):** Champions heartfelt keepsakes and personal meaning.
  * **Jinx (Chaotic Elf):** Pitches hilarious, unexpected holiday surprises.
* **⚡ Ace Attorney Live Debate:** Turn-by-turn courtroom arguments with animated `OBJECTION!`, `HOLD IT!`, `BORING!`, `CHAOS!`, `OVERPRICED!`, and `ORDER!` stamps.
* **🎙️ Synced Voice Mode & Web Audio SFX:** Zero-cost browser Speech Synthesis (`utterance.onend` synced so turns never cut off mid-sentence) with distinct pitch/rate per character + synthesized gavel and stamp SFX.
* **🎛️ Vibe Control & Live Chaos-O-Meter:** Steer the starting courtroom tone (`Practical` / `Balanced` / `Chaotic`) and watch the live gauge swing as Barnaby and Jinx score points.
* **👩‍⚖️ Judge Interjections & Appeals:** Interrupt anytime with **"Ask Elves Again"**, **"Too Expensive!"**, **"Tell Elves to Chill"**, **"More Chaos!"**, or custom judge orders (e.g., `"Make it DIY!"`).
* **📜 Santa's Verdict & Nice List Vault:** Delivers the winning gift, price check, compromise twist, AI-written rhyming gift tag poem, Amazon/Google Shopping links, and a persistent `localStorage` Nice List for multiple recipients.
* **🛡️ Zero-Failure Multi-LLM Pipeline:** Powered by **Groq (`openai/gpt-oss-120b` / `20b`)** and **Google Gemini (`gemini-3.5-flash-lite`)** with strict **Zod** validation and automatic Workshop Simulation fallback.

---

## 🛠️ Tech Stack (100% Free & Latest)

| Layer | Technology |
| :--- | :--- |
| **Framework** | Next.js 16.5 (App Router, Turbopack), React 19, TypeScript |
| **Styling & FX** | Tailwind CSS v4, CSS Keyframe Animations, Lucide Icons, `canvas-confetti`, HTML5 Snowfall |
| **AI & Validation** | Groq SDK (`openai/gpt-oss-120b` & `20b`), Google GenAI SDK (`gemini-3.5-flash-lite`), Zod |
| **Audio & Storage** | Web Speech API (`speechSynthesis`), Web Audio API, `localStorage` |

---

## 🚀 Run Locally

```bash
npm install
cp .env.example .env   # Add GROQ_API_KEY and/or GEMINI_API_KEY (optional)
npm run dev
```

Open `http://localhost:3000` in your browser.
