-- VYRO Premium ($5.99/month via Stripe).
-- Rows are written only by the server (Stripe webhook, service role).
-- Each user can read their own row; nobody can write it from the browser.

create table if not exists public.subscriptions (
  user_id                uuid primary key references auth.users(id) on delete cascade,
  stripe_customer_id     text unique,
  stripe_subscription_id text unique,
  status                 text not null default 'none',
  current_period_end     timestamptz,
  cancel_at_period_end   boolean not null default false,
  updated_at             timestamptz not null default now()
);

-- 'month' or 'year' (safe to run this file again on an existing table)
alter table public.subscriptions add column if not exists plan text;

alter table public.subscriptions enable row level security;

drop policy if exists "read own subscription" on public.subscriptions;
create policy "read own subscription" on public.subscriptions
  for select using (auth.uid() = user_id);

revoke insert, update, delete on public.subscriptions from anon, authenticated;

create or replace function public.is_premium(p_user uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.subscriptions
    where user_id = p_user
      and status in ('active', 'trialing', 'past_due')
      and (current_period_end is null or current_period_end > now() - interval '3 days')
  );
$$;
grant execute on function public.is_premium(uuid) to authenticated;
