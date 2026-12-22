# Unwritten Voqalize Brain

Self-hosted Voqalize voice brain (`voqalize-agent-sdk==0.18.0`) wired to the Next.js frontend's `RTVIEvent.UICommand` handlers (`src/lib/voqalize/client-adapter.ts`).

## Run locally over Voqalize Cortex

1. Create a local virtual environment and install the pinned SDK:
   ```powershell
   python -m venv .venv
   .\.venv\Scripts\pip install -r brain\requirements.txt
   ```
2. Set the two credentials returned by `create_agent_credentials`:
   ```powershell
   $env:VOQALIZE_CORTEX_URL="<cortex_url>"
   $env:VOQALIZE_AGENT_SECRET="<agent_secret>"
   .\.venv\Scripts\python brain\unwritten_brain.py
   ```
3. Put the same `sk_` secret in the root `.env.local` so `/api/voice/start` can mint WebRTC sessions:
   ```env
   VOQALIZE_SECRET_KEY=<agent_secret>
   VOQALIZE_AGENT_ID=06b2a8bf-21f1-722d-8000-1fdfb0da6811
   NEXT_PUBLIC_VOQALIZE_ENABLED=true
   ```
4. Test in the Voqalize Playground (`test_url` from `get_agent`), then open `http://localhost:3000/workspace` and click **Start Live Voice**.

## Voice & Languages (Verified via `catalog.get`)
- Character: `rohan`
- Voice ID: `aurivox-1/rohan`
- Supported locales: `en-IN` (`en`), `hi-IN` (`hi`), `bn-IN` (`bn`) — plus 8 additional Indian languages.
