"use client";

import type { LocaleCode } from "@/lib/i18n/types";
import { getDictionary } from "@/lib/i18n";

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

/**
 * Clearly separated browser-only Mock Voice Adapter used when live Voqalize
 * credentials aren't configured. Provides Web Speech API TTS & STT with clean
 * graceful degradation for browsers without SpeechRecognition.
 */
export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function startBrowserListening(
  locale: LocaleCode,
  onTranscript: (text: string) => void,
  onEnd: () => void,
  onError: (msg: string) => void,
): (() => void) | null {
  if (!isSpeechRecognitionSupported()) {
    onError(getDictionary(locale).guide.micUnsupported);
    return null;
  }

  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!Ctor) return null;

  const recognition = new Ctor();
  recognition.lang = getDictionary(locale).meta.bcp47;
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.onresult = (event) => {
    const transcript = event.results?.[0]?.[0]?.transcript;
    if (transcript) onTranscript(transcript);
  };
  recognition.onerror = (ev) => {
    if (ev.error && ev.error !== "no-speech" && ev.error !== "aborted") {
      onError(`Voice capture error: ${ev.error}`);
    }
  };
  recognition.onend = () => onEnd();

  recognition.start();
  return () => {
    try {
      recognition.stop();
    } catch {
      // Ignore already-stopped recognition
    }
  };
}

export function speakWithBrowserTTS(
  text: string,
  locale: LocaleCode,
  onStart: () => void,
  onEnd: () => void,
): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    onEnd();
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const cleaned = text.replace(/[\n•]+/g, ". ").slice(0, 420);
    const utterance = new SpeechSynthesisUtterance(cleaned);
    utterance.lang = getDictionary(locale).meta.bcp47;
    utterance.rate = 0.98;
    utterance.onstart = onStart;
    utterance.onend = onEnd;
    utterance.onerror = onEnd;
    window.speechSynthesis.speak(utterance);
  } catch {
    onEnd();
  }
}

export function stopBrowserTTS(): void {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }
}
