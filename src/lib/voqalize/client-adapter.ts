"use client";

import type { LocaleCode } from "@/lib/i18n/types";
import type { UnwrittenUICommand, VoiceAdapterCallbacks } from "./types";

interface VoqalizeConnectParams {
  webrtc_request_params: {
    endpoint: string;
    headers: Record<string, string>;
  };
  session_id: string;
  ice_config?: unknown;
}

/**
 * Required glue from official Voqalize docs:
 * https://docs.voqalize.com/build/connect#the-one-line-you-write-yourself
 * Converts the plain JSON `headers` object into a real `Headers` instance
 * before handing connect params to `client.connect(...)`.
 */
function withRealHeaders(params: VoqalizeConnectParams) {
  return {
    ...params,
    webrtc_request_params: {
      ...params.webrtc_request_params,
      headers: new Headers(params.webrtc_request_params.headers),
    },
  };
}

/**
 * Real Voqalize WebRTC browser adapter using the official packages:
 * - `@pipecat-ai/client-js`
 * - `@voqalize/client-transport` (`0.5.0`)
 *
 * Calls the Next.js server route `/api/voice/start` so `VOQALIZE_SECRET_KEY`
 * never leaves the server.
 */
export class VoqalizeClientAdapter {
  // Typed via PipecatClient dynamic import so SSR stays clean
  private client: {
    connect: (params: unknown) => Promise<void>;
    disconnect: () => Promise<void>;
    disconnectBot: () => void;
    sendText: (text: string) => Promise<void> | void;
    enableMic: (enable: boolean) => void;
  } | null = null;

  private callbacks: VoiceAdapterCallbacks;

  constructor(callbacks: VoiceAdapterCallbacks) {
    this.callbacks = callbacks;
  }

  getClient(): unknown | null {
    return this.client;
  }

  async connect(locale: LocaleCode, applicationId: string): Promise<void> {
    this.callbacks.onStateChange("connecting");

    const res = await fetch("/api/voice/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ locale, applicationId }),
    });

    const body = await res.json();
    if (!res.ok) {
      const msg =
        body?.info ||
        body?.error?.message ||
        body?.message ||
        "Voqalize voice session could not start.";
      this.callbacks.onStateChange("error");
      this.callbacks.onError?.(msg);
      throw new Error(msg);
    }

    const [{ PipecatClient, RTVIEvent }, { createVoqalizeTransport }] =
      await Promise.all([
        import("@pipecat-ai/client-js"),
        import("@voqalize/client-transport"),
      ]);

    const transport = createVoqalizeTransport({ keepAcrossPageLoads: false });
    const client = new PipecatClient({
      transport,
      enableMic: true,
    });

    // Listen to live RTVI lifecycle & UI commands
    client.on(RTVIEvent.BotReady, () => {
      this.callbacks.onStateChange("connected");
    });
    client.on(RTVIEvent.UserStartedSpeaking, () => {
      this.callbacks.onStateChange("listening");
    });
    client.on(RTVIEvent.UserStoppedSpeaking, () => {
      this.callbacks.onStateChange("thinking");
    });
    client.on(RTVIEvent.BotStartedSpeaking, () => {
      this.callbacks.onStateChange("speaking");
    });
    client.on(RTVIEvent.BotStoppedSpeaking, () => {
      this.callbacks.onStateChange("connected");
    });
    client.on(RTVIEvent.UserTranscript, (data: { text?: string; final?: boolean }) => {
      if (data?.final && data?.text) {
        this.callbacks.onUserTranscript?.(data.text);
      }
    });
    client.on(RTVIEvent.BotTranscript, (data: { text?: string }) => {
      if (data?.text) {
        this.callbacks.onBotTranscript?.(data.text);
      }
    });
    client.on(RTVIEvent.UICommand, (data: { command?: string; payload?: unknown }) => {
      if (data?.command) {
        this.callbacks.onUICommand?.(data as UnwrittenUICommand);
      }
    });
    client.on(RTVIEvent.Disconnected, () => {
      this.callbacks.onStateChange("idle");
    });

    this.client = client as unknown as typeof this.client;
    await client.connect(withRealHeaders(body as VoqalizeConnectParams));
  }

  async sendText(text: string): Promise<void> {
    if (!this.client) return;
    await this.client.sendText(text);
  }

  setMicEnabled(enabled: boolean): void {
    this.client?.enableMic(enabled);
  }

  async disconnect(): Promise<void> {
    if (!this.client) return;
    try {
      this.client.disconnectBot();
      await this.client.disconnect();
    } finally {
      this.client = null;
      this.callbacks.onStateChange("idle");
    }
  }
}
