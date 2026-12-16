-- =============================================================================
-- СХЕМА БАЗЫ SUPABASE для «Учёба — дашборд»
-- -----------------------------------------------------------------------------
-- Как применить: Supabase → твой проект → SQL Editor → New query →
-- вставить ВЕСЬ этот файл → Run. Повторный запуск безопасен (if not exists).
--
-- Главная идея безопасности — Row Level Security (RLS):
--   у каждой строки есть user_id, и база САМА отдаёт пользователю только
--   строки, где user_id = его id. Даже если кто-то подделает запрос из
--   браузера, чужие данные он не получит и не изменит.
-- =============================================================================

-- ---------- Таблицы ----------
-- user_id по умолчанию = id вошедшего пользователя (auth.uid()),
-- поэтому приложению не нужно передавать его вручную.
-- on delete cascade: удалили пользователя → удалились все его данные.

create table if not exists public.semesters (
  id          uuid primary key,
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  name        text not null,
  start_date  date not null,
  end_date    date not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.subjects (
  id            uuid primary key,
  user_id       uuid not null default auth.uid() references auth.users on delete cascade,
  semester_id   uuid not null references public.semesters on delete cascade,
  name          text not null,
  teachers      text[] not null default '{}',
  control_type  text check (control_type in ('exam', 'credit', 'diff_credit')),
  attended      integer not null default 0 check (attended >= 0),
  total         integer not null default 0 check (total >= 0),
  sort_order    integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table if not exists public.control_points (
  id          uuid primary key,
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  subject_id  uuid not null references public.subjects on delete cascade,
  title       text not null,
  date        date not null,
  max_score   numeric not null check (max_score >= 0),
  score       numeric check (score >= 0),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.events (
  id           uuid primary key,
  user_id      uuid not null default auth.uid() references auth.users on delete cascade,
  semester_id  uuid not null references public.semesters on delete cascade,
  -- on delete set null: удалили предмет → событие остаётся, но без предмета
  subject_id   uuid references public.subjects on delete set null,
  type         text not null check (type in ('deadline', 'exam', 'coursework', 'other')),
  title        text not null,
  date         date not null,
  time         text,
  description  text not null default '',
  done         boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table if not exists public.notes (
  id           uuid primary key,
  user_id      uuid not null default auth.uid() references auth.users on delete cascade,
  subject_id   uuid references public.subjects on delete set null,
  title        text not null default '',
  content      text not null default '',
  tags         text[] not null default '{}',
  pinned       boolean not null default false,
  reminder_at  timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- Настройки: одна строка на пользователя
create table if not exists public.settings (
  user_id                  uuid primary key default auth.uid() references auth.users on delete cascade,
  active_semester_id       uuid references public.semesters on delete set null,
  grade_thresholds         jsonb not null default '{"5": 90, "4": 70, "3": 50}',
  urgent_days              integer not null default 3,
  upcoming_count           integer not null default 5,
  attendance_warn_percent  integer not null default 90,
  updated_at               timestamptz not null default now()
);

-- Индексы — ускоряют частые запросы «все предметы семестра», «все КТ предмета»
create index if not exists subjects_semester_idx on public.subjects (semester_id);
create index if not exists control_points_subject_idx on public.control_points (subject_id);
create index if not exists events_semester_idx on public.events (semester_id);
create index if not exists notes_user_idx on public.notes (user_id);

-- ---------- Row Level Security: каждый видит только своё ----------
do $$
declare t text;
begin
  foreach t in array array['semesters', 'subjects', 'control_points', 'events', 'notes', 'settings'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "own rows" on public.%I', t);
    -- (select auth.uid()) в скобках — Postgres вычисляет id один раз на запрос, а не для каждой строки
    execute format(
      'create policy "own rows" on public.%I for all to authenticated
         using (user_id = (select auth.uid()))
         with check (user_id = (select auth.uid()))', t);
  end loop;
end $$;

-- ---------- Коды приглашения ----------
-- Зарегистрироваться можно только с действующим кодом.
-- Таблица закрыта для браузера (RLS включён, политик нет) —
-- коды видишь только ты в панели Supabase (Table Editor → invite_codes).
create table if not exists public.invite_codes (
  code        text primary key,
  max_uses    integer not null default 1,
  uses        integer not null default 0,
  note        text,            -- для себя: кому выдан код
  created_at  timestamptz not null default now()
);
alter table public.invite_codes enable row level security;

-- Проверка кода при регистрации. Код приходит из формы регистрации
-- в «метаданных» пользователя. Нет кода / неверный / закончился —
-- регистрация отменяется.
create or replace function public.check_invite_code()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text := upper(trim(coalesce(new.raw_user_meta_data ->> 'invite_code', '')));
begin
  update public.invite_codes
     set uses = uses + 1
   where code = v_code and uses < max_uses;
  if not found then
    raise exception 'INVALID_INVITE_CODE';
  end if;
  return new;
end $$;

drop trigger if exists check_invite_code on auth.users;
create trigger check_invite_code
  before insert on auth.users
  for each row execute function public.check_invite_code();

-- ---------- Первые коды ----------
-- Случайные коды, сгенерированы для этого проекта. max_uses — сколько раз
-- можно зарегистрироваться по коду. Коды пиши ЗАГЛАВНЫМИ буквами.
-- Новый код потом: Table Editor → invite_codes → Insert row.
insert into public.invite_codes (code, max_uses, note) values
  ('PATRICK-KQXFWJ', 1, 'для меня'),
  ('GROUP-DSV7M6', 5, 'для друзей')
on conflict (code) do nothing;

-- ---------- Фото профиля (Storage) ----------
-- «Корзина» (bucket) avatars для фотографий. Публичная на чтение: фото
-- открывается по прямой ссылке (как аватарки в соцсетях), а загружать,
-- менять и удалять можно ТОЛЬКО в своей папке <id пользователя>/.
-- Ограничения: до 2 МБ, только картинки (приложение и так сжимает фото до ~50 КБ).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- (storage.foldername(name))[1] — первая папка в пути файла, например
-- 'a1b2…/avatar.webp' → 'a1b2…'. Она должна совпадать с id вошедшего пользователя.
drop policy if exists "avatars: read own" on storage.objects;
create policy "avatars: read own" on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "avatars: upload own" on storage.objects;
create policy "avatars: upload own" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "avatars: update own" on storage.objects;
create policy "avatars: update own" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "avatars: delete own" on storage.objects;
create policy "avatars: delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
