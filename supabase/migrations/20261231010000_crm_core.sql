-- Rose Revenue CRM: tables, access rules and automatic behaviour.
-- Every table has row level security. "app" holds helpers and is not exposed over the API.

create schema if not exists app;
revoke all on schema app from public;
grant usage on schema app to authenticated;

-- New objects start closed; each grant below is deliberate.
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public revoke execute on functions from anon, authenticated, public;
alter default privileges for role postgres revoke execute on functions from public;

create type public.crm_role as enum ('admin', 'member', 'viewer', 'agent');
create type public.crm_stage as enum ('lead', 'contacted', 'replied', 'meeting', 'proposal', 'won', 'lost', 'partner');
create type public.crm_warmth as enum ('existing_client', 'past_client', 'family', 'warm', 'cold');
create type public.crm_activity_kind as enum ('call', 'email', 'meeting', 'visit', 'text', 'linkedin', 'note');
create type public.crm_direction as enum ('outbound', 'inbound', 'internal');

------------------------------------------------------------------ people
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  role public.crm_role not null default 'viewer',
  -- Nobody gets in until an admin switches them on.
  is_active boolean not null default false,
  created_at timestamptz not null default now()
);

create function app.new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end $$;
create trigger crm_new_user after insert on auth.users for each row execute function app.new_user();

create function app.current_role() returns public.crm_role language sql stable security definer set search_path = '' as $$
  select role from public.profiles where id = (select auth.uid()) and is_active
$$;
create function app.can_read() returns boolean language sql stable security definer set search_path = '' as $$
  select app.current_role() is not null
$$;
create function app.can_write() returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(app.current_role() in ('admin', 'member', 'agent'), false)
$$;
create function app.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(app.current_role() = 'admin', false)
$$;

-- Where a change came from. A browser can't choose it; the API and the import set app.via.
create function app.via() returns text language sql stable security definer set search_path = '' as $$
  select case
    when app.current_role() = 'agent' then 'api'
    when current_setting('app.via', true) in ('api', 'seed', 'import', 'form') then current_setting('app.via', true)
    else 'web' end
$$;

-- "example.com/parks" and "https://www.example.com" are the same site.
create function app.domain_of(url text) returns text language sql immutable set search_path = '' as $$
  select nullif(regexp_replace(regexp_replace(lower(btrim(url)), '^([a-z]+://)?(www\.)?', ''), '[/?#: ].*$', ''), '')
$$;
create function app.ny_date(t timestamptz) returns date language sql stable set search_path = '' as $$
  select (t at time zone 'America/New_York')::date
$$;

------------------------------------------------------------------ records
create table public.companies (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (btrim(name) <> '' and length(name) <= 200),
  company_type text, industry text, size_notes text,
  website text, domain text generated always as (app.domain_of(website)) stored,
  address text, city text, state text,
  owner_name text,
  warmth public.crm_warmth not null default 'cold',
  stage public.crm_stage not null default 'lead',
  stage_changed_at timestamptz not null default now(),
  -- Both worked out from activities; direct edits are ignored.
  last_touch_date date, last_touch_channel public.crm_activity_kind,
  next_step text,
  -- Set only while the next step belongs to a task, so finishing another task can't clear it.
  next_step_task_id uuid,
  source text, tags text[] not null default '{}', notes text,
  via text not null default 'web',
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  deleted_at timestamptz, deleted_by uuid references public.profiles (id) on delete set null
);
create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  full_name text not null check (btrim(full_name) <> '' and length(full_name) <= 200),
  role text, email text, email_status text, phone text,
  is_decision_maker boolean not null default false, notes text,
  via text not null default 'web',
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  deleted_at timestamptz, deleted_by uuid references public.profiles (id) on delete set null
);
create table public.activities (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  contact_id uuid references public.contacts (id) on delete set null,
  kind public.crm_activity_kind not null,
  direction public.crm_direction not null default 'outbound',
  occurred_at timestamptz not null default now(),
  summary text not null check (btrim(summary) <> '' and length(summary) <= 10000),
  next_step text,
  -- Worked out from kind and direction, except on the starting-data import.
  counts_as_touch boolean not null default false,
  -- An email's Message-ID, so the same email is never logged twice.
  external_id text unique,
  via text not null default 'web',
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  deleted_at timestamptz, deleted_by uuid references public.profiles (id) on delete set null
);
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references public.companies (id) on delete cascade,
  contact_id uuid references public.contacts (id) on delete set null,
  title text not null check (btrim(title) <> '' and length(title) <= 500),
  due_on date, completed_at timestamptz,
  completed_by uuid references public.profiles (id) on delete set null,
  via text not null default 'web',
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  deleted_at timestamptz, deleted_by uuid references public.profiles (id) on delete set null
);
alter table public.companies add constraint companies_next_step_task_fk
  foreign key (next_step_task_id) references public.tasks (id) on delete set null;

