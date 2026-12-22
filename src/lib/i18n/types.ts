export type LocaleCode = "en" | "hi" | "bn";

export interface LanguageMetadata {
  code: LocaleCode;
  /** BCP-47 locale for browser SpeechSynthesis / SpeechRecognition */
  bcp47: string;
  /** Language tag verified against Voqalize live catalog */
  voqalizeLang: string;
  label: string;
  nativeLabel: string;
  script: string;
  direction: "ltr" | "rtl";
  enabled: boolean;
}

export interface FutureLanguageSlot {
  code: string;
  nativeLabel: string;
  englishLabel: string;
  voqalizeSupported: boolean;
}

export interface FieldTranslation {
  label: string;
  placeholder: string;
  plainExplanation: string;
  jargonTerm?: string;
}

export interface StepTranslation {
  id: string;
  title: string;
  shortTitle: string;
  description: string;
}

export interface TranslationDictionary {
  meta: LanguageMetadata;
  brand: {
    name: string;
    tagline: string;
    simBanner: string;
  };
  nav: {
    home: string;
    workspace: string;
    applications: string;
    newApplication: string;
    liveMode: string;
    demoMode: string;
  };
  landing: {
    eyebrow: string;
    headline: string;
    subheadline: string;
    ctaPrimary: string;
    ctaSecondary: string;
    simNote: string;
    howTitle: string;
    howSteps: { title: string; body: string }[];
    languagesTitle: string;
    languagesBody: string;
    moreSoon: string;
    featuresTitle: string;
    features: { title: string; body: string }[];
  };
  guide: {
    title: string;
    subtitle: string;
    statusIdle: string;
    statusListening: string;
    statusThinking: string;
    statusSpeaking: string;
    statusConnecting: string;
    statusLive: string;
    inputPlaceholder: string;
    send: string;
    micStart: string;
    micStop: string;
    micUnsupported: string;
    ttsMute: string;
    ttsUnmute: string;
    connectVoqalize: string;
    disconnectVoqalize: string;
    voqalizeHint: string;
    quickPrompts: string[];
    spotlightLabel: string;
  };
  form: {
    title: string;
    subtitle: string;
    plainLanguageTag: string;
    progressLabel: string;
    next: string;
    back: string;
    edit: string;
    saveDraft: string;
    savedToast: string;
    requiredBadge: string;
    filledByAgent: string;
    filledByOcr: string;
    needsAttention: string;
    steps: StepTranslation[];
    fields: Record<string, FieldTranslation>;
    options: {
      gender: { value: string; label: string }[];
      addressType: { value: string; label: string }[];
      purpose: { value: string; label: string }[];
      documentType: { value: string; label: string }[];
    };
  };
  documents: {
    title: string;
    subtitle: string;
    dropPrompt: string;
    browseButton: string;
    sampleHeading: string;
    sampleSubheading: string;
    extracting: string;
    extractedTitle: string;
    applyExtracted: string;
    applied: string;
    remove: string;
    ocrConfidence: string;
    noDocsYet: string;
  };
  warnings: {
    title: string;
    allClear: string;
    missingCount: string;
    mismatchCount: string;
    askGuide: string;
    jumpToField: string;
  };
  review: {
    title: string;
    subtitle: string;
    declarationTitle: string;
    declarationText: string;
    simAckText: string;
    confirmButton: string;
    fixWarningsFirst: string;
    readyBadge: string;
    notReadyBadge: string;
  };
  confirmation: {
    title: string;
    subtitle: string;
    refLabel: string;
    submittedAtLabel: string;
    statusValue: string;
    disclaimer: string;
    downloadReceipt: string;
    printReceipt: string;
    startAnother: string;
    viewAll: string;
  };
  applications: {
    title: string;
    subtitle: string;
    emptyTitle: string;
    emptyBody: string;
    startFirst: string;
    resume: string;
    viewReceipt: string;
    delete: string;
    statusDraft: string;
    statusInProgress: string;
    statusReview: string;
    statusSimulatedComplete: string;
    storageSupabase: string;
    storageLocal: string;
  };
}
