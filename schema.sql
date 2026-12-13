-- Forge: backlog_items (Tenant = sync_key, RLS per Header x-sync-key wie ember/Stash)
create table if not exists public.backlog_items (
  sync_key text not null,
  id text not null,
  app_tag text not null check (app_tag in ('ember','Stash','Forge','Shared')),
  area text not null default '',
  title text not null,
  description text not null default '',
  status text not null default 'OPEN' check (status in ('OPEN','IN_PROGRESS','DONE')),
  priority text not null default 'MEDIUM' check (priority in ('HIGH','MEDIUM','LOW')),
  acceptance_criteria jsonb not null default '[]'::jsonb,
  handover_spec text not null default '',
  user_guide text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (sync_key, id)
);
create index if not exists backlog_items_status_idx on public.backlog_items (sync_key, status, priority);
create index if not exists backlog_items_app_idx on public.backlog_items (sync_key, app_tag);
create index if not exists backlog_items_upd_idx on public.backlog_items (sync_key, updated_at desc);
alter table public.backlog_items enable row level security;
drop policy if exists backlog_items_tenant on public.backlog_items;
create policy backlog_items_tenant on public.backlog_items for all to anon, authenticated
  using (sync_key = coalesce(current_setting('request.headers', true)::json->>'x-sync-key', ''))
  with check (sync_key = coalesce(current_setting('request.headers', true)::json->>'x-sync-key', ''));

-- Rechte fuer die API-Rollen (neuere Supabase-Projekte vergeben sie nicht automatisch)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.backlog_items to anon, authenticated;
