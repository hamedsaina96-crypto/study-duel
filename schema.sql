-- Run this entire file in Supabase Dashboard > SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  avatar_url text,
  preferred_language text not null default 'fa' check (preferred_language in ('fa','en')),
  created_at timestamptz not null default now()
);

create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  invite_code text not null unique,
  host_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'waiting' check (status in ('waiting','active','finished')),
  round_number integer not null default 1,
  created_at timestamptz not null default now()
);

create table if not exists public.room_players (
  room_id uuid not null references public.rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  is_ready boolean not null default false,
  is_online boolean not null default true,
  joined_at timestamptz not null default now(),
  primary key (room_id,user_id)
);

create table if not exists public.study_materials (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  round_number integer not null,
  source_text text not null,
  source_name text,
  created_at timestamptz not null default now(),
  unique(room_id,user_id,round_number)
);

create table if not exists public.quizzes (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  round_number integer not null,
  questions jsonb not null,
  answers jsonb not null default '[]'::jsonb,
  score integer,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  unique(room_id,user_id,round_number)
);

alter table public.profiles enable row level security;
alter table public.rooms enable row level security;
alter table public.room_players enable row level security;
alter table public.study_materials enable row level security;
alter table public.quizzes enable row level security;

create policy "profile owner read/write" on public.profiles
for all using (auth.uid() = id) with check (auth.uid() = id);

-- SECURITY DEFINER avoids recursive RLS evaluation when checking membership.
create or replace function public.is_room_member(check_room_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.room_players
    where room_id = check_room_id and user_id = auth.uid()
  );
$$;

create policy "room participants can read rooms" on public.rooms
for select using (public.is_room_member(id) or host_id = auth.uid());
create policy "signed-in users can create rooms" on public.rooms
for insert to authenticated with check (host_id = auth.uid());
create policy "host can update room" on public.rooms
for update using (host_id = auth.uid()) with check (host_id = auth.uid());

create policy "participants read room members" on public.room_players
for select using (public.is_room_member(room_id) or user_id = auth.uid());
create policy "users join as themselves" on public.room_players
for insert to authenticated with check (user_id = auth.uid());
create policy "users update own status" on public.room_players
for update using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Material and quiz rows are private to their owner, even inside the same room.
create policy "owner only materials" on public.study_materials
for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "owner only quizzes" on public.quizzes
for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Enable realtime for room state tables from Dashboard > Database > Publications if needed.
