"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, FolderClock, Globe, Sparkles } from "lucide-react";
import { getDictionary, LOCALE_REGISTRY, SUPPORTED_LOCALES, type LocaleCode } from "@/lib/i18n";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface NavbarProps {
  locale: LocaleCode;
  onLocaleChange: (next: LocaleCode) => void;
  voqalizeLive?: boolean;
}

export function Navbar({ locale, onLocaleChange, voqalizeLive = false }: NavbarProps) {
  const pathname = usePathname();
  const dict = getDictionary(locale);

  return (
    <header className="no-print sticky top-0 z-40 border-b border-[#e4dbcd] bg-[#faf7f2]/95 backdrop-blur-md">
      <div className="bg-[#172b2a] px-4 py-1.5 text-center text-[11px] font-medium text-[#f2ece2]">
        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="h-3 w-3 text-[#f4a261]" />
          {dict.brand.simBanner}
        </span>
      </div>
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2.5 group">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#c86432] text-white shadow-sm transition-transform group-hover:scale-105">
              <Compass className="h-4.5 w-4.5" />
            </span>
            <span className="flex flex-col leading-tight">
              <span className="text-base font-bold tracking-tight text-[#172b2a]">
                {dict.brand.name}
              </span>
              <span className="hidden text-[10px] font-medium uppercase tracking-wider text-[#627674] sm:inline">
                Bureaucracy Translator
              </span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            <Link
              href="/"
              className={cn(
                "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                pathname === "/"
                  ? "bg-[#f2ece2] text-[#172b2a]"
                  : "text-[#4e6361] hover:bg-[#f2ece2]/70 hover:text-[#172b2a]",
              )}
            >
              {dict.nav.home}
            </Link>
            <Link
              href="/workspace"
              className={cn(
                "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                pathname === "/workspace"
                  ? "bg-[#f2ece2] text-[#172b2a]"
                  : "text-[#4e6361] hover:bg-[#f2ece2]/70 hover:text-[#172b2a]",
              )}
            >
              {dict.nav.workspace}
            </Link>
            <Link
              href="/applications"
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                pathname === "/applications"
                  ? "bg-[#f2ece2] text-[#172b2a]"
                  : "text-[#4e6361] hover:bg-[#f2ece2]/70 hover:text-[#172b2a]",
              )}
            >
              <FolderClock className="h-3.5 w-3.5" />
              {dict.nav.applications}
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <Badge tone={voqalizeLive ? "success" : "accent"} className="hidden sm:inline-flex">
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-full",
                voqalizeLive ? "bg-[#2d6a4f] animate-pulse" : "bg-[#c86432]",
              )}
            />
            {voqalizeLive ? dict.nav.liveMode : dict.nav.demoMode}
          </Badge>

          <div
            className="flex items-center gap-1 rounded-xl border border-[#e4dbcd] bg-[#fffdf9] p-1"
            role="group"
            aria-label="Language selector"
          >
            <Globe className="ml-1.5 mr-0.5 h-3.5 w-3.5 text-[#627674]" />
            {SUPPORTED_LOCALES.map((code) => {
              const info = LOCALE_REGISTRY[code].meta;
              const active = code === locale;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => onLocaleChange(code)}
                  className={cn(
                    "rounded-lg px-2 py-1 text-xs font-medium transition-all cursor-pointer",
                    active
                      ? "bg-[#172b2a] text-white shadow-xs"
                      : "text-[#4e6361] hover:bg-[#f2ece2] hover:text-[#172b2a]",
                  )}
                  aria-pressed={active}
                >
                  {info.nativeLabel}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </header>
  );
}
