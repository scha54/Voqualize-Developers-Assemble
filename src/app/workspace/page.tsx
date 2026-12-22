"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, Save } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { GuidePanel } from "@/components/guide/GuidePanel";
import { ConfirmationView } from "@/components/simulator/ConfirmationView";
import { DocumentUpload } from "@/components/simulator/DocumentUpload";
import { ResidenceForm } from "@/components/simulator/ResidenceForm";
import { ReviewStep } from "@/components/simulator/ReviewStep";
import { WarningsPanel } from "@/components/simulator/WarningsPanel";
import { Button } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/controls";
import { analyzeApplication } from "@/lib/domain/consistency";
import {
  calculateCompletionPercent,
  EMPTY_FORM_DATA,
  fieldToStep,
  type ApplicationRecord,
  type ChatMessage,
  type FieldSourceMap,
  type FormWarning,
  type ResidenceFieldKey,
  type ResidenceFormData,
  type UploadedDocumentRecord,
} from "@/lib/domain/residence-schema";
import { getDictionary, type LocaleCode } from "@/lib/i18n";
import { getApplicationById, saveApplication } from "@/lib/supabase/storage";
import { VoqalizeClientAdapter } from "@/lib/voqalize/client-adapter";
import {
  speakWithBrowserTTS,
  startBrowserListening,
  stopBrowserTTS,
} from "@/lib/voqalize/mock-adapter";
import type { UnwrittenUICommand, VoiceAgentState } from "@/lib/voqalize/types";
import { cn, generateId, generateReferenceNumber } from "@/lib/utils";

function makeWelcomeMessage(locale: LocaleCode): ChatMessage {
  const content =
    locale === "hi"
      ? "नमस्ते! मैं रोहन हूँ। बताइए आपको कौन सा सरकारी काम करना है — जैसे “मुझे निवास प्रमाणपत्र के लिए आवेदन करना है।” मैं आसान भाषा में हर कदम समझाऊँगा।"
      : locale === "bn"
        ? "নমস্কার! আমি রোহান। সহজ ভাষায় বলুন আপনার কী দরকার — যেমন “আমি আবাসিক শংসাপত্রের জন্য আবেদন করতে চাই।” আমি প্রতিটি ধাপে সাহায্য করব।"
        : "Hello! I'm Rohan, your guide on Unwritten. Tell me what you want to do in your own words — for example, “I want to apply for a residence certificate” — and I'll translate the jargon, spotlight every field, and help you fill it step by step.";
  return {
    id: generateId("msg"),
    role: "assistant",
    content,
    locale,
    timestamp: new Date().toISOString(),
    via: "mock",
  };
}

function createFreshApplication(locale: LocaleCode): ApplicationRecord {
  const now = new Date().toISOString();
  return {
    id: generateId("app"),
    serviceType: "residence_certificate",
    status: "draft",
    locale,
    currentStep: 0,
    formData: { ...EMPTY_FORM_DATA },
    fieldSources: {},
    documents: [],
    messages: [makeWelcomeMessage(locale)],
    createdAt: now,
    updatedAt: now,
  };
}

