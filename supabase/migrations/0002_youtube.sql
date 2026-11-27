-- VYRO — allow YouTube videos (played with YouTube's embedded player).
-- Run once in Supabase → SQL Editor → New query → Run.
alter table public.videos drop constraint if exists videos_provider_check;
alter table public.videos add constraint videos_provider_check check (provider in ('mux', 'cloudflare', 'youtube'));
create unique index if not exists videos_youtube_per_channel on public.videos (channel_id, playback_id) where provider = 'youtube';
