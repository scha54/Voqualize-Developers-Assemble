# Unwritten · Simple Express + TypeScript Voice App

A minimal standalone Express + TypeScript web application connected to your **Voqalize** agent (`06b2a8bf-21f1-722d-8000-1fdfb0da6811`).

## Run it

1. Make sure `UnwrittenBrain` is running (in the repository root):
   ```powershell
   .\brain\start-brain.ps1
   ```
2. Install dependencies and start the server:
   ```powershell
   cd simple-voice-app
   npm install
   npm run dev
   ```
3. Open [http://localhost:4000](http://localhost:4000) and click **Start Voice Call**.

> The server automatically reads `VOQALIZE_SECRET_KEY` from `simple-voice-app/.env` or falls back to the repository root's gitignored `.env.local`, so the `sk_` key never leaves the server.
