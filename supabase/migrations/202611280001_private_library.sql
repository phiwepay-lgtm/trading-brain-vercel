-- Apply once in the intended Supabase project after reviewing its existing schema.
-- Additive migration: no existing application tables or auth settings are modified.
begin;
create table public.tb_indicators (
  owner_id uuid not null references auth.users(id) on delete cascade,
  id text not null check (id ~ '^[A-Za-z0-9_-]{1,100}$'),
  name text not null check (length(trim(name)) between 1 and 70),
  description text not null default '' check (length(description) <= 180),
  category text not null check (category in ('Price action','Trend','Volume','Sessions','Multi-tool')),
  platform text not null check (platform in ('TradingView','MetaTrader 5','Other')),
  version text not null check (length(version) between 1 and 20),
  storage_path text not null,
  created_at timestamptz not null default now(),
  primary key (owner_id, id),
  constraint tb_indicator_path check (storage_path = owner_id::text || '/' || id || '/source.txt')
);
create table public.tb_favorites (
  owner_id uuid not null references auth.users(id) on delete cascade,
  study_id text not null check (length(study_id) between 1 and 100),
  created_at timestamptz not null default now(),
  primary key (owner_id, study_id)
);
alter table public.tb_indicators enable row level security;
alter table public.tb_favorites enable row level security;
revoke all on public.tb_indicators, public.tb_favorites from anon, authenticated;
grant select, insert, delete on public.tb_indicators, public.tb_favorites to authenticated;
create policy tb_indicators_read on public.tb_indicators for select to authenticated using ((select auth.uid()) = owner_id);
create policy tb_indicators_insert on public.tb_indicators for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy tb_indicators_delete on public.tb_indicators for delete to authenticated using ((select auth.uid()) = owner_id);
create policy tb_favorites_read on public.tb_favorites for select to authenticated using ((select auth.uid()) = owner_id);
create policy tb_favorites_insert on public.tb_favorites for insert to authenticated with check (
  (select auth.uid()) = owner_id and (
    study_id in ('dark','trend','session','volume','all','super') or
    exists (select 1 from public.tb_indicators i where i.owner_id = (select auth.uid()) and i.id = study_id)
  )
);
create policy tb_favorites_delete on public.tb_favorites for delete to authenticated using ((select auth.uid()) = owner_id);
-- Private bucket; source code is never published through a public URL.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('tb-indicators', 'tb-indicators', false, 2097152, array['text/plain']);
create policy tb_source_read on storage.objects for select to authenticated using (
  bucket_id = 'tb-indicators' and (storage.foldername(name))[1] = (select auth.uid())::text
);
create policy tb_source_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'tb-indicators' and (storage.foldername(name))[1] = (select auth.uid())::text
  and name ~ ('^' || (select auth.uid())::text || '/[A-Za-z0-9_-]{1,100}/source[.]txt$')
);
create policy tb_source_delete on storage.objects for delete to authenticated using (
  bucket_id = 'tb-indicators' and (storage.foldername(name))[1] = (select auth.uid())::text
);
commit;
