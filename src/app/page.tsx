"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  FileScan,
  FolderClock,
  Globe2,
  Mic,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { AgentAvatar } from "@/components/guide/AgentAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  FUTURE_INDIAN_LANGUAGES,
  getDictionary,
  LOCALE_REGISTRY,
  SUPPORTED_LOCALES,
  type LocaleCode,
} from "@/lib/i18n";

export default function LandingPage() {
  const [locale, setLocale] = useState<LocaleCode>("en");
  const dict = getDictionary(locale);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar locale={locale} onLocaleChange={setLocale} />

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 md:pt-16">
          <div className="grid items-center gap-10 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="space-y-6">
              <Badge tone="accent" className="px-3 py-1 text-xs font-semibold">
                <Sparkles className="h-3.5 w-3.5" />
                {dict.landing.eyebrow}
              </Badge>

              <h1 className="text-4xl font-bold leading-[1.12] tracking-tight text-[#172b2a] sm:text-5xl">
                {dict.landing.headline}
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-[#4e6361] sm:text-lg">
                {dict.landing.subheadline}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button asChild size="lg">
                  <Link href="/workspace">
                    {dict.landing.ctaPrimary}
                    <ArrowRight className="h-4.5 w-4.5" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg">
                  <Link href="/applications">
                    <FolderClock className="h-4.5 w-4.5" />
                    {dict.landing.ctaSecondary}
                  </Link>
                </Button>
              </div>

              <p className="flex items-start gap-2 text-xs leading-relaxed text-[#627674]">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2d6a4f]" />
                <span>{dict.landing.simNote}</span>
              </p>
            </div>

            {/* Live Guide Preview Card */}
            <div className="rounded-3xl border border-[#e4dbcd] bg-[#fffdf9] p-6 shadow-[0_12px_36px_rgba(23,43,42,0.06)]">
              <div className="flex items-center gap-3 border-b border-[#ece4d7] pb-4">
                <AgentAvatar state="speaking" />
                <div>
                  <p className="text-sm font-semibold text-[#172b2a]">{dict.guide.title}</p>
                  <p className="text-xs text-[#c86432]">Voice · English · हिन्दी · বাংলা</p>
                </div>
              </div>

              <div className="mt-4 space-y-3">
                <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-[#172b2a] px-3.5 py-2.5 text-xs text-[#faf7f2]">
                  “{dict.guide.quickPrompts[0]}”
                </div>
                <div className="max-w-[92%] rounded-2xl rounded-bl-sm border border-[#ebe3d6] bg-[#faf7f2] px-3.5 py-2.5 text-xs leading-relaxed text-[#172b2a]">
                  I&apos;ll translate every term, spotlight each field, scan your proof via OCR, and flag mismatches before you finish.
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2">
                  <div className="rounded-xl border border-[#c4e0cf] bg-[#f4fbf7] px-3 py-2 text-[11px]">
                    <p className="text-[#2d6a4f] font-semibold">Auto-filled</p>
                    <p className="text-[#172b2a] font-medium">District: Kolkata</p>
                  </div>
                  <div className="rounded-xl border border-[#f6d99e] bg-[#fffaf0] px-3 py-2 text-[11px]">
                    <p className="text-[#b45309] font-semibold">Mismatch caught</p>
                    <p className="text-[#172b2a] font-medium">PIN 700019 ≠ 711101</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="border-y border-[#e4dbcd] bg-[#fffdf9] py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <h2 className="text-center text-2xl font-bold tracking-tight text-[#172b2a] sm:text-3xl">
              {dict.landing.howTitle}
            </h2>
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {dict.landing.howSteps.map((step, idx) => {
                const Icon = idx === 0 ? Mic : idx === 1 ? Sparkles : FileScan;
                return (
                  <div
                    key={step.title}
                    className="rounded-2xl border border-[#e4dbcd] bg-[#faf7f2] p-6"
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#faece3] text-[#c86432]">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="text-xs font-bold text-[#9c8c76]">0{idx + 1}</span>
                    </div>
                    <h3 className="mt-4 text-base font-semibold text-[#172b2a]">{step.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#546967]">{step.body}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Multilingual */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="grid gap-8 rounded-3xl border border-[#e4dbcd] bg-[#172b2a] p-8 text-[#faf7f2] lg:grid-cols-2 lg:p-10">
            <div className="space-y-4">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#f4a261]">
                <Globe2 className="h-4 w-4" />
                Multilingual Architecture
              </span>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                {dict.landing.languagesTitle}
              </h2>
              <p className="text-sm leading-relaxed text-[#c9d7d5]">
                {dict.landing.languagesBody}
              </p>
            </div>

            <div className="space-y-4">
              <div className="grid gap-2.5 sm:grid-cols-3">
                {SUPPORTED_LOCALES.map((code) => {
                  const meta = LOCALE_REGISTRY[code].meta;
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setLocale(code)}
                      className="rounded-2xl border border-white/15 bg-white/10 p-3.5 text-left transition-colors hover:bg-white/15 cursor-pointer"
                    >
                      <span className="text-xs font-semibold text-[#f4a261]">LIVE</span>
                      <p className="mt-1 text-base font-semibold text-white">{meta.nativeLabel}</p>
                      <p className="text-xs text-[#c9d7d5]">{meta.label}</p>
                    </button>
                  );
                })}
              </div>

              <div>
                <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-[#9db1ae]">
                  {dict.landing.moreSoon}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {FUTURE_INDIAN_LANGUAGES.map((slot) => (
                    <span
                      key={slot.code}
                      className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-xs text-[#dce6e4]"
                    >
                      {slot.nativeLabel}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
          <h2 className="text-center text-2xl font-bold tracking-tight text-[#172b2a] sm:text-3xl">
            {dict.landing.featuresTitle}
          </h2>
          <div className="mt-10 grid gap-5 sm:grid-cols-2">
            {dict.landing.features.map((feat) => (
              <div
                key={feat.title}
                className="flex items-start gap-3.5 rounded-2xl border border-[#e4dbcd] bg-[#fffdf9] p-5"
              >
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#2d6a4f]" />
                <div>
                  <h3 className="text-sm font-semibold text-[#172b2a]">{feat.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-[#546967]">{feat.body}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