function WorkspaceInner() {
  const searchParams = useSearchParams();
  const resumeId = searchParams.get("id");

  const [locale, setLocale] = useState<LocaleCode>("en");
  const [app, setApp] = useState<ApplicationRecord>(() => createFreshApplication("en"));
  const [hydrated, setHydrated] = useState(false);

  const [agentState, setAgentState] = useState<VoiceAgentState>("idle");
  const [isListening, setIsListening] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(false);
  const [spotlightField, setSpotlightField] = useState<ResidenceFieldKey | null>(null);
  const [activeQuestionField, setActiveQuestionField] = useState<ResidenceFieldKey | null>(null);
  const [suggestedPrompts, setSuggestedPrompts] = useState<string[] | undefined>(undefined);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  const [voqalizeConfigured, setVoqalizeConfigured] = useState(false);
  const [voqalizeConnected, setVoqalizeConnected] = useState(false);
  const [voqalizeClient, setVoqalizeClient] = useState<unknown | null>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const voqalizeAdapterRef = useRef<VoqalizeClientAdapter | null>(null);
  const stopListenRef = useRef<(() => void) | null>(null);

  const dict = getDictionary(locale);

  // Load saved application if resuming via ?id=...
  useEffect(() => {
    let active = true;
    async function load() {
      if (resumeId) {
        const found = await getApplicationById(resumeId);
        if (found && active) {
          setApp(found);
          setLocale(found.locale);
        }
      }
      setHydrated(true);
    }
    load();

    // Check server-side Voqalize readiness without exposing secrets
    fetch("/api/voice/start")
      .then((r) => r.json())
      .then((d) => {
        if (active) setVoqalizeConfigured(Boolean(d?.configured));
      })
      .catch(() => {});

    return () => {
      active = false;
      stopListenRef.current?.();
      stopBrowserTTS();
      voqalizeAdapterRef.current?.disconnect().catch(() => {});
    };
  }, [resumeId]);

  const warnings = useMemo(
    () => analyzeApplication(app.formData, app.documents),
    [app.formData, app.documents],
  );

  const completion = useMemo(
    () => calculateCompletionPercent(app.formData, app.documents.length),
    [app.formData, app.documents.length],
  );

  // Autosave progress whenever the application changes
  useEffect(() => {
    if (!hydrated) return;
    const timer = setTimeout(() => {
      saveApplication({ ...app, locale }).catch(() => {});
    }, 350);
    return () => clearTimeout(timer);
  }, [app, locale, hydrated]);

  const handleUICommand = useCallback((cmd: UnwrittenUICommand) => {
    if (cmd.command === "navigate_step") {
      const nextStep = Math.max(0, Math.min(3, cmd.payload.step));
      setApp((prev) => ({ ...prev, currentStep: nextStep }));
    } else if (cmd.command === "open_review") {
      setApp((prev) => ({ ...prev, currentStep: 3 }));
    } else if (cmd.command === "spotlight_field") {
      setSpotlightField(cmd.payload.field);
      setApp((prev) => ({ ...prev, currentStep: fieldToStep(cmd.payload.field) }));
    } else if (cmd.command === "set_field") {
      setApp((prev) => ({
        ...prev,
        status: prev.status === "simulated_complete" ? prev.status : "in_progress",
        formData: { ...prev.formData, [cmd.payload.field]: cmd.payload.value },
        fieldSources: { ...prev.fieldSources, [cmd.payload.field]: "agent" },
      }));
    } else if (cmd.command === "fill_fields") {
      const patch = cmd.payload.patch;
      const newSources: FieldSourceMap = {};
      for (const k of Object.keys(patch) as ResidenceFieldKey[]) {
        newSources[k] = "agent";
      }
      setApp((prev) => ({
        ...prev,
        status: prev.status === "simulated_complete" ? prev.status : "in_progress",
        formData: { ...prev.formData, ...patch },
        fieldSources: { ...prev.fieldSources, ...newSources },
      }));
    }
  }, []);

  const speakIfEnabled = useCallback(
    (text: string, targetLocale: LocaleCode) => {
      if (!ttsEnabled || voqalizeConnected) return;
      speakWithBrowserTTS(
        text,
        targetLocale,
        () => setAgentState("speaking"),
        () => setAgentState("idle"),
      );
    },
    [ttsEnabled, voqalizeConnected],
  );

  const handleSendMessage = useCallback(
    async (text: string) => {
      setVoiceError(null);
      const userMsg: ChatMessage = {
        id: generateId("msg"),
        role: "user",
        content: text,
        locale,
        timestamp: new Date().toISOString(),
      };

      setApp((prev) => ({
        ...prev,
        status: prev.status === "draft" ? "in_progress" : prev.status,
        messages: [...prev.messages, userMsg],
      }));

      // If connected to live Voqalize WebRTC, relay text directly into the live session
      if (voqalizeConnected && voqalizeAdapterRef.current) {
        setAgentState("thinking");
        await voqalizeAdapterRef.current.sendText(text);
        return;
      }

      setAgentState("thinking");
      try {
        const res = await fetch("/api/agent/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: text,
            locale,
            currentStep: app.currentStep,
            formData: app.formData,
            documents: app.documents,
            activeQuestionField,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.detail || "Could not reach guide service");

        const targetLocale: LocaleCode = data.detectedLocale ?? locale;
        if (data.detectedLocale && data.detectedLocale !== locale) {
          setLocale(data.detectedLocale);
        }

        const populatedFields = Object.keys(data.formPatch || {}) as ResidenceFieldKey[];
        const newSources: FieldSourceMap = {};
        for (const k of populatedFields) {
          newSources[k] = "agent";
        }

        const botMsg: ChatMessage = {
          id: generateId("msg"),
          role: "assistant",
          content: data.reply,
          locale: targetLocale,
          timestamp: new Date().toISOString(),
          spotlightField: data.spotlightField ?? null,
          populatedFields,
          via: data.via || "mock",
        };

        setApp((prev) => ({
          ...prev,
          locale: targetLocale,
          currentStep:
            typeof data.navigateStep === "number" ? data.navigateStep : prev.currentStep,
          formData:
            populatedFields.length > 0
              ? { ...prev.formData, ...data.formPatch }
              : prev.formData,
          fieldSources:
            populatedFields.length > 0
              ? { ...prev.fieldSources, ...newSources }
              : prev.fieldSources,
          messages: [...prev.messages, botMsg],
        }));

        setSpotlightField(data.spotlightField ?? null);
        setActiveQuestionField(data.nextQuestionField ?? null);
        setSuggestedPrompts(data.suggestedPrompts);
        setAgentState("idle");
        speakIfEnabled(data.reply, targetLocale);
      } catch (err) {
        setAgentState("error");
        setVoiceError(err instanceof Error ? err.message : "Something went wrong.");
      }
    },
    [locale, app.currentStep, app.formData, app.documents, activeQuestionField, voqalizeConnected, speakIfEnabled],
  );

  function handleToggleListen() {
    setVoiceError(null);
    if (isListening) {
      stopListenRef.current?.();
      stopListenRef.current = null;
      setIsListening(false);
      setAgentState("idle");
      return;
    }

    stopBrowserTTS();
    setIsListening(true);
    setAgentState("listening");
    stopListenRef.current = startBrowserListening(
      locale,
      (transcript) => {
        setIsListening(false);
        setAgentState("idle");
        handleSendMessage(transcript);
      },
      () => {
        setIsListening(false);
        setAgentState((s) => (s === "listening" ? "idle" : s));
      },
      (msg) => {
        setIsListening(false);
        setAgentState("idle");
        setVoiceError(msg);
      },
    );
  }

  async function handleToggleVoqalize() {
    setVoiceError(null);
    if (voqalizeConnected && voqalizeAdapterRef.current) {
      await voqalizeAdapterRef.current.disconnect();
      setVoqalizeConnected(false);
      setVoqalizeClient(null);
      return;
    }

    const adapter = new VoqalizeClientAdapter({
      onStateChange: (state) => {
        setAgentState(state);
        if (state === "connected") {
          setVoqalizeConnected(true);
          setVoqalizeClient(adapter.getClient());
        } else if (state === "idle") {
          setVoqalizeConnected(false);
          setVoqalizeClient(null);
        }
      },
      onUserTranscript: (text) => {
        setApp((prev) => ({
          ...prev,
          messages: [
            ...prev.messages,
            {
              id: generateId("msg"),
              role: "user",
              content: text,
              locale,
              timestamp: new Date().toISOString(),
              via: "voqalize",
            },
          ],
        }));
      },
      onBotTranscript: (text) => {
        setApp((prev) => ({
          ...prev,
          messages: [
            ...prev.messages,
            {
              id: generateId("msg"),
              role: "assistant",
              content: text,
              locale,
              timestamp: new Date().toISOString(),
              via: "voqalize",
            },
          ],
        }));
      },
      onUICommand: handleUICommand,
      onError: (msg) => setVoiceError(msg),
    });

    voqalizeAdapterRef.current = adapter;
    try {
      await adapter.connect(locale, app.id);
    } catch (err) {
      setVoiceError(
        err instanceof Error
          ? err.message
          : "Live Voqalize session could not start. Continuing in Demo Adapter mode.",
      );
      setAgentState("idle");
    }
  }

  function handleFieldChange(field: ResidenceFieldKey, value: string) {
    setApp((prev) => ({
      ...prev,
      status: prev.status === "draft" ? "in_progress" : prev.status,
      formData: { ...prev.formData, [field]: value },
      fieldSources: { ...prev.fieldSources, [field]: "user" },
    }));
  }

  function handleAddDocument(doc: UploadedDocumentRecord) {
    const updatedDocs = [...app.documents, doc];
    const newWarnings = analyzeApplication(app.formData, updatedDocs);
    const mismatches = newWarnings.filter((w) => w.kind === "mismatch");

    const notice =
      mismatches.length > 0
        ? locale === "hi"
          ? `मैंने ${doc.fileName} पढ़ लिया है! सावधान: मुझे ${mismatches.length} विसंगति मिली (${mismatches[0].title.hi})। कृपया ऊपर चेतावनी देखें।`
          : locale === "bn"
            ? `আমি ${doc.fileName} পড়ে ফেলেছি! সতর্কতা: ${mismatches.length}টি অমিল পাওয়া গেছে (${mismatches[0].title.bn})।`
            : `I scanned ${doc.fileName}! Heads up — I caught ${mismatches.length} mismatch${mismatches.length === 1 ? "" : "es"}, starting with "${mismatches[0].title.en}". Click "Fill empty fields from OCR" if you want to import missing details, or review the warning banner.`
        : locale === "hi"
          ? `मैंने ${doc.fileName} सफलतापूर्वक पढ़ लिया है (${Math.round(doc.confidence * 100)}% OCR)! यह आपके फ़ॉर्म से मेल खाता है।`
          : locale === "bn"
            ? `আমি ${doc.fileName} সফলভাবে পড়েছি (${Math.round(doc.confidence * 100)}% OCR)! তথ্যগুলো মিলেছে।`
            : `I scanned ${doc.fileName} (${Math.round(doc.confidence * 100)}% OCR confidence). Details match cleanly! Click "Fill empty fields from OCR" to populate any blank fields.`;

    setApp((prev) => ({
      ...prev,
      status: prev.status === "draft" ? "in_progress" : prev.status,
      documents: updatedDocs,
      messages: [
        ...prev.messages,
        {
          id: generateId("msg"),
          role: "assistant",
          content: notice,
          locale,
          timestamp: new Date().toISOString(),
          via: "mock",
        },
      ],
    }));
    speakIfEnabled(notice, locale);
  }

  function handleApplyExtracted(docId: string, extracted: Partial<ResidenceFormData>) {
    setApp((prev) => {
      const nextData = { ...prev.formData };
      const nextSources = { ...prev.fieldSources };
      for (const [k, v] of Object.entries(extracted) as [ResidenceFieldKey, string | undefined][]) {
        if (v && (!nextData[k] || String(nextData[k]).trim() === "")) {
          nextData[k] = v as never;
          nextSources[k] = "ocr";
        }
      }
      return {
        ...prev,
        formData: nextData,
        fieldSources: nextSources,
        documents: prev.documents.map((d) =>
          d.id === docId ? { ...d, appliedToForm: true } : d,
        ),
      };
    });
  }

  function handleRemoveDocument(docId: string) {
    setApp((prev) => ({
      ...prev,
      documents: prev.documents.filter((d) => d.id !== docId),
    }));
  }

  function handleJumpToWarning(w: FormWarning) {
    setApp((prev) => ({ ...prev, currentStep: w.step }));
    setSpotlightField(w.field ?? null);
  }

  function handleConfirmSimulated() {
    const completed: ApplicationRecord = {
      ...app,
      locale,
      status: "simulated_complete",
      referenceNumber: generateReferenceNumber(),
      completedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setApp(completed);
    saveApplication(completed).catch(() => {});
  }

  async function handleManualSave() {
    const backend = await saveApplication({ ...app, locale });
    setSavedBanner(
      backend === "supabase" ? dict.applications.storageSupabase : dict.applications.storageLocal,
    );
    setTimeout(() => setSavedBanner(null), 2600);
  }

  function handleStartNew() {
    const fresh = createFreshApplication(locale);
    setApp(fresh);
    setSpotlightField(null);
    setActiveQuestionField(null);
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        locale={locale}
        onLocaleChange={(next) => {
          setLocale(next);
          setApp((prev) => ({ ...prev, locale: next }));
        }}
        voqalizeLive={voqalizeConnected}
      />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 sm:px-6">
        <div className="grid gap-5 lg:grid-cols-[400px_1fr] xl:grid-cols-[430px_1fr]">
          {/* Left: Conversational AI Guide */}
          <div className="no-print lg:sticky lg:top-[108px] lg:h-[calc(100vh-130px)]">
            <GuidePanel
              locale={locale}
              messages={app.messages}
              agentState={agentState}
              isListening={isListening}
              ttsEnabled={ttsEnabled}
              voqalizeConfigured={voqalizeConfigured}
              voqalizeConnected={voqalizeConnected}
              voqalizeClient={voqalizeClient}
              voiceError={voiceError}
              suggestedPrompts={suggestedPrompts}
              onSendMessage={handleSendMessage}
              onToggleListen={handleToggleListen}
              onToggleTts={() => {
                if (ttsEnabled) stopBrowserTTS();
                setTtsEnabled((v) => !v);
              }}
              onToggleVoqalize={handleToggleVoqalize}
              onJumpToField={(field) => {
                setApp((prev) => ({ ...prev, currentStep: fieldToStep(field) }));
                setSpotlightField(field);
              }}
            />
          </div>

          {/* Right: Simulated Residence Certificate Workflow */}
          <section className="space-y-4">
            {app.status === "simulated_complete" ? (
              <ConfirmationView
                locale={locale}
                application={app}
                onStartNew={handleStartNew}
              />
            ) : (
              <>
                {/* Form Header & Stepper */}
                <div className="rounded-3xl border border-[#e4dbcd] bg-[#fffdf9] p-5 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#c86432]">
                        {dict.form.subtitle}
                      </p>
                      <h1 className="mt-0.5 text-xl font-bold tracking-tight text-[#172b2a] sm:text-2xl">
                        {dict.form.title}
                      </h1>
                    </div>
                    <div className="flex items-center gap-2">
                      {savedBanner && (
                        <span className="text-xs font-medium text-[#2d6a4f]">{savedBanner}</span>
                      )}
                      <Button type="button" variant="outline" size="sm" onClick={handleManualSave}>
                        <Save className="h-3.5 w-3.5" />
                        {dict.form.saveDraft}
                      </Button>
                    </div>
                  </div>

                  <div className="mt-4 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-medium text-[#4e6361]">
                      <span>{dict.form.progressLabel}</span>
                      <span className="text-[#172b2a] font-semibold">{completion}%</span>
                    </div>
                    <ProgressBar value={completion} />
                  </div>

                  {/* Stepper tabs */}
                  <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {dict.form.steps.map((stepObj, idx) => {
                      const active = app.currentStep === idx;
                      const done = app.currentStep > idx;
                      return (
                        <button
                          key={stepObj.id}
                          type="button"
                          onClick={() => setApp((prev) => ({ ...prev, currentStep: idx }))}
                          className={cn(
                            "flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-all cursor-pointer",
                            active
                              ? "border-[#c86432] bg-[#faece3] text-[#8d3c16] font-semibold"
                              : done
                                ? "border-[#c4e0cf] bg-[#f4fbf7] text-[#22543d] font-medium"
                                : "border-[#ece4d7] bg-[#faf7f2] text-[#546967] hover:bg-[#f2ece2]",
                          )}
                        >
                          <span
                            className={cn(
                              "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
                              active
                                ? "bg-[#c86432] text-white"
                                : done
                                  ? "bg-[#2d6a4f] text-white"
                                  : "bg-[#e4dbcd] text-[#4e6361]",
                            )}
                          >
                            {done ? <CheckCircle2 className="h-3.5 w-3.5" /> : idx + 1}
                          </span>
                          <span className="truncate">{stepObj.shortTitle}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Live Consistency & Warning Banner */}
                <WarningsPanel
                  locale={locale}
                  warnings={warnings}
                  onJumpToWarning={handleJumpToWarning}
                  onAskGuide={(field) => {
                    if (field) {
                      const label = dict.form.fields[field]?.label ?? field;
                      handleSendMessage(`Explain ${label}`);
                    }
                  }}
                />

                {/* Step Content */}
                <div className="rounded-3xl border border-[#e4dbcd] bg-[#fffdf9] p-5 shadow-sm sm:p-6">
                  <div className="mb-5">
                    <h2 className="text-lg font-semibold text-[#172b2a]">
                      {dict.form.steps[app.currentStep].title}
                    </h2>
                    <p className="text-sm text-[#546967]">
                      {dict.form.steps[app.currentStep].description}
                    </p>
                  </div>

                  {app.currentStep <= 1 && (
                    <ResidenceForm
                      locale={locale}
                      step={app.currentStep}
                      formData={app.formData}
                      fieldSources={app.fieldSources}
                      spotlightField={spotlightField}
                      warnings={warnings}
                      onChange={handleFieldChange}
                      onExplainField={(field) => {
                        const label = dict.form.fields[field].label;
                        handleSendMessage(`What does ${label} mean?`);
                      }}
                    />
                  )}

                  {app.currentStep === 2 && (
                    <DocumentUpload
                      locale={locale}
                      documents={app.documents}
                      onAddDocument={handleAddDocument}
                      onApplyExtracted={handleApplyExtracted}
                      onRemoveDocument={handleRemoveDocument}
                    />
                  )}

                  {app.currentStep === 3 && (
                    <ReviewStep
                      locale={locale}
                      formData={app.formData}
                      documents={app.documents}
                      warnings={warnings}
                      onEditStep={(step) => setApp((prev) => ({ ...prev, currentStep: step }))}
                      onConfirm={handleConfirmSimulated}
                    />
                  )}

                  {app.currentStep < 3 && (
                    <div className="mt-6 flex items-center justify-between border-t border-[#ece4d7] pt-4">
                      <Button
                        type="button"
                        variant="outline"
                        disabled={app.currentStep === 0}
                        onClick={() =>
                          setApp((prev) => ({
                            ...prev,
                            currentStep: Math.max(0, prev.currentStep - 1),
                          }))
                        }
                      >
                        <ArrowLeft className="h-4 w-4" />
                        {dict.form.back}
                      </Button>

                      <Button
                        type="button"
                        onClick={() =>
                          setApp((prev) => ({
                            ...prev,
                            currentStep: Math.min(3, prev.currentStep + 1),
                          }))
                        }
                      >
                        {dict.form.next}
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>
              </>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

export default function WorkspacePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#faf7f2] text-sm text-[#4e6361]">
          Loading Unwritten workspace…
        </div>
      }
    >
      <WorkspaceInner />
    </Suspense>
  );
}
