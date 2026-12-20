create table public.marks (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  name text not null default 'anonymous',
  avatar text,
  message text not null check (char_length(message) between 1 and 80),
  created_at timestamptz not null default now()
);

alter table public.marks enable row level security;

create policy "anyone can read" on public.marks
  for select using (true);

create policy "own insert" on public.marks
  for insert to authenticated with check (auth.uid() = user_id);

create policy "own update" on public.marks
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own delete" on public.marks
  for delete to authenticated using (auth.uid() = user_id);

create or replace function public.marks_fill() returns trigger
language plpgsql security definer set search_path = public as $$
declare m jsonb;
begin
  select raw_user_meta_data into m from auth.users where id = auth.uid();
  new.user_id := auth.uid();
  new.name := left(coalesce(m->>'full_name', m->>'name', 'anonymous'), 40);
  new.avatar := case when m->>'avatar_url' like 'https://cdn.discordapp.com/%' then m->>'avatar_url' else null end;
  new.message := btrim(new.message);
  return new;
end $$;

create trigger marks_fill before insert or update on public.marks
  for each row execute function public.marks_fill();
