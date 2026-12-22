"use client";

import { useEffect, useRef, useState } from "react";
import {
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { ChatMessage, ResidenceFieldKey } from "@/lib/domain/residence-schema";
import { getDictionary, type LocaleCode } from "@/lib/i18n";
import type { VoiceAgentState } from "@/lib/voqalize/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AgentAvatar } from "./AgentAvatar";
import { cn } from "@/lib/utils";

interface GuidePanelProps {
  locale: LocaleCode;
  messages: ChatMessage[];
  agentState: VoiceAgentState;
  isListening: boolean;
  ttsEnabled: boolean;
  voqalizeConfigured: boolean;
  voqalizeConnected: boolean;
  voqalizeClient?: unknown | null;
  voiceError?: string | null;
  suggestedPrompts?: string[];
  onSendMessage: (text: string) => void;
  onToggleListen: () => void;
  onToggleTts: () => void;
  onToggleVoqalize: () => void;
  onJumpToField?: (field: ResidenceFieldKey) => void;
}

export function GuidePanel({
  locale,
  messages,
  agentState,
  isListening,
  ttsEnabled,
  voqalizeConfigured,
  voqalizeConnected,
  voqalizeClient,
  voiceError,
  suggestedPrompts,
  onSendMessage,
  onToggleListen,
  onToggleTts,
  onToggleVoqalize,
  onJumpToField,
}: GuidePanelProps) {
  const dict = getDictionary(locale);
  const [input, setInput] = useState("");
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, agentState]);

  const statusText =
    agentState === "listening"
      ? dict.guide.statusListening
      : agentState === "thinking"
        ? dict.guide.statusThinking
        : agentState === "speaking"
          ? dict.guide.statusSpeaking
          : agentState === "connecting"
            ? dict.guide.statusConnecting
            : voqalizeConnected
              ? dict.guide.statusLive
              : dict.guide.statusIdle;

  const prompts =
    suggestedPrompts && suggestedPrompts.length > 0
      ? suggestedPrompts
      : dict.guide.quickPrompts;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    setInput("");
    onSendMessage(trimmed);
  }

  return (
    <aside className="flex h-full min-h-[540px] flex-col overflow-hidden rounded-3xl border border-[#e4dbcd] bg-[#fffdf9] shadow-sm">
      {/* Guide Header */}
      <div className="border-b border-[#ece4d7] bg-gradient-to-br from-[#fdf5ed] to-[#fffdf9] p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <AgentAvatar state={agentState} voqalizeClient={voqalizeClient} />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-[#172b2a]">
                  {dict.guide.title}
                </h2>
                <Badge tone={voqalizeConnected ? "success" : "neutral"} className="text-[10px]">
                  {voqalizeConnected ? "WebRTC" : "Guide"}
                </Badge>
              </div>
              <p className="text-xs text-[#546967]">{dict.guide.subtitle}</p>
              <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-[#c86432]">
                <span
                  className={cn(
                    "h-2 w-2 rounded-full",
                    agentState === "speaking"
                      ? "bg-[#c86432] animate-ping"
                      : agentState === "listening"
                        ? "bg-[#2d6a4f] animate-pulse"
                        : agentState === "thinking" || agentState === "connecting"
                          ? "bg-[#d97706] animate-pulse"
                          : "bg-[#2d6a4f]",
                  )}
                />
                {statusText}
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onToggleTts}
            title={ttsEnabled ? dict.guide.ttsMute : dict.guide.ttsUnmute}
            aria-label={ttsEnabled ? dict.guide.ttsMute : dict.guide.ttsUnmute}
            className="h-9 w-9 rounded-full"
          >
            {ttsEnabled ? (
              <Volume2 className="h-4 w-4 text-[#172b2a]" />
            ) : (
              <VolumeX className="h-4 w-4 text-[#869795]" />
            )}
          </Button>
        </div>

        {/* Live Voqalize call bar */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e9dfd0] bg-white/80 px-3 py-2">
          <p className="text-[11px] leading-snug text-[#546967]">
            {voqalizeConfigured
              ? "Voqalize credentials detected · Ready for live WebRTC voice."
              : dict.guide.voqalizeHint}
          </p>
          <Button
            type="button"
            size="sm"
            variant={voqalizeConnected ? "destructive" : voqalizeConfigured ? "success" : "outline"}
            onClick={onToggleVoqalize}
            disabled={agentState === "connecting"}
            className="shrink-0"
          >
            {voqalizeConnected ? (
              <>
                <PhoneOff className="h-3.5 w-3.5" />
                {dict.guide.disconnectVoqalize}
              </>
            ) : (
              <>
                <PhoneCall className="h-3.5 w-3.5" />
                {dict.guide.connectVoqalize}
              </>
            )}
          </Button>
        </div>

        {voiceError && (
          <div className="mt-2 rounded-xl border border-[#f6d99e] bg-[#fef4e2] px-3 py-2 text-xs text-[#92400e]">
            {voiceError}
          </div>
        )}
      </div>

      {/* Chat Stream */}
      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {messages.map((msg) => {
          const isUser = msg.role === "user";
          return (
            <div
              key={msg.id}
              className={cn("flex flex-col", isUser ? "items-end" : "items-start")}
            >
              <div
                className={cn(
                  "max-w-[90%] whitespace-pre-line rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
                  isUser
                    ? "rounded-br-sm bg-[#172b2a] text-[#faf7f2]"
                    : "rounded-bl-sm border border-[#ebe3d6] bg-[#faf7f2] text-[#172b2a]",
                )}
              >
                {msg.content}
              </div>

              {!isUser &&
                ((msg.populatedFields && msg.populatedFields.length > 0) ||
                  msg.spotlightField) && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {msg.populatedFields?.map((field) => (
                      <button
                        key={field}
                        type="button"
                        onClick={() => onJumpToField?.(field)}
                        className="inline-flex items-center gap-1 rounded-full bg-[#e7f3ec] px-2 py-0.5 text-[10px] font-medium text-[#22543d] hover:bg-[#d6ebde] cursor-pointer"
                      >
                        <Sparkles className="h-2.5 w-2.5" />
                        {dict.form.filledByAgent}: {dict.form.fields[field]?.label ?? field}
                      </button>
                    ))}
                  </div>
                )}
            </div>
          );
        })}

        {agentState === "thinking" && (
          <div className="flex items-start">
            <div className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-[#ebe3d6] bg-[#faf7f2] px-4 py-3">
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#c86432]" />
              <span
                className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#c86432]"
                style={{ animationDelay: "120ms" }}
              />
              <span
                className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#c86432]"
                style={{ animationDelay: "240ms" }}
              />
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Quick Prompts */}
      <div className="border-t border-[#f0e9dd] bg-[#fcfaf6] px-4 py-2.5">
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {prompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => onSendMessage(prompt)}
              className="shrink-0 rounded-full border border-[#e4dbcd] bg-white px-3 py-1 text-xs font-medium text-[#3b504e] transition-colors hover:border-[#c86432] hover:bg-[#faece3] hover:text-[#9c461c] cursor-pointer"
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>

      {/* Input Bar */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-[#e4dbcd] bg-white p-3"
      >
        <Button
          type="button"
          variant={isListening ? "destructive" : "secondary"}
          size="icon"
          onClick={onToggleListen}
          aria-label={isListening ? dict.guide.micStop : dict.guide.micStart}
          title={isListening ? dict.guide.micStop : dict.guide.micStart}
          className={cn("shrink-0 rounded-xl", isListening && "animate-pulse")}
        >
          {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        </Button>

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={dict.guide.inputPlaceholder}
          className="h-10 flex-1 rounded-xl border border-[#e4dbcd] bg-[#faf7f2] px-3.5 text-sm text-[#172b2a] placeholder:text-[#7f9290] focus:border-[#c86432] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#c86432]/25"
        />

        <Button type="submit" size="icon" disabled={!input.trim()} aria-label={dict.guide.send}>
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </aside>
  );
}
