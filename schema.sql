-- KALOK VI database schema. Run in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Player',
  role text not null default 'player' check (role in ('admin','player')),
  created_at timestamptz not null default now()
);

create table public.missions (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  xp integer not null default 250 check (xp between 0 and 10000),
  kind text not null default 'Side quest',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.mission_submissions (
  id uuid primary key default gen_random_uuid(),
  mission_id uuid not null references public.missions(id) on delete cascade,
  player_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  unique (mission_id, player_id)
);

create or replace function public.is_admin()
returns boolean language sql stable security definer
set search_path = public
as $$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'); $$;

alter table public.profiles enable row level security;
alter table public.missions enable row level security;
alter table public.mission_submissions enable row level security;

create policy "Users can read own profile" on public.profiles
for select to authenticated using (id = auth.uid() or public.is_admin());

create policy "Users can read active missions" on public.missions
for select to authenticated using (active = true or public.is_admin());

create policy "Only admins create missions" on public.missions
for insert to authenticated with check (public.is_admin());
create policy "Only admins update missions" on public.missions
for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Only admins delete missions" on public.missions
for delete to authenticated using (public.is_admin());

create policy "Players read own submissions and admins read all" on public.mission_submissions
for select to authenticated using (player_id = auth.uid() or public.is_admin());
create policy "Players submit for themselves" on public.mission_submissions
for insert to authenticated with check (
  player_id = auth.uid() and status = 'pending'
  and exists (select 1 from public.missions where id = mission_id and active = true)
);
create policy "Admins review submissions" on public.mission_submissions
for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- Create a profile automatically for each newly registered user.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email,'@',1)), 'player');
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

-- IMPORTANT: after BOTH accounts have signed up, run this once,
-- replacing the email with Moll's exact login email:
-- update public.profiles p set role = 'admin'
-- from auth.users u where p.id = u.id and lower(u.email) = lower('MOLL_EMAIL_HERE');

-- Seed example missions:
insert into public.missions (title,description,xp,kind) values
('THE GIRLFRIEND CALLS','Travel to Rochdale and collect Moll. Bring snacks and deliver a kiss.',500,'Main mission'),
('THE SNACK HEIST','Acquire the requested snacks. No excuses.',250,'Side quest'),
('DATE NIGHT','Plan and execute a surprise date.',1000,'Romance'),
('THE DAILY KISS','Deliver one kiss to your girlfriend.',100,'Daily mission');
