-- Chay file nay 1 lan trong Supabase SQL Editor khi dua web len mang

create table if not exists public.apps (
  slug text primary key,
  name text not null,
  tagline text not null,
  description text not null,
  category text not null check (category in ('teacher', 'office', 'webapp')),
  platform text not null,
  version text not null,
  file_size text not null default '',
  badge text not null default '',
  download_url text not null default '',
  live_url text not null default '',
  github_repo text not null default '',
  sha256 text not null default '',
  virustotal_url text not null default '',
  requirements text not null default 'Windows 10/11 (64-bit)',
  features jsonb not null default '[]'::jsonb,
  changelog jsonb not null default '[]'::jsonb,
  downloads integer not null default 0,
  published boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  app_slug text not null default 'general',
  sender_name text not null,
  contact text not null default '',
  kind text not null check (kind in ('bug', 'feature', 'question')),
  message text not null,
  status text not null default 'new' check (status in ('new', 'in_progress', 'done')),
  is_public boolean not null default false,
  votes integer not null default 0,
  created_at timestamptz not null default now()
);

-- Nang cap an toan cho DB da ton tai (Phase 3 & 4)
alter table public.apps add column if not exists demo_video_url text not null default '';
alter table public.apps add column if not exists faq jsonb not null default '[]'::jsonb;
alter table public.feedback add column if not exists is_public boolean not null default false;
alter table public.feedback add column if not exists votes integer not null default 0;

create table if not exists public.site_settings (
  id integer primary key default 1 check (id = 1),
  announcement text not null default '',
  announcement_active boolean not null default false,
  updated_at timestamptz not null default now()
);

insert into public.site_settings (id, announcement, announcement_active)
values (1, '', false)
on conflict (id) do nothing;

-- Ham tang luot tai an toan (atomic)
create or replace function public.increment_download(target_slug text)
returns void
language sql
security definer
as $$
  update public.apps
  set downloads = downloads + 1
  where slug = target_slug;
$$;

-- Ham tang luot binh chon lo trinh cong khai (atomic)
create or replace function public.increment_feedback_vote(target_id uuid)
returns integer
language plpgsql
security definer
as $$
declare
  new_votes integer;
begin
  update public.feedback
  set votes = votes + 1
  where id = target_id and is_public = true
  returning votes into new_votes;
  return coalesce(new_votes, 0);
end;
$$;

-- Khoa quyen truy cap truc tiep tu client; chi server (service_role) duoc ghi
alter table public.apps enable row level security;
alter table public.feedback enable row level security;
alter table public.site_settings enable row level security;
