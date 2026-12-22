"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Database, FolderOpen, Plus, Trash2 } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/controls";
import {
  calculateCompletionPercent,
  type ApplicationRecord,
} from "@/lib/domain/residence-schema";
import { getDictionary, type LocaleCode } from "@/lib/i18n";
import { deleteApplication, listApplications } from "@/lib/supabase/storage";
import { formatRelativeDate } from "@/lib/utils";

export default function ApplicationsPage() {
  const [locale, setLocale] = useState<LocaleCode>("en");
  const [records, setRecords] = useState<ApplicationRecord[]>([]);
  const [backend, setBackend] = useState<"supabase" | "local">("local");
  const [loading, setLoading] = useState(true);

  const dict = getDictionary(locale);

  useEffect(() => {
    listApplications()
      .then((res) => {
        setRecords(res.records);
        setBackend(res.backend);
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleDelete(id: string) {
    await deleteApplication(id);
    setRecords((prev) => prev.filter((r) => r.id !== id));
  }

  function statusBadge(status: ApplicationRecord["status"]) {
    if (status === "simulated_complete") {
      return <Badge tone="success">{dict.applications.statusSimulatedComplete}</Badge>;
    }
    if (status === "review") {
      return <Badge tone="accent">{dict.applications.statusReview}</Badge>;
    }
    if (status === "in_progress") {
      return <Badge tone="warning">{dict.applications.statusInProgress}</Badge>;
    }
    return <Badge tone="neutral">{dict.applications.statusDraft}</Badge>;
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar locale={locale} onLocaleChange={setLocale} />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Badge tone="neutral" className="mb-2">
              <Database className="h-3 w-3" />
              {backend === "supabase"
                ? dict.applications.storageSupabase
                : dict.applications.storageLocal}
            </Badge>
            <h1 className="text-3xl font-bold tracking-tight text-[#172b2a]">
              {dict.applications.title}
            </h1>
            <p className="mt-1 text-sm text-[#546967]">{dict.applications.subtitle}</p>
          </div>
          <Button asChild>
            <Link href="/workspace">
              <Plus className="h-4 w-4" />
              {dict.nav.newApplication}
            </Link>
          </Button>
        </div>

        <div className="mt-8 space-y-4">
          {loading ? (
            <div className="rounded-2xl border border-[#e4dbcd] bg-[#fffdf9] p-10 text-center text-sm text-[#546967]">
              Loading saved applications…
            </div>
          ) : records.length === 0 ? (
            <div className="flex flex-col items-center rounded-3xl border border-dashed border-[#d8cebd] bg-[#fffdf9] p-12 text-center">
              <FolderOpen className="h-10 w-10 text-[#c86432]" />
              <h2 className="mt-3 text-lg font-semibold text-[#172b2a]">
                {dict.applications.emptyTitle}
              </h2>
              <p className="mt-1 max-w-md text-sm text-[#546967]">
                {dict.applications.emptyBody}
              </p>
              <Button asChild className="mt-5">
                <Link href="/workspace">
                  {dict.applications.startFirst}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          ) : (
            records.map((rec) => {
              const pct = calculateCompletionPercent(rec.formData, rec.documents.length);
              const isDone = rec.status === "simulated_complete";
              return (
                <div
                  key={rec.id}
                  className="flex flex-col gap-4 rounded-2xl border border-[#e4dbcd] bg-[#fffdf9] p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {isDone && <CheckCircle2 className="h-4 w-4 text-[#2d6a4f]" />}
                      <span className="text-base font-semibold text-[#172b2a]">
                        {rec.formData.fullName || "Untitled Residence Certificate"}
                      </span>
                      {statusBadge(rec.status)}
                    </div>
                    <p className="text-xs text-[#6b7f7d]">
                      Updated {formatRelativeDate(rec.updatedAt, locale)}
                      {rec.referenceNumber ? ` · Ref: ${rec.referenceNumber}` : ""}
                      {rec.documents.length > 0 ? ` · ${rec.documents.length} doc(s)` : ""}
                    </p>
                    <div className="max-w-xs space-y-1">
                      <ProgressBar value={pct} />
                      <p className="text-[11px] font-medium text-[#546967]">{pct}% complete</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button asChild variant={isDone ? "outline" : "default"} size="sm">
                      <Link href={`/workspace?id=${encodeURIComponent(rec.id)}`}>
                        {isDone ? dict.applications.viewReceipt : dict.applications.resume}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-[#869795] hover:text-[#b42318]"
                      onClick={() => handleDelete(rec.id)}
                      aria-label={dict.applications.delete}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </main>
    </div>
  );
}
