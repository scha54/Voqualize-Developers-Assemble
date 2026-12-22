import type { ApplicationRecord } from "@/lib/domain/residence-schema";
import { getSupabaseBrowserClient } from "./client";

const STORAGE_KEY = "unwritten.applications.v1";

function readLocal(): ApplicationRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocal(records: ApplicationRecord[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota issues cleanly in demo mode
  }
}

export async function listApplications(): Promise<{
  records: ApplicationRecord[];
  backend: "supabase" | "local";
}> {
  const local = readLocal().sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );

  const client = getSupabaseBrowserClient();
  if (!client) return { records: local, backend: "local" };

  try {
    const { data: sessionData } = await client.auth.getSession();
    if (!sessionData.session) return { records: local, backend: "local" };

    const { data, error } = await client
      .from("applications")
      .select("*")
      .order("updated_at", { ascending: false });

    if (error || !data) return { records: local, backend: "local" };

    const mapped: ApplicationRecord[] = data.map((row) => ({
      id: row.id,
      serviceType: "residence_certificate",
      status: row.status,
      locale: row.locale,
      currentStep: row.current_step ?? 0,
      formData: row.form_data ?? {},
      fieldSources: row.field_sources ?? {},
      documents: [],
      messages: [],
      referenceNumber: row.reference_number ?? undefined,
      completedAt: row.completed_at ?? undefined,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));

    return { records: mapped.length > 0 ? mapped : local, backend: "supabase" };
  } catch {
    return { records: local, backend: "local" };
  }
}

export async function getApplicationById(id: string): Promise<ApplicationRecord | null> {
  const local = readLocal().find((r) => r.id === id) ?? null;
  if (local) return local;
  const { records } = await listApplications();
  return records.find((r) => r.id === id) ?? null;
}

export async function saveApplication(record: ApplicationRecord): Promise<"supabase" | "local"> {
  const now = new Date().toISOString();
  const updated: ApplicationRecord = { ...record, updatedAt: now };

  const existing = readLocal();
  const idx = existing.findIndex((r) => r.id === updated.id);
  if (idx >= 0) {
    existing[idx] = updated;
  } else {
    existing.unshift(updated);
  }
  writeLocal(existing);

  const client = getSupabaseBrowserClient();
  if (!client) return "local";

  try {
    const { data: sessionData } = await client.auth.getSession();
    if (!sessionData.session) return "local";

    const { error } = await client.from("applications").upsert({
      id: updated.id,
      user_id: sessionData.session.user.id,
      service_type: updated.serviceType,
      status: updated.status,
      locale: updated.locale,
      current_step: updated.currentStep,
      form_data: updated.formData,
      field_sources: updated.fieldSources,
      reference_number: updated.referenceNumber ?? null,
      completed_at: updated.completedAt ?? null,
      updated_at: now,
    });

    return error ? "local" : "supabase";
  } catch {
    return "local";
  }
}

export async function deleteApplication(id: string): Promise<void> {
  const remaining = readLocal().filter((r) => r.id !== id);
  writeLocal(remaining);

  const client = getSupabaseBrowserClient();
  if (!client) return;
  try {
    const { data: sessionData } = await client.auth.getSession();
    if (!sessionData.session) return;
    await client.from("applications").delete().eq("id", id);
  } catch {
    // Non-fatal fallback
  }
}
