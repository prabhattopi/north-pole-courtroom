# North Pole Courtroom — Santa's Workshop Gift Finder

An **Ace Attorney-style AI Christmas Courtroom** built for the **AI Sprouts Winter Hackathon**. Enter any recipient's interests and budget, and watch three distinct elves debate live with dramatic courtroom stamps, browser TTS voices, a real-time Chaos-O-Meter, and Santa's candy-cane gavel verdict!

## Features
- **3 Arguing Elves:**
  - **Barnaby (Practical Elf):** Utility, durability, and budget discipline.
  - **Pip (Sentimental Elf):** Heartfelt keepsakes and personal meaning.
  - **Jinx (Chaotic Elf):** Hilarious, unexpected holiday surprises.
- **Ace Attorney Live Debate:** Turn-by-turn courtroom arguments with animated `OBJECTION!`, `BORING!`, `CHAOS!`, `OVERPRICED!`, and `ORDER!` stamps.
- **Judge Interjections & Re-Trials:** Click **"Ask Elves Again"**, **"Too Expensive!"**, **"Tell Elves to Chill"**, **"More Chaos!"**, or send custom courtroom orders mid-case.
- **Free Voice Mode & Web Audio SFX:** Zero-cost browser speech synthesis with unique pitch/speed per elf and synthesized gavel/stamp SFX.
- **Santa's Final Verdict & Nice List Vault:** Includes winning pick, price check, AI rhyming gift-tag poem, shopping links, and persistent `localStorage` Nice List for multiple recipients.
- **Zero-Failure AI Engine:** Supports free-tier **Groq** (`llama-3.3-70b-versatile`) and **Google Gemini** (`gemini-2.5-flash`) with Zod schema validation + automatic Workshop Simulation fallback.

## Tech Stack
- **Framework:** Next.js 16 (App Router), React 19, TypeScript
- **Styling & Motion:** Tailwind CSS v4, Motion (`motion/react`), Lucide Icons, `canvas-confetti`
- **AI & Validation:** `@google/genai`, `groq-sdk`, `zod`
- **Audio & Storage:** Web Audio API, Web Speech API (`speechSynthesis`), `localStorage`

## Run Locally
```bash
npm install
cp .env.example .env.local # Optional: add GROQ_API_KEY or GEMINI_API_KEY
npm run dev
```
Open `http://localhost:3000`.
