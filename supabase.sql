-- Run this once in Supabase: Project -> SQL Editor -> New query -> paste -> Run

create table if not exists app_storage (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz default now()
);

alter table app_storage enable row level security;

-- Simple open policy: anyone with your project's anon key (i.e. your site) can read/write.
-- Fine for a private two-person app behind an unlisted URL; not meant for public data.
create policy "allow all for anon" on app_storage
  for all
  using (true)
  with check (true);
