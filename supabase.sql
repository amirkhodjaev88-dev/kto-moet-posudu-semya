-- «Кто моет посуду?» — выполните целиком в Supabase → SQL Editor → New query → Run
create table if not exists members (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 40),
  emoji text not null default '🙂',
  color text not null default '#2563eb',
  photo text check (photo is null or length(photo) < 200000), -- маленькое фото (data URL, ~15 КБ)
  created_at timestamptz not null default now()
);

create table if not exists entries (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references members(id) on delete cascade,
  done_at timestamptz not null default now(),
  comment text check (comment is null or length(comment) <= 300),
  created_at timestamptz not null default now()
);
create index if not exists entries_done_at on entries (done_at desc);

-- Доступ для всех, у кого есть ссылка на сайт (семейный режим без логинов)
alter table members enable row level security;
alter table entries enable row level security;
drop policy if exists "family" on members;
drop policy if exists "family" on entries;
create policy "family" on members for all to anon using (true) with check (true);
create policy "family" on entries for all to anon using (true) with check (true);

-- Новые проекты Supabase не открывают таблицы сайту автоматически
grant usage on schema public to anon;
grant select, insert, update, delete on table members, entries to anon;

-- Мгновенная синхронизация между телефонами
alter publication supabase_realtime add table members, entries;
