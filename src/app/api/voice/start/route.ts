import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { VOQALIZE_DEFAULTS } from "@/lib/voqalize/config";

const startSchema = z.object({
  locale: z.enum(["en", "hi", "bn"]).default("en"),
  applicationId: z.string().min(1).max(80).default("demo"),
  record: z.boolean().optional(),
});

/**
 * Official Voqalize server-side session proxy:
 * https://docs.voqalize.com/build/connect#from-your-server-with-an-sk_-key
 *
 * Keeps `VOQALIZE_SECRET_KEY` strictly on the server and relays the exact
 * `sessions.connect` response (or structured status) back to the browser.
 */
export async function POST(req: NextRequest) {
  const secretKey = process.env.VOQALIZE_SECRET_KEY;
  const agentId = process.env.VOQALIZE_AGENT_ID;
  const signalUrl = process.env.VOQALIZE_SIGNAL_URL || VOQALIZE_DEFAULTS.signalUrl;

  if (!secretKey || !agentId) {
    return NextResponse.json(
      {
        error: {
          code: "voqalize_not_configured",
          message:
            "Voqalize credentials are not set. Add VOQALIZE_SECRET_KEY and VOQALIZE_AGENT_ID to .env.local to enable live WebRTC voice. Continuing in Demo Adapter mode.",
        },
        info: "Live Voqalize voice is not configured yet — Demo Adapter mode is active.",
      },
      { status: 503 },
    );
  }

  let parsedBody: z.infer<typeof startSchema>;
  try {
    const json = await req.json();
    parsedBody = startSchema.parse(json);
  } catch {
    return NextResponse.json(
      { error: { code: "invalid_request", message: "Invalid session start payload." } },
      { status: 400 },
    );
  }

  const voqalizeLang = VOQALIZE_DEFAULTS.languageMap[parsedBody.locale];

  try {
    const response = await fetch(signalUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        agent_id: agentId,
        display_name: `Unwritten · ${parsedBody.applicationId}`,
        metadata: {
          app: "unwritten",
          locale: voqalizeLang,
          simulated: "true",
        },
        init: {
          application_id: parsedBody.applicationId,
          locale: voqalizeLang,
          character: VOQALIZE_DEFAULTS.character,
        },
        config: {
          // Set language on BOTH legs as required by Voqalize docs
          tts: {
            voice: VOQALIZE_DEFAULTS.voice,
            language: voqalizeLang,
          },
          stt: {
            language: voqalizeLang,
          },
          redial: {
            enabled: true,
          },
          record: parsedBody.record === true ? true : false,
        },
      }),
    });

    const data = await response.json();
    // Relay status and body unchanged per official Voqalize docs
    return NextResponse.json(data, { status: response.status });
  } catch (err) {
    return NextResponse.json(
      {
        error: {
          code: "voqalize_unreachable",
          message: err instanceof Error ? err.message : "Failed to reach Voqalize signal endpoint.",
        },
        info: "Could not reach Voqalize right now. Please try Demo Adapter mode.",
      },
      { status: 502 },
    );
  }
}

export async function GET() {
  return NextResponse.json({
    configured: Boolean(process.env.VOQALIZE_SECRET_KEY && process.env.VOQALIZE_AGENT_ID),
    agentId: process.env.VOQALIZE_AGENT_ID || null,
    character: VOQALIZE_DEFAULTS.character,
    voice: VOQALIZE_DEFAULTS.voice,
  });
}
