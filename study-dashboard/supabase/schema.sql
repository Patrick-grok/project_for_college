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

create table if not exists public.settings (
  user_id                  uuid primary key default auth.uid() references auth.users on delete cascade,
  active_semester_id       uuid references public.semesters on delete set null,
  grade_thresholds         jsonb not null default '{"5": 90, "4": 70, "3": 50}',
  urgent_days              integer not null default 3,
  upcoming_count           integer not null default 5,
  attendance_warn_percent  integer not null default 90,
  updated_at               timestamptz not null default now()
);

create index if not exists subjects_semester_idx on public.subjects (semester_id);
create index if not exists control_points_subject_idx on public.control_points (subject_id);
create index if not exists events_semester_idx on public.events (semester_id);
create index if not exists notes_user_idx on public.notes (user_id);

do $$
declare t text;
begin
  foreach t in array array['semesters', 'subjects', 'control_points', 'events', 'notes', 'settings'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "own rows" on public.%I', t);
    execute format(
      'create policy "own rows" on public.%I for all to authenticated
         using (user_id = (select auth.uid()))
         with check (user_id = (select auth.uid()))', t);
  end loop;
end $$;

create table if not exists public.invite_codes (
  code        text primary key,
  max_uses    integer not null default 1,
  uses        integer not null default 0,
  note        text,
  created_at  timestamptz not null default now()
);
alter table public.invite_codes enable row level security;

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

insert into public.invite_codes (code, max_uses, note) values
  ('PATRICK-KQXFWJ', 1, 'для меня'),
  ('GROUP-DSV7M6', 5, 'для друзей')
on conflict (code) do nothing;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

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

create table if not exists public.push_subscriptions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  endpoint    text not null unique check (endpoint like 'https://%'),
  p256dh      text not null,
  auth        text not null,
  timezone    text not null check ((timestamptz '2026-01-01 00:00+00' at time zone timezone) is not null),
  created_at  timestamptz not null default now()
);
create index if not exists push_subscriptions_user_idx on public.push_subscriptions (user_id);
alter table public.push_subscriptions enable row level security;
drop policy if exists "own rows" on public.push_subscriptions;
create policy "own rows" on public.push_subscriptions for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.push_subscriptions to authenticated, service_role;

create table if not exists public.push_log (
  subscription_id  uuid not null references public.push_subscriptions on delete cascade,
  kind             text not null,
  ref_id           uuid not null,
  due_key          text not null,
  sent_at          timestamptz not null default now(),
  primary key (subscription_id, kind, ref_id, due_key)
);
alter table public.push_log enable row level security;
grant select, insert, update, delete on public.push_log to service_role;
grant select on public.notes, public.events, public.control_points, public.subjects to service_role;

create or replace function public.claim_due_notifications()
returns table (
  subscription_id uuid, kind text, ref_id uuid, due_key text,
  endpoint text, p256dh text, auth text,
  title text, body text, url text
)
language sql
volatile
set search_path = ''
as $$
  delete from public.push_log l where l.sent_at < now() - interval '7 days';

  with subs as (
    select s.*, now() at time zone s.timezone as local_now from public.push_subscriptions s
  ),
  due as (
    select s.id as subscription_id, 'note' as kind, n.id as ref_id, n.reminder_at::text as due_key,
           'Напоминание' as title,
           coalesce(nullif(n.title, ''), nullif(left(split_part(n.content, E'\n', 1), 80), ''), 'Без заголовка') as body,
           '/notes?open=' || n.id as url
      from subs s
      join public.notes n on n.user_id = s.user_id
     where n.reminder_at <= now() and n.reminder_at > now() - interval '1 hour'
    union all
    select s.id, 'event', e.id, e.date::text,
           case e.type when 'deadline' then 'Завтра дедлайн' when 'exam' then 'Завтра экзамен'
                       when 'coursework' then 'Завтра курсовой' else 'Завтра' end,
           e.title || coalesce(' · ' || nullif(e.time, ''), ''),
           '/deadlines'
      from subs s
      join public.events e on e.user_id = s.user_id
     where not e.done and e.date = s.local_now::date + 1 and extract(hour from s.local_now) = 9
    union all
    select s.id, 'control_point', c.id, c.date::text,
           'Завтра КТ', sub.name || ' · ' || c.title, '/subjects/' || c.subject_id
      from subs s
      join public.control_points c on c.user_id = s.user_id
      join public.subjects sub on sub.id = c.subject_id
     where c.score is null and c.date = s.local_now::date + 1 and extract(hour from s.local_now) = 9
  ),
  claimed as (
    insert into public.push_log as l (subscription_id, kind, ref_id, due_key)
    select d.subscription_id, d.kind, d.ref_id, d.due_key from due d
    on conflict do nothing
    returning l.subscription_id, l.kind, l.ref_id, l.due_key
  )
  select d.subscription_id, d.kind, d.ref_id, d.due_key,
         s.endpoint, s.p256dh, s.auth, d.title, d.body, d.url
    from claimed c
    join due d on d.subscription_id = c.subscription_id and d.kind = c.kind
              and d.ref_id = c.ref_id and d.due_key = c.due_key
    join public.push_subscriptions s on s.id = d.subscription_id;
$$;
revoke execute on function public.claim_due_notifications() from public, anon, authenticated;
grant execute on function public.claim_due_notifications() to service_role;
