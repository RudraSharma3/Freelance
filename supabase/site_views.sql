-- View counters for the Freelance site and the Portfolio.
-- Run once in Supabase → SQL Editor. Safe to run again.

create table if not exists public.site_views (
  site text primary key,
  views bigint not null default 0,
  updated_at timestamptz not null default now()
);

-- Only the server (service role key) can read or write this table.
alter table public.site_views enable row level security;

create or replace function public.increment_site_view(p_site text)
returns bigint
language sql
security definer
set search_path = public
as $$
  insert into public.site_views (site, views)
  values (p_site, 1)
  on conflict (site) do update
    set views = site_views.views + 1, updated_at = now()
  returning views;
$$;

revoke all on function public.increment_site_view(text) from public, anon, authenticated;
grant execute on function public.increment_site_view(text) to service_role;

insert into public.site_views (site) values ('freelance'), ('portfolio')
on conflict (site) do nothing;