create table public.audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor uuid, via text not null, action text not null,
  table_name text not null, row_id uuid not null, changes jsonb
);

create index on public.companies (domain) where deleted_at is null;
create index on public.companies (stage) where deleted_at is null;
create index on public.companies (last_touch_date);
create index on public.companies (next_step_task_id);
create index on public.companies (created_by);
create index on public.companies (deleted_by);
create index on public.contacts (company_id);
create index on public.contacts (lower(email));
create index on public.contacts (created_by);
create index on public.contacts (deleted_by);
create index on public.activities (company_id, occurred_at desc);
create index on public.activities (contact_id);
create index on public.activities (created_by);
create index on public.activities (deleted_by);
create index on public.tasks (due_on) where completed_at is null and deleted_at is null;
create index on public.tasks (company_id);
create index on public.tasks (contact_id);
create index on public.tasks (completed_by);
create index on public.tasks (created_by);
create index on public.tasks (deleted_by);
create index on public.audit_log (row_id, at desc);
create index on public.audit_log (actor, at desc);

------------------------------------------------------------------ stamps and guards (all four record tables)
create function app.stamp() returns trigger language plpgsql set search_path = '' as $$
declare admin_only constant text := 'Only an admin can change or restore a deleted record';
begin
  if tg_op = 'INSERT' then
    new.via := app.via();
    new.created_by := (select auth.uid());
    new.created_at := now(); new.updated_at := now();
    new.deleted_at := null; new.deleted_by := null;
    return new;
  end if;
  new.id := old.id; new.via := old.via; new.created_by := old.created_by; new.created_at := old.created_at;
  if old.deleted_at is not null and (select auth.uid()) is not null and not app.is_admin() then
    raise exception '%', admin_only using errcode = '42501';
  end if;
  if new.deleted_at is null then new.deleted_by := null;
  elsif old.deleted_at is null then new.deleted_at := now(); new.deleted_by := (select auth.uid());
  else new.deleted_at := old.deleted_at; new.deleted_by := old.deleted_by; end if;
  new.updated_at := now();
  return new;
end $$;

create function app.company_rules() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.last_touch_date := null; new.last_touch_channel := null; new.next_step_task_id := null;
    new.stage_changed_at := now();
    return new;
  end if;
  -- Only the activity trigger may move these.
  if pg_trigger_depth() = 1 then
    new.last_touch_date := old.last_touch_date; new.last_touch_channel := old.last_touch_channel;
  end if;
  if new.stage is distinct from old.stage then new.stage_changed_at := now(); else new.stage_changed_at := old.stage_changed_at; end if;
  if new.next_step is distinct from old.next_step and new.next_step_task_id is not distinct from old.next_step_task_id then
    new.next_step_task_id := null;
  end if;
  return new;
end $$;

create function app.activity_rules() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.occurred_at > now() + interval '5 minutes' then
    raise exception 'An activity can''t be in the future. Add a task instead.' using errcode = '22023';
  end if;
  if new.contact_id is not null and not exists (select 1 from public.contacts c where c.id = new.contact_id and c.company_id = new.company_id) then
    raise exception 'That contact belongs to a different company' using errcode = '22023';
  end if;
  if new.kind = 'note' then new.direction := 'internal'; end if;
  if not (new.via = 'seed' and (tg_op = 'INSERT' or new.kind = old.kind)) then
    new.counts_as_touch := new.kind <> 'note' and new.direction <> 'internal';
  end if;
  return new;
