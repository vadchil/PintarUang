create table if not exists public.budget_histories (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  title text not null,
  input jsonb not null,
  result jsonb not null,
  meta jsonb,
  created_at timestamptz not null default now()
);

create index if not exists budget_histories_user_created_idx
  on public.budget_histories (user_id, created_at desc);

alter table public.budget_histories enable row level security;

-- The Next.js backend should use SUPABASE_SERVICE_ROLE_KEY, which bypasses RLS.
-- Do not create permissive anon policies for this MVP. Add Supabase Auth and
-- user-scoped RLS policies before allowing direct browser access to this table.
