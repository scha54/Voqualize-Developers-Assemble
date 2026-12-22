import type { LocaleCode } from "@/lib/i18n/types";

/**
 * Verified Voqalize voice/character configuration from live catalog
 * (`GET https://app.voqalize.com/api/v1/catalog.get`).
 */
export const VOQALIZE_DEFAULTS = {
  signalUrl: "https://signal.voqalize.com/api/v1/sessions.connect",
  character: process.env.NEXT_PUBLIC_VOQALIZE_CHARACTER || "rohan",
  voice: process.env.NEXT_PUBLIC_VOQALIZE_VOICE || "aurivox-1/rohan",
  languageMap: {
    en: "en",
    hi: "hi",
    bn: "bn",
  } satisfies Record<LocaleCode, string>,
};

export function isVoqalizePubliclyEnabled(): boolean {
  return process.env.NEXT_PUBLIC_VOQALIZE_ENABLED === "true";
}
