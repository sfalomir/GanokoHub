-- GanokoHub / BoxHub schema
create extension if not exists "pgcrypto";

create type public.user_role as enum ('coach', 'athlete');
create type public.wod_type as enum ('AMRAP', 'For Time', 'EMOM', 'Strength');
create type public.weight_unit as enum ('kg', 'lbs');
create type public.goal_category as enum ('Strength', 'Skill', 'Endurance', 'Other');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  username text not null check (char_length(username) < 50),
  main_goal text not null check (char_length(main_goal) < 500),
  role public.user_role not null default 'athlete',
  created_at timestamptz not null default now()
);

create table public.wods (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  scheduled_time text not null,
  title text not null check (char_length(title) < 100),
  description text not null check (char_length(description) < 2000),
  type public.wod_type not null
);

create table public.scores (
  id uuid primary key default gen_random_uuid(),
  wod_id uuid not null references public.wods (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  user_name text not null,
  score text not null check (char_length(score) < 100),
  notes text not null default '' check (char_length(notes) < 500),
  date date not null,
  rx boolean not null default true
);

create table public.prs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  movement text not null check (char_length(movement) < 50),
  weight numeric not null,
  unit public.weight_unit not null default 'kg',
  date date not null
);

create table public.attendance (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  user_name text not null,
  date date not null,
  class_name text not null
);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  user_name text not null,
  content text not null default '' check (char_length(content) < 1000),
  image_url text,
  likes integer not null default 0,
  timestamp timestamptz not null default now()
);

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  text text not null check (char_length(text) < 200),
  completed boolean not null default false,
  category public.goal_category not null default 'Other',
  created_at date not null default (current_date)
);

create index scores_date_idx on public.scores (date desc);
create index posts_timestamp_idx on public.posts (timestamp desc);
create index prs_user_idx on public.prs (user_id);
create index goals_user_idx on public.goals (user_id);
create index attendance_user_date_idx on public.attendance (user_id, date);

create or replace function public.is_coach()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'coach'
  )
  or lower(coalesce(auth.jwt() ->> 'email', '')) = 'luis.zaldivar98@gmail.com';
$$;

alter table public.profiles enable row level security;
alter table public.wods enable row level security;
alter table public.scores enable row level security;
alter table public.prs enable row level security;
alter table public.attendance enable row level security;
alter table public.posts enable row level security;
alter table public.goals enable row level security;

create policy "profiles_select" on public.profiles for select to authenticated using (true);
create policy "profiles_insert" on public.profiles for insert to authenticated
  with check (id = auth.uid() and (role = 'athlete' or public.is_coach()));
create policy "profiles_update" on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_coach())
  with check (id = auth.uid() or public.is_coach());

create policy "wods_select" on public.wods for select to authenticated using (true);
create policy "wods_write" on public.wods for all to authenticated
  using (public.is_coach())
  with check (public.is_coach());

create policy "scores_select" on public.scores for select to authenticated using (true);
create policy "scores_insert" on public.scores for insert to authenticated
  with check (user_id = auth.uid());
create policy "scores_update" on public.scores for update to authenticated
  using (user_id = auth.uid() or public.is_coach());
create policy "scores_delete" on public.scores for delete to authenticated
  using (user_id = auth.uid() or public.is_coach());

create policy "prs_select" on public.prs for select to authenticated using (true);
create policy "prs_insert" on public.prs for insert to authenticated
  with check (user_id = auth.uid());
create policy "prs_update" on public.prs for update to authenticated
  using (user_id = auth.uid() or public.is_coach());
create policy "prs_delete" on public.prs for delete to authenticated
  using (user_id = auth.uid() or public.is_coach());

create policy "attendance_select" on public.attendance for select to authenticated using (true);
create policy "attendance_insert" on public.attendance for insert to authenticated
  with check (user_id = auth.uid());
create policy "attendance_delete" on public.attendance for delete to authenticated
  using (user_id = auth.uid() or public.is_coach());

create policy "posts_select" on public.posts for select to authenticated using (true);
create policy "posts_insert" on public.posts for insert to authenticated
  with check (user_id = auth.uid());
create policy "posts_update" on public.posts for update to authenticated
  using (user_id = auth.uid() or public.is_coach());
create policy "posts_delete" on public.posts for delete to authenticated
  using (user_id = auth.uid() or public.is_coach());

create policy "goals_select" on public.goals for select to authenticated using (true);
create policy "goals_insert" on public.goals for insert to authenticated
  with check (user_id = auth.uid());
create policy "goals_update" on public.goals for update to authenticated
  using (user_id = auth.uid() or public.is_coach());
create policy "goals_delete" on public.goals for delete to authenticated
  using (user_id = auth.uid() or public.is_coach());

alter publication supabase_realtime add table public.wods;
alter publication supabase_realtime add table public.scores;
alter publication supabase_realtime add table public.prs;
alter publication supabase_realtime add table public.attendance;
alter publication supabase_realtime add table public.posts;
alter publication supabase_realtime add table public.goals;
alter publication supabase_realtime add table public.profiles;
