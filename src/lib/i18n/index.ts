import { bn } from "./bn";
import { en } from "./en";
import { hi } from "./hi";
import type { FutureLanguageSlot, LocaleCode, TranslationDictionary } from "./types";

/**
 * Extensible locale registry.
 * Add a new Indian language by creating `src/lib/i18n/<code>.ts` implementing
 * `TranslationDictionary` and registering it here.
 */
export const LOCALE_REGISTRY: Record<LocaleCode, TranslationDictionary> = {
  en,
  hi,
  bn,
};

export const SUPPORTED_LOCALES: LocaleCode[] = ["en", "hi", "bn"];

/**
 * Languages already supported by Voqalize's `aurivox-1/rohan` character voice
 * (verified against live `https://app.voqalize.com/api/v1/catalog.get`),
 * ready to be plugged into `LOCALE_REGISTRY`.
 */
export const FUTURE_INDIAN_LANGUAGES: FutureLanguageSlot[] = [
  { code: "ta", nativeLabel: "தமிழ்", englishLabel: "Tamil", voqalizeSupported: true },
  { code: "te", nativeLabel: "తెలుగు", englishLabel: "Telugu", voqalizeSupported: true },
  { code: "mr", nativeLabel: "मराठी", englishLabel: "Marathi", voqalizeSupported: true },
  { code: "gu", nativeLabel: "ગુજરાતી", englishLabel: "Gujarati", voqalizeSupported: true },
  { code: "kn", nativeLabel: "ಕನ್ನಡ", englishLabel: "Kannada", voqalizeSupported: true },
  { code: "ml", nativeLabel: "മലയാളം", englishLabel: "Malayalam", voqalizeSupported: true },
  { code: "or", nativeLabel: "ଓଡ଼ିଆ", englishLabel: "Odia", voqalizeSupported: true },
  { code: "pa", nativeLabel: "ਪੰਜਾਬੀ", englishLabel: "Punjabi", voqalizeSupported: true },
];

export function getDictionary(locale: LocaleCode): TranslationDictionary {
  return LOCALE_REGISTRY[locale] ?? LOCALE_REGISTRY.en;
}

export type { LocaleCode, TranslationDictionary };
