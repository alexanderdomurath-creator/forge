-- Forge: backlog_items (Tenant = sync_key, RLS per Header x-sync-key wie ember/Stash)
create table if not exists public.backlog_items (
  sync_key text not null,
  id text not null,
  app_tag text not null check (app_tag in ('ember','Stash','Forge','Shared')),
  issue_type text not null default 'FEATURE' check (issue_type in ('FEATURE','BUG','EPIC')),
  area text not null default '',
  title text not null,
  description text not null default '',
  status text not null default 'OPEN' check (status in ('OPEN','IN_PROGRESS','DONE')),
  priority text not null default 'MEDIUM' check (priority in ('HIGH','MEDIUM','LOW')),
  acceptance_criteria jsonb not null default '[]'::jsonb,
  handover_spec text not null default '',
  completion_note text not null default '',
  user_guide text not null default '',
  parent_id text,
  depends_on jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (sync_key, id)
);
alter table public.backlog_items
  add column if not exists issue_type text not null default 'FEATURE',
  add column if not exists completion_note text not null default '',
  add column if not exists user_guide text not null default '',
  add column if not exists parent_id text,
  add column if not exists depends_on jsonb not null default '[]'::jsonb;
alter table public.backlog_items drop constraint if exists backlog_items_issue_type_check;
alter table public.backlog_items add constraint backlog_items_issue_type_check check (issue_type in ('FEATURE','BUG','EPIC'));
create index if not exists backlog_items_status_idx on public.backlog_items (sync_key, status, priority);
create index if not exists backlog_items_app_idx on public.backlog_items (sync_key, app_tag);
create index if not exists backlog_items_type_idx on public.backlog_items (sync_key, issue_type);
create index if not exists backlog_items_upd_idx on public.backlog_items (sync_key, updated_at desc);
alter table public.backlog_items enable row level security;
drop policy if exists backlog_items_tenant on public.backlog_items;
create policy backlog_items_tenant on public.backlog_items for all to anon, authenticated
  using (sync_key = coalesce(current_setting('request.headers', true)::json->>'x-sync-key', ''))
  with check (sync_key = coalesce(current_setting('request.headers', true)::json->>'x-sync-key', ''));

-- Rechte fuer die API-Rollen (neuere Supabase-Projekte vergeben sie nicht automatisch)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.backlog_items to anon, authenticated;
notify pgrst, 'reload schema';
