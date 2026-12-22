import { runDialogTurn } from "./dialog-engine";
import type { AgentTurnRequest, AgentTurnResponse } from "./types";

/**
 * Server-side modular AI service layer.
 * Uses the deterministic multilingual engine by default so the demo works with
 * zero keys, and optionally enhances replies via Gemini or OpenAI when configured.
 */
export async function generateAgentTurn(req: AgentTurnRequest): Promise<AgentTurnResponse> {
  const baseline = runDialogTurn(req);

  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey) {
    try {
      const model = process.env.GEMINI_MODEL || "gemini-2.0-flash";
      const enhanced = await callGeminiPolish(geminiKey, model, req, baseline);
      if (enhanced) {
        return { ...baseline, reply: enhanced, via: "llm" };
      }
    } catch {
      // Gracefully fall back to deterministic engine
    }
  }

  const openaiKey = process.env.OPENAI_API_KEY;
  if (openaiKey) {
    try {
      const model = process.env.OPENAI_MODEL || "gpt-4o-mini";
      const enhanced = await callOpenAIPolish(openaiKey, model, req, baseline);
      if (enhanced) {
        return { ...baseline, reply: enhanced, via: "llm" };
      }
    } catch {
      // Gracefully fall back to deterministic engine
    }
  }

  return baseline;
}

function buildSystemPrompt(locale: string): string {
  return [
    "You are Rohan, the warm, human-like guide inside Unwritten (an AI-powered bureaucracy translator).",
    `Respond concisely in ${locale === "hi" ? "Hindi (Devanagari)" : locale === "bn" ? "Bengali" : "clear, everyday English"}.`,
    "Explain bureaucratic terms plainly. Never claim to submit applications to real government authorities — this is a simulation.",
    "Preserve the exact next question or action provided in the draft guidance, in 2–4 friendly sentences.",
  ].join(" ");
}

async function callGeminiPolish(
  apiKey: string,
  model: string,
  req: AgentTurnRequest,
  baseline: AgentTurnResponse,
): Promise<string | null> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: buildSystemPrompt(req.locale) }] },
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `User said: "${req.message}"\nExtracted form updates: ${JSON.stringify(baseline.formPatch)}\nDraft guidance: ${baseline.reply}`,
            },
          ],
        },
      ],
      generationConfig: { temperature: 0.4, maxOutputTokens: 240 },
    }),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
}

async function callOpenAIPolish(
  apiKey: string,
  model: string,
  req: AgentTurnRequest,
  baseline: AgentTurnResponse,
): Promise<string | null> {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      temperature: 0.4,
      max_tokens: 240,
      messages: [
        { role: "system", content: buildSystemPrompt(req.locale) },
        {
          role: "user",
          content: `User said: "${req.message}"\nExtracted form updates: ${JSON.stringify(baseline.formPatch)}\nDraft guidance: ${baseline.reply}`,
        },
      ],
    }),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  return data.choices?.[0]?.message?.content?.trim() || null;
}
