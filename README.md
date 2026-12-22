# Unwritten – AI-Powered Bureaucracy Translator

> **Users should understand the process, not struggle to understand the application.**

**Unwritten** is a conversational AI web application that helps first-time users navigate complex digital forms in their native language (**English**, **Hindi**, and **Bengali**, with an extensible registry for more Indian languages). It pairs a friendly guide (**Rohan**) with a realistic, **simulated** Residence / Domicile Certificate application portal.

> **Simulation Disclaimer:** Unwritten is a demonstration / hackathon MVP. All forms, sample documents, and confirmation receipts are **simulated**. No information is submitted to any real government authority.

---

## Features Built

- **Conversational AI Guide (`Rohan`):** Animated guide avatar with idle, listening, thinking, and speaking states, voice input/output, text chat, and quick-prompt chips.
- **Official Voqalize Integration + Zero-Key Demo Adapter:**
  - Server proxy `/api/voice/start` calling `POST https://signal.voqalize.com/api/v1/sessions.connect` (`VOQALIZE_SECRET_KEY` never leaves the server).
  - Real browser adapter (`src/lib/voqalize/client-adapter.ts`) using `@pipecat-ai/client-js` + `@voqalize/client-transport@0.5.0` (with required `withRealHeaders` wrapper) and optional `@voqalize/avatar@0.9.0`.
  - Python voice brain (`brain/unwritten_brain.py`) and Stage spec (`brain/scene.json`) built for `voqalize-agent-sdk==0.18.0`.
  - Clearly separated **Demo Adapter** (`src/lib/voqalize/mock-adapter.ts` + deterministic multilingual engine) so the entire demo runs smoothly out of the box with no credentials.
- **Multilingual Registry:** English (`en`), Hindi (`hi`), and Bengali (`bn`) — verified against Voqalize's live `aurivox-1/rohan` catalog voice, with registry slots ready for Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Odia, and Punjabi.
- **Smart Form Assistant & Visual Navigation:** Plain-language jargon tooltips, pulsing spotlight ring (`data-stage-thing` matching Voqalize Stage), live agent field population badges, and step navigation.
- **Document OCR & Verification:** Browser-based Tesseract.js extraction for uploaded PNG/JPG images plus 3 one-click synthetic sample documents (matching ID card, mismatched electricity bill, and rent agreement).
- **Consistency & Missing-Info Engine:** Real-time detection of missing required fields, invalid mobile/PIN/masked UID formats, PIN-to-state conflicts, < 5 year stay eligibility notes, and OCR-vs-form name/PIN/district mismatches.
- **Review, Confirmation & Progress Tracking:** Full summary with Edit jumps, simulation declarations, downloadable JSON / printable receipt, and autosave/resume via `localStorage` or optional Supabase (`supabase/schema.sql`).

---

## Quick Start

```bash
npm install
cp .env.example .env.local   # Optional: leave blank for Demo Mode
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and click **Start Guided Demo**.

### Environment Variables (Optional)

See [`.env.example`](./.env.example):
- **Voqalize Live Voice:** `VOQALIZE_SECRET_KEY`, `VOQALIZE_AGENT_ID` (existing draft ID: `06b2a8bf-21f1-722d-8000-1fdfb0da6811`), `NEXT_PUBLIC_VOQALIZE_ENABLED=true`.
- **Supabase Cloud Persistence:** Apply [`supabase/schema.sql`](./supabase/schema.sql), then set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- **LLM Reply Enhancement:** Optional `GEMINI_API_KEY` or `OPENAI_API_KEY` for `/api/agent/chat`.

---

## 2-Minute Hackathon Demo Script

1. Open **Start Guided Demo** (`/workspace`).
2. Click or type: **`I want to apply for a residence certificate`** (try switching language to **हिन्दी** or **বাংলা** too!).
3. Ask **`What does Tehsil mean?`** — watch Rohan spotlight the field and explain it plainly.
4. Answer naturally (or click **`Use demo profile for Ananya Das`**) to watch fields populate automatically with **"Filled by Rohan"** badges.
5. On **Supporting Documents**, click **Sample Identity & Address Card** and then **Sample Electricity Bill (Old Address)** — watch the live OCR extraction and immediate **mismatch warning banner** (`Ananya Das` ≠ `Ananya Dass`, `700019` ≠ `711101`, `Kolkata` ≠ `Howrah`).
6. Open **Review & Confirm**, check the two simulated declarations, and click **Confirm Simulated Application**.
7. Download the simulated JSON receipt, then visit **Saved Progress** (`/applications`) to verify progress tracking and resume.

---

## Verification

```bash
npm run typecheck
npm run build
```

---

## Deploying to Vercel

This repository is pre-configured for Vercel (`vercel.json`, `.vercelignore`, Node `>=20.x`, patched `next@15.5.31`, serverless-safe API routes).

1. **Import the repo on Vercel** (Framework Preset: **Next.js**, Root Directory: `.`).
2. **Add Environment Variables** in Vercel → Settings → Environment Variables:
   - `VOQALIZE_SECRET_KEY` (your `sk_live_...` key — server-only)
   - `VOQALIZE_AGENT_ID` (`06b2a8bf-21f1-722d-8000-1fdfb0da6811`)
   - `NEXT_PUBLIC_VOQALIZE_ENABLED` (`true`)
   - `NEXT_PUBLIC_VOQALIZE_CHARACTER` (`rohan`)
   - `NEXT_PUBLIC_VOQALIZE_VOICE` (`aurivox-1/rohan`)
   - Optional: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `GEMINI_API_KEY`, or `OPENAI_API_KEY`.
3. **Host the Voice Brain (`brain/unwritten_brain.py`) separately:**
   Vercel Functions are stateless and cannot hold persistent outbound WebSockets to Voqalize Cortex. Deploy [`brain/Dockerfile`](./brain/Dockerfile) as a always-on worker on **Railway**, **Render**, **Fly.io**, or **Google Cloud Run** (`min-instances=1`) with:
   - `VOQALIZE_CORTEX_URL=wss://cortex.prod.voqalize.com/agent`
   - `VOQALIZE_AGENT_SECRET=<same sk_live_... key>`
4. **Update your `sk_` or `pk_` origin settings** only if you call `sessions.connect` from the browser; `/api/voice/start` calls it server-side so no browser origin allowlist is required.