end $$;

create function app.task_rules() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.contact_id is not null and not exists (select 1 from public.contacts c where c.id = new.contact_id and c.company_id = new.company_id) then
    raise exception 'That contact belongs to a different company' using errcode = '22023';
  end if;
  if new.completed_at is null then new.completed_by := null;
  elsif tg_op = 'INSERT' or old.completed_at is null then new.completed_at := now(); new.completed_by := (select auth.uid());
  else new.completed_at := old.completed_at; new.completed_by := old.completed_by; end if;
  return new;
end $$;

-- Names sort: a_stamp runs before b_rules.
create trigger a_stamp before insert or update on public.companies for each row execute function app.stamp();
create trigger a_stamp before insert or update on public.contacts for each row execute function app.stamp();
create trigger a_stamp before insert or update on public.activities for each row execute function app.stamp();
create trigger a_stamp before insert or update on public.tasks for each row execute function app.stamp();
create trigger b_rules before insert or update on public.companies for each row execute function app.company_rules();
create trigger b_rules before insert or update on public.activities for each row execute function app.activity_rules();
create trigger b_rules before insert or update on public.tasks for each row execute function app.task_rules();

------------------------------------------------------------------ last touch, stage, next step
create function app.refresh_last_touch(company uuid) returns void language plpgsql security definer set search_path = '' as $$
declare d date; k public.crm_activity_kind;
begin
  select app.ny_date(a.occurred_at), nullif(a.kind, 'note') into d, k from public.activities a
    where a.company_id = company and a.counts_as_touch and a.deleted_at is null
    order by a.occurred_at desc, a.created_at desc limit 1;
  update public.companies c set last_touch_date = d, last_touch_channel = k
    where c.id = company and (c.last_touch_date, c.last_touch_channel) is distinct from (d, k);
end $$;

create function app.activity_after() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then perform app.refresh_last_touch(old.company_id); return null; end if;
  if tg_op = 'UPDATE' and old.company_id <> new.company_id then perform app.refresh_last_touch(old.company_id); end if;
  perform app.refresh_last_touch(new.company_id);
  if tg_op = 'INSERT' and new.via <> 'seed' then
    if new.kind <> 'note' and new.direction = 'outbound' then
      update public.companies set stage = 'contacted' where id = new.company_id and stage = 'lead';
    end if;
    if btrim(coalesce(new.next_step, '')) <> '' then
      update public.companies set next_step = btrim(new.next_step), next_step_task_id = null where id = new.company_id;
    end if;
  end if;
  return null;
end $$;
create trigger c_after after insert or update or delete on public.activities for each row execute function app.activity_after();

create function app.task_after() returns trigger language plpgsql security definer set search_path = '' as $$
declare was_open boolean := old.completed_at is null and old.deleted_at is null;
        is_open boolean := new.completed_at is null and new.deleted_at is null;
begin
  if was_open and not is_open then
    -- Clears the next step only if it is this very task.
    update public.companies set next_step = null where id = new.company_id and next_step_task_id = new.id;
  elsif is_open and new.title <> old.title then
    update public.companies set next_step = new.title, next_step_task_id = new.id where id = new.company_id and next_step_task_id = new.id;
  end if;
  return null;
end $$;
create trigger c_after after update on public.tasks for each row execute function app.task_after();

------------------------------------------------------------------ audit
create function app.audit() returns trigger language plpgsql security definer set search_path = '' as $$
declare o jsonb; n jsonb; diff jsonb; act text := lower(tg_op); rid uuid;
begin
  if tg_op <> 'INSERT' then o := to_jsonb(old); rid := old.id; end if;
  if tg_op <> 'DELETE' then n := to_jsonb(new); rid := new.id; end if;
  if tg_op = 'UPDATE' then
    select jsonb_object_agg(k, jsonb_build_array(o -> k, n -> k)) into diff from jsonb_object_keys(n) k
      where o -> k is distinct from n -> k and k not in ('updated_at', 'stage_changed_at', 'deleted_by', 'completed_by', 'domain');
    if diff is null then return null; end if;
    if diff ? 'deleted_at' then act := case when n ->> 'deleted_at' is null then 'restore' else 'soft_delete' end; end if;
  elsif tg_op = 'DELETE' then act := 'hard_delete'; diff := o;
  end if;
  insert into public.audit_log (actor, via, action, table_name, row_id, changes)
    values ((select auth.uid()), app.via(), act, tg_table_name, rid, diff);
  return null;
