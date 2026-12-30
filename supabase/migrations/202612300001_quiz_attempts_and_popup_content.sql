-- OrPath daily Scripture quiz persistence and popup content support.
-- Safe to apply more than once.
alter table public.orpath_content
  drop constraint if exists orpath_content_content_type_check;
alter table public.orpath_content
  add constraint orpath_content_content_type_check
  check (content_type in ('daily_verse','devotional','featured_scripture','reading_journey','announcement','popup'));

create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  quiz_date date not null,
  score integer not null check (score >= 0),
  total_questions integer not null check (total_questions > 0 and score <= total_questions),
  answers jsonb not null default '[]'::jsonb,
  completed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, quiz_date)
);

create index if not exists quiz_attempts_user_date_idx
  on public.quiz_attempts(user_id, quiz_date desc);

alter table public.quiz_attempts enable row level security;
drop policy if exists "Users manage their own quiz attempts" on public.quiz_attempts;
create policy "Users manage their own quiz attempts"
  on public.quiz_attempts for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant select, insert, update on public.quiz_attempts to authenticated;
notify pgrst, 'reload schema';
