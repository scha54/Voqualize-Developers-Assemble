"use client";

import { useEffect, useRef } from "react";
import type { VoiceAgentState } from "@/lib/voqalize/types";
import { VOQALIZE_DEFAULTS } from "@/lib/voqalize/config";
import { cn } from "@/lib/utils";

interface AgentAvatarProps {
  state: VoiceAgentState;
  /** Optional live Voqalize PipecatClient to render the WebAssembly lip-synced avatar */
  voqalizeClient?: unknown | null;
  className?: string;
}

/**
 * Renders the friendly illustrated Rohan guide avatar in Demo Mode,
 * and seamlessly mounts the official `@voqalize/avatar` runtime when a live
 * Voqalize WebRTC session client is connected.
 */
export function AgentAvatar({ state, voqalizeClient, className }: AgentAvatarProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!voqalizeClient || !mountRef.current) return;
    let disposed = false;
    let destroyFn: (() => void) | null = null;

    import("@voqalize/avatar")
      .then(({ createAvatar }) => {
        if (disposed || !mountRef.current) return;
        const avatar = createAvatar({
          mount: mountRef.current,
          client: voqalizeClient as never,
          character: VOQALIZE_DEFAULTS.character,
        });
        destroyFn = () => avatar.destroy();
      })
      .catch(() => {
        // Fallback gracefully to the illustrated guide avatar if WebGL2/CDN is unavailable
      });

    return () => {
      disposed = true;
      destroyFn?.();
    };
  }, [voqalizeClient]);

  const isSpeaking = state === "speaking";
  const isListening = state === "listening";
  const isThinking = state === "thinking" || state === "connecting";

  const ringClass = isSpeaking
    ? "ring-4 ring-[#c86432]/35 border-[#c86432]"
    : isListening
      ? "ring-4 ring-[#2d6a4f]/30 border-[#2d6a4f]"
      : isThinking
        ? "ring-4 ring-[#d97706]/30 border-[#d97706]"
        : "border-[#e4dbcd]";

  if (voqalizeClient) {
    return (
      <div
        ref={mountRef}
        className={cn(
          "relative h-16 w-16 shrink-0 overflow-hidden rounded-full border-2 bg-[#f2ece2] transition-all",
          ringClass,
          className,
        )}
      />
    );
  }

  return (
    <div
      className={cn(
        "relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 bg-gradient-to-b from-[#faece3] to-[#edd8c6] transition-all duration-300",
        ringClass,
        className,
      )}
      aria-label={`Guide avatar (${state})`}
    >
      <svg
        viewBox="0 0 80 80"
        className={cn("h-full w-full", state === "idle" || state === "connected" ? "avatar-breathe" : "")}
        role="img"
        aria-hidden="true"
      >
        {/* Warm background circle */}
        <circle cx="40" cy="40" r="40" fill="url(#avatarBg)" />
        <defs>
          <linearGradient id="avatarBg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FCEFE6" />
            <stop offset="100%" stopColor="#EBD6C3" />
          </linearGradient>
        </defs>

        {/* Shoulders / kurta collar */}
        <path
          d="M14 78 C16 58, 28 53, 40 53 C52 53, 64 58, 66 78 Z"
          fill="#1F4D47"
        />
        <path d="M35 53 L40 63 L45 53" fill="#FAF7F2" />

        {/* Neck */}
        <rect x="34" y="45" width="12" height="11" rx="5" fill="#D9A07B" />

        {/* Ears */}
        <circle cx="24.5" cy="34" r="3.5" fill="#D9A07B" />
        <circle cx="55.5" cy="34" r="3.5" fill="#D9A07B" />

        {/* Head */}
        <ellipse cx="40" cy="33" rx="15" ry="17" fill="#E3AC86" />

        {/* Hair */}
        <path
          d="M24 31 C24 18, 32 12, 42 13 C52 14, 56 20, 56 31 C54 24, 49 21, 41 21 C33 21, 27 24, 24 31 Z"
          fill="#22252A"
        />

        {/* Eyebrows */}
        <path d="M31 28 Q34 26.5 37 28" stroke="#22252A" strokeWidth="1.7" fill="none" strokeLinecap="round" />
        <path d="M43 28 Q46 26.5 49 28" stroke="#22252A" strokeWidth="1.7" fill="none" strokeLinecap="round" />

        {/* Eyes */}
        <circle cx="34" cy="32.5" r={isListening ? 2.1 : 1.8} fill="#1E2424" />
        <circle cx="46" cy="32.5" r={isListening ? 2.1 : 1.8} fill="#1E2424" />
        <circle cx="34.6" cy="31.9" r="0.6" fill="#FFFFFF" />
        <circle cx="46.6" cy="31.9" r="0.6" fill="#FFFFFF" />

        {/* Warm smile / speaking mouth */}
        {isSpeaking ? (
          <ellipse cx="40" cy="41.5" rx="4.2" ry="3" fill="#7C2D12">
            <animate attributeName="ry" values="1.4;3.4;2;3.1;1.4" dur="0.48s" repeatCount="indefinite" />
          </ellipse>
        ) : (
          <path
            d="M34.5 40.5 Q40 44.5 45.5 40.5"
            stroke="#7C3F2C"
            strokeWidth="1.9"
            fill="none"
            strokeLinecap="round"
          />
        )}

        {/* Friendly cheek tint */}
        <circle cx="29.5" cy="37.5" r="2.5" fill="#C86432" fillOpacity="0.16" />
        <circle cx="50.5" cy="37.5" r="2.5" fill="#C86432" fillOpacity="0.16" />
      </svg>

      {(isSpeaking || isListening) && (
        <div className="absolute bottom-1 flex items-center gap-0.5 rounded-full bg-white/90 px-1.5 py-0.5 shadow-sm">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className={cn(
                "sound-bar h-2.5 w-0.5 rounded-full",
                isSpeaking ? "bg-[#c86432]" : "bg-[#2d6a4f]",
              )}
              style={{ animationDelay: `${i * 150}ms` }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
