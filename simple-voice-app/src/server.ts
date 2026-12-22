import express, { type NextFunction, type Request, type Response } from "express";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load local env first, falling back to the repository root's .env.local
dotenv.config({ path: path.resolve(__dirname, "../.env") });
dotenv.config({ path: path.resolve(__dirname, "../../.env.local") });

const app = express();
const PORT = Number(process.env.PORT ?? 4000);
const AGENT_ID = "06b2a8bf-21f1-722d-8000-1fdfb0da6811";

app.use(express.json());
app.use(express.static(path.resolve(__dirname, "../public")));

/**
 * Auth middleware placeholder.
 * Replace this demo guard with your real session/JWT check before deploying.
 */
function requireLogin(req: Request, res: Response, next: NextFunction): void {
  if (!process.env.VOQALIZE_SECRET_KEY) {
    res.status(503).json({
      error: {
        code: "voqalize_not_configured",
        message: "VOQALIZE_SECRET_KEY is not set on the server.",
      },
      info: "Add VOQALIZE_SECRET_KEY to .env (or ../.env.local) and restart the server.",
    });
    return;
  }
  // Demo user attached here; real apps validate cookies/bearer tokens.
  (req as Request & { user?: { id: string } }).user = { id: "demo-user" };
  next();
}

// your server: the only place the sk_ exists
app.post("/api/voice/start", requireLogin, async (req, res) => {
  try {
    const r = await fetch("https://signal.voqalize.com/api/v1/sessions.connect", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.VOQALIZE_SECRET_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ agent_id: AGENT_ID }),
    });
    res.status(r.status).json(await r.json());
  } catch (err) {
    res.status(502).json({
      error: {
        code: "voqalize_unreachable",
        message: err instanceof Error ? err.message : "Failed to reach Voqalize.",
      },
      info: "Could not reach Voqalize signal service.",
    });
  }
});

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    agentId: AGENT_ID,
    configured: Boolean(process.env.VOQALIZE_SECRET_KEY),
  });
});

app.listen(PORT, () => {
  console.log(`Unwritten simple voice app running at http://localhost:${PORT}`);
});
