import type { ResidenceFieldKey, ResidenceFormData } from "@/lib/domain/residence-schema";

export type VoiceAgentState =
  | "idle"
  | "connecting"
  | "connected"
  | "listening"
  | "thinking"
  | "speaking"
  | "error";

export type VoqalizeMode = "live" | "mock";

/**
 * Typed RTVI UI commands matching `brain/unwritten_brain.py` and `brain/scene.json`.
 */
export type UnwrittenUICommand =
  | { command: "set_field"; payload: { field: ResidenceFieldKey; value: string } }
  | { command: "fill_fields"; payload: { patch: Partial<ResidenceFormData> } }
  | { command: "spotlight_field"; payload: { field: ResidenceFieldKey; message?: string } }
  | { command: "navigate_step"; payload: { step: number } }
  | { command: "open_review"; payload: Record<string, never> };

export interface VoiceAdapterCallbacks {
  onStateChange: (state: VoiceAgentState) => void;
  onUserTranscript?: (text: string) => void;
  onBotTranscript?: (text: string) => void;
  onUICommand?: (cmd: UnwrittenUICommand) => void;
  onError?: (message: string) => void;
}
