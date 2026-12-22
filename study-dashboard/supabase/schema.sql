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
grant select on public.notes, public.events, public.control_points, public.subjects, public.settings to service_role;

create table if not exists public.push_events (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null,
  kind        text not null check (kind in ('subject_added', 'subject_deleted', 'score')),
  item_id     uuid not null,
  subject_id  uuid not null,
  body        text not null,
  created_at  timestamptz not null default now(),
  batch_id    uuid,
  batched_at  timestamptz
);
create index if not exists push_events_batched_idx on public.push_events (batched_at);
alter table public.push_events enable row level security;
grant select, insert, update, delete on public.push_events to service_role;

create or replace function public.queue_subject_push()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.subjects := case when tg_op = 'DELETE' then old else new end;
begin
  if exists (select 1 from public.push_subscriptions s where s.user_id = v_row.user_id) then
    insert into public.push_events (user_id, kind, item_id, subject_id, body)
    values (v_row.user_id, case when tg_op = 'DELETE' then 'subject_deleted' else 'subject_added' end,
            v_row.id, v_row.id, v_row.name);
  end if;
  return null;
end $$;

drop trigger if exists queue_subject_push on public.subjects;
create trigger queue_subject_push
  after insert or delete on public.subjects
  for each row execute function public.queue_subject_push();

create or replace function public.queue_score_push()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.score is null or (tg_op = 'UPDATE' and new.score is not distinct from old.score) then
    return null;
  end if;
  if exists (select 1 from public.push_subscriptions s where s.user_id = new.user_id) then
    insert into public.push_events (user_id, kind, item_id, subject_id, body)
    select new.user_id, 'score', new.id, new.subject_id,
           sub.name || ' · ' || new.title || ': ' || trim_scale(new.score) || ' из ' || trim_scale(new.max_score)
      from public.subjects sub
     where sub.id = new.subject_id;
  end if;
  return null;
end $$;

drop trigger if exists queue_score_push on public.control_points;
create trigger queue_score_push
  after insert or update on public.control_points
  for each row execute function public.queue_score_push();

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
  delete from public.push_events e where e.batched_at < now() - interval '1 day';

  update public.push_events e
     set batch_id = b.batch_id, batched_at = now()
    from (
      select p.user_id, gen_random_uuid() as batch_id
        from public.push_events p
       where p.batch_id is null
       group by p.user_id
      having max(p.created_at) < now() - interval '10 seconds'
    ) b
   where e.user_id = b.user_id and e.batch_id is null;

  with subs as (
    select s.*, now() at time zone s.timezone as local_now from public.push_subscriptions s
  ),
  changes as (
    select distinct on (e.batch_id, e.kind, e.item_id) e.*
      from public.push_events e
     where e.batched_at > now() - interval '1 hour'
       and not exists (
         select 1 from public.push_events x
          where x.batch_id = e.batch_id and x.subject_id = e.subject_id
            and ((e.kind = 'subject_added' and x.kind = 'subject_deleted')
              or (e.kind = 'subject_deleted' and x.kind = 'subject_added')
              or (e.kind = 'score' and x.kind in ('subject_added', 'subject_deleted')))
       )
     order by e.batch_id, e.kind, e.item_id, e.created_at desc
  ),
  deadlines as (
    select s.id as subscription_id, s.user_id, s.local_now, i.*,
           row_number() over (partition by s.id order by i.date, i.time nulls last, i.label) as n,
           count(*) over (partition by s.id) as total
      from subs s
      left join public.settings st on st.user_id = s.user_id
      join lateral (
        select e.date, nullif(e.time, '') as time,
               case e.type when 'deadline' then 'дедлайн: ' when 'exam' then 'экзамен: '
                           when 'coursework' then 'курсовой: ' else '' end || e.title as label
          from public.events e
         where e.user_id = s.user_id and not e.done
        union all
        select c.date, null, 'КТ: ' || sub.name || ' · ' || c.title
          from public.control_points c
          join public.subjects sub on sub.id = c.subject_id
         where c.user_id = s.user_id and c.score is null
      ) i on i.date >= s.local_now::date and i.date < s.local_now::date + coalesce(st.urgent_days, 3)
     where extract(hour from s.local_now) in (9, 17)
       and (i.date > s.local_now::date or i.time is null or i.time >= to_char(s.local_now, 'HH24:MI'))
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
    select d.subscription_id, 'deadlines-' || to_char(d.local_now, 'YYYY-MM-DD-HH24'), d.user_id, '',
           'Ближайшие сроки',
           string_agg(
             case d.date - d.local_now::date when 0 then 'Сегодня' when 1 then 'Завтра' else to_char(d.date, 'DD.MM') end
               || coalesce(' в ' || d.time, '') || ' — ' || d.label,
             E'\n' order by d.n) filter (where d.n <= 5)
             || case when max(d.total) > 5 then E'\nи ещё ' || max(d.total) - 5 else '' end,
           '/deadlines'
      from deadlines d
     group by d.subscription_id, d.user_id, d.local_now
    union all
    select s.id, c.kind, c.batch_id, '',
           case c.kind when 'subject_added' then case when count(*) = 1 then 'Добавлен предмет' else 'Добавлены предметы: ' || count(*) end
                       when 'subject_deleted' then case when count(*) = 1 then 'Удалён предмет' else 'Удалены предметы: ' || count(*) end
                       else 'Внесены баллы' end,
           left(string_agg(c.body, E'\n' order by c.body), 300),
           case when count(*) = 1 and c.kind <> 'subject_deleted' then '/subjects/' || min(c.subject_id::text) else '/subjects' end
      from subs s
      join changes c on c.user_id = s.user_id and c.created_at >= s.created_at
     group by s.id, c.kind, c.batch_id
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
