import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";

/**
 * Reports persistence backend readiness without leaking any secrets.
 * Actual user-scoped reads/writes use the authenticated Supabase browser client
 * with Row Level Security (see `supabase/schema.sql`) or transparent localStorage.
 */
export async function GET() {
  return NextResponse.json({
    supabaseConfigured: isSupabaseConfigured(),
    storageBucket: process.env.SUPABASE_STORAGE_BUCKET || "unwritten-documents",
  });
}