end $$;
create trigger z_audit after insert or update or delete on public.companies for each row execute function app.audit();
create trigger z_audit after insert or update or delete on public.contacts for each row execute function app.audit();
create trigger z_audit after insert or update or delete on public.activities for each row execute function app.audit();
create trigger z_audit after insert or update or delete on public.tasks for each row execute function app.audit();
create trigger z_audit after update or delete on public.profiles for each row execute function app.audit();

-- The CRM can't be left without an admin.
create function app.keep_an_admin() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.role = 'admin' and old.is_active and (tg_op = 'DELETE' or new.role <> 'admin' or not new.is_active)
     and not exists (select 1 from public.profiles p where p.id <> old.id and p.role = 'admin' and p.is_active) then
    raise exception 'The CRM needs at least one active admin' using errcode = '22023';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
create trigger b_keep_admin before update or delete on public.profiles for each row execute function app.keep_an_admin();

------------------------------------------------------------------ quick log: one all-or-nothing call
create function public.log_activity(
  p_company uuid, p_kind public.crm_activity_kind, p_summary text,
  p_direction public.crm_direction default 'outbound', p_contact uuid default null,
  p_occurred_at timestamptz default now(), p_next_step text default null, p_due date default null
) returns uuid language plpgsql security invoker set search_path = '' as $$
declare a uuid; t uuid; step text := nullif(btrim(p_next_step), '');
begin
  insert into public.activities (company_id, contact_id, kind, direction, occurred_at, summary, next_step)
    values (p_company, p_contact, p_kind, p_direction, p_occurred_at, btrim(p_summary), step) returning id into a;
  if step is not null and p_due is not null then
    insert into public.tasks (company_id, contact_id, title, due_on) values (p_company, p_contact, step, p_due) returning id into t;
    update public.companies set next_step_task_id = t where id = p_company;
  end if;
  return a;
end $$;

------------------------------------------------------------------ access rules
alter table public.profiles enable row level security;
alter table public.companies enable row level security;
alter table public.contacts enable row level security;
alter table public.activities enable row level security;
alter table public.tasks enable row level security;
alter table public.audit_log enable row level security;

revoke all on all tables in schema public from anon, authenticated;
grant select on public.profiles, public.audit_log to authenticated;
grant update (display_name, role, is_active) on public.profiles to authenticated;
grant select, insert, update, delete on public.companies, public.contacts, public.activities, public.tasks to authenticated;

create policy read on public.profiles for select to authenticated using (id = (select auth.uid()) or (select app.can_read()));
create policy admin_update on public.profiles for update to authenticated using ((select app.is_admin())) with check ((select app.is_admin()));
create policy read on public.audit_log for select to authenticated
  using ((select app.is_admin()) or (actor = (select auth.uid()) and (select app.can_read())));

do $$ declare t text; begin
  foreach t in array array['companies', 'contacts', 'activities', 'tasks'] loop
    -- Deleted rows stay readable here (hiding them would block the soft delete itself); the app filters them out.
    execute format('create policy read on public.%I for select to authenticated using ((select app.can_read()))', t);
    execute format('create policy add on public.%I for insert to authenticated with check ((select app.can_write()))', t);
    execute format('create policy edit on public.%I for update to authenticated using ((select app.can_write())) with check ((select app.can_write()))', t);
    execute format('create policy hard_delete on public.%I for delete to authenticated using ((select app.is_admin()))', t);
  end loop;
end $$;

revoke execute on all functions in schema app from public, anon, authenticated;
grant execute on function app.current_role(), app.can_read(), app.can_write(), app.is_admin(), app.via(), app.domain_of(text), app.ny_date(timestamptz) to authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.log_activity(uuid, public.crm_activity_kind, text, public.crm_direction, uuid, timestamptz, text, date) to authenticated;
