-- =============================================================================
-- Unwritten – Supabase Database Schema & RLS Policies
-- Run this in your Supabase SQL Editor when enabling cloud persistence/auth.
-- Note: Unwritten works locally via localStorage even before applying this.
-- =============================================================================

create extension if not exists "pgcrypto";

-- 1. Applications table (progress tracking & resume)
create table if not exists public.applications (
  id text primary key,
  user_id uuid references auth.users (id) on delete set null,
  owner_token text,
  service_type text not null default 'residence_certificate',
  status text not null default 'draft'
    check (status in ('draft', 'in_progress', 'review', 'simulated_complete')),
  locale text not null default 'en'
    check (locale in ('en', 'hi', 'bn')),
  current_step integer not null default 0,
  form_data jsonb not null default '{}'::jsonb,
  field_sources jsonb not null default '{}'::jsonb,
  warnings jsonb not null default '[]'::jsonb,
  reference_number text,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_applications_user_id on public.applications (user_id);
create index if not exists idx_applications_updated_at on public.applications (updated_at desc);

-- 2. Conversation messages
create table if not exists public.messages (
  id text primary key,
  application_id text not null references public.applications (id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'system')),
  content text not null,
  locale text not null default 'en',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_application_id on public.messages (application_id, created_at);

-- 3. Uploaded documents & OCR metadata
create table if not exists public.uploaded_documents (
  id text primary key,
  application_id text not null references public.applications (id) on delete cascade,
  doc_type text not null,
  file_name text not null,
  storage_path text,
  extracted_text text,
  extracted_fields jsonb not null default '{}'::jsonb,
  confidence numeric(4, 3),
  applied_to_form boolean not null default false,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_uploaded_documents_app on public.uploaded_documents (application_id);

-- Auto-update updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_applications_updated_at on public.applications;
create trigger trg_applications_updated_at
  before update on public.applications
  for each row execute function public.set_updated_at();

-- Enable Row Level Security
alter table public.applications enable row level security;
alter table public.messages enable row level security;
alter table public.uploaded_documents enable row level security;

-- Authenticated user policies
create policy "Users manage own applications"
  on public.applications
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage own messages"
  on public.messages
  for all
  using (
    exists (
      select 1 from public.applications a
      where a.id = messages.application_id and a.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.applications a
      where a.id = messages.application_id and a.user_id = auth.uid()
    )
  );

create policy "Users manage own documents"
  on public.uploaded_documents
  for all
  using (
    exists (
      select 1 from public.applications a
      where a.id = uploaded_documents.application_id and a.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.applications a
      where a.id = uploaded_documents.application_id and a.user_id = auth.uid()
    )
  );

-- Optional private Storage bucket for uploaded proofs
insert into storage.buckets (id, name, public)
values ('unwritten-documents', 'unwritten-documents', false)
on conflict (id) do nothing;
