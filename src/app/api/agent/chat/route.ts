import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { generateAgentTurn } from "@/lib/ai/llm-service";
import type { AgentTurnRequest } from "@/lib/ai/types";

const chatSchema = z.object({
  message: z.string().min(1).max(2000),
  locale: z.enum(["en", "hi", "bn"]).default("en"),
  currentStep: z.number().int().min(0).max(3).default(0),
  formData: z.record(z.any()).default({}),
  documents: z.array(z.any()).default([]),
  activeQuestionField: z.string().nullable().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const json = await req.json();
    const parsed = chatSchema.parse(json);
    const turn = await generateAgentTurn(parsed as AgentTurnRequest);
    return NextResponse.json(turn);
  } catch (err) {
    return NextResponse.json(
      {
        error: "Invalid request",
        detail: err instanceof Error ? err.message : "Could not process message.",
      },
      { status: 400 },
    );
  }
}
