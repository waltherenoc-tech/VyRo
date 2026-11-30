-- VYRO — comments written in VYRO on YouTube videos (they stay in VYRO, not on YouTube).
-- Run once in Supabase → SQL Editor → New query → Run.
create table if not exists public.yt_comments (
  id         uuid primary key default gen_random_uuid(),
  youtube_id text not null check (youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  user_id    uuid not null references public.profiles(id) on delete cascade,
  parent_id  uuid references public.yt_comments(id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 2000),
  like_count integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists yt_comments_video_idx on public.yt_comments (youtube_id, created_at desc);
alter table public.yt_comments enable row level security;

drop policy if exists "yt comments readable" on public.yt_comments;
drop policy if exists "yt comments own insert" on public.yt_comments;
drop policy if exists "yt comments own delete" on public.yt_comments;
create policy "yt comments readable" on public.yt_comments for select using (true);
create policy "yt comments own insert" on public.yt_comments for insert to authenticated with check (user_id = auth.uid());
create policy "yt comments own delete" on public.yt_comments for delete to authenticated using (user_id = auth.uid());
grant select on public.yt_comments to anon, authenticated;
grant insert, delete on public.yt_comments to authenticated;
