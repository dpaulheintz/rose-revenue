-- Grok Bot's way in. One public function takes the bot's key, becomes the bot's own user
-- for that one transaction, and does one thing. No service-role key is involved, and
-- access rules and the audit log apply exactly as they do for a person.

------------------------------------------------------------------ the bot has full control of records
-- Owner's decision, Dec 30 2026: restore and permanent delete too. Users and keys stay admin-only.
create function app.full_control() returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(app.current_role() in ('admin', 'agent'), false)
$$;
grant execute on function app.full_control() to authenticated;

create or replace function app.stamp() returns trigger language plpgsql set search_path = '' as $$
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
  if old.deleted_at is not null and (select auth.uid()) is not null and not app.full_control() then
    raise exception '%', admin_only using errcode = '42501';
  end if;
  if new.deleted_at is null then new.deleted_by := null;
  elsif old.deleted_at is null then new.deleted_at := now(); new.deleted_by := (select auth.uid());
  else new.deleted_at := old.deleted_at; new.deleted_by := old.deleted_by; end if;
  new.updated_at := now();
  return new;
end $$;

do $$ declare t text; begin
  foreach t in array array['companies', 'contacts', 'activities', 'tasks'] loop
    execute format('alter policy hard_delete on public.%I using ((select app.full_control()))', t);
  end loop;
end $$;
alter policy read on public.audit_log using ((select app.full_control()) or (actor = (select auth.uid()) and (select app.can_read())));

------------------------------------------------------------------ the bot's user: no email, no password, so nobody can sign in as it
insert into auth.users (instance_id, id, aud, role, raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change, email_change_token_new, email_change_token_current, phone_change, phone_change_token, reauthentication_token)
  values ('00000000-0000-0000-0000-000000000000', '6b0b0b07-0000-4000-8000-000000000001', 'authenticated', 'authenticated', '{"provider":"agent"}', '{}', now(), now(),
    '', '', '', '', '', '', '', '')
  on conflict do nothing;
insert into public.profiles (id) values ('6b0b0b07-0000-4000-8000-000000000001') on conflict do nothing;
update public.profiles set role = 'agent', is_active = true, display_name = 'Grok Bot' where id = '6b0b0b07-0000-4000-8000-000000000001';

------------------------------------------------------------------ keys: only a fingerprint is stored
create table public.agent_keys (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null default '6b0b0b07-0000-4000-8000-000000000001' references public.profiles (id) on delete cascade,
  name text not null check (btrim(name) <> '' and length(name) <= 80),
  hint text not null check (length(hint) <= 8),
  key_hash text not null unique check (key_hash ~ '^[0-9a-f]{64}$'),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  last_used_at timestamptz, revoked_at timestamptz,
  window_start timestamptz not null default now(), window_count int not null default 0
);
create index on public.agent_keys (profile_id);
create index on public.agent_keys (created_by);
alter table public.agent_keys enable row level security;
revoke all on public.agent_keys from anon, authenticated;
grant select (id, name, hint, created_at, last_used_at, revoked_at), insert (name, hint, key_hash), update (revoked_at) on public.agent_keys to authenticated;
create policy read on public.agent_keys for select to authenticated using ((select app.is_admin()));
create policy add on public.agent_keys for insert to authenticated with check ((select app.is_admin()));
create policy revoke_key on public.agent_keys for update to authenticated using ((select app.is_admin())) with check ((select app.is_admin()));

create function app.key_rules() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then new.created_by := (select auth.uid()); return new; end if;
  -- Switched off means off for good.
  if old.revoked_at is not null then new.revoked_at := old.revoked_at; elsif new.revoked_at is not null then new.revoked_at := now(); end if;
  return new;
end $$;
create trigger b_rules before insert or update on public.agent_keys for each row execute function app.key_rules();
create trigger z_audit after insert or delete or update of revoked_at on public.agent_keys for each row execute function app.audit();

-- What was answered, so a retried request isn't done twice.
create table app.agent_requests (
  key_id uuid not null references public.agent_keys (id) on delete cascade,
  idempotency_key text not null, fingerprint text not null, answer jsonb not null,
  created_at timestamptz not null default now(),
  primary key (key_id, idempotency_key)
);
alter table app.agent_requests enable row level security;

-- The one place a key is looked up. Locking its row makes one key's requests take turns.
create function app.agent_login(p_key text) returns table (status int, agent uuid, key_id uuid)
language plpgsql security definer set search_path = '' as $$
declare k public.agent_keys; per_minute constant int := 300;
begin
  select a.* into k from public.agent_keys a join public.profiles p on p.id = a.profile_id
    where a.key_hash = encode(sha256(convert_to(coalesce(p_key, ''), 'UTF8')), 'hex') and a.revoked_at is null and p.is_active and p.role = 'agent'
    for update of a;
  if not found then return query select 401, null::uuid, null::uuid; return; end if;
  if k.window_start < now() - interval '1 minute' then k.window_start := now(); k.window_count := 0; end if;
  update public.agent_keys a set last_used_at = now(), window_start = k.window_start, window_count = k.window_count + 1 where a.id = k.id;
  return query select case when k.window_count >= per_minute then 429 else 200 end, k.profile_id, k.id;
end $$;

create function app.agent_recall(p_key_id uuid, p_idem text) returns table (fingerprint text, answer jsonb)
language sql stable security definer set search_path = '' as $$
  select r.fingerprint, r.answer from app.agent_requests r join public.agent_keys k on k.id = r.key_id
    where r.key_id = p_key_id and r.idempotency_key = p_idem and k.profile_id = (select auth.uid()) and r.created_at > now() - interval '7 days'
$$;
create function app.agent_remember(p_key_id uuid, p_idem text, p_fingerprint text, p_answer jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.agent_keys k where k.id = p_key_id and k.profile_id = (select auth.uid())) then return; end if;
  delete from app.agent_requests r where r.key_id = p_key_id and r.created_at <= now() - interval '7 days';
  insert into app.agent_requests values (p_key_id, p_idem, p_fingerprint, p_answer) on conflict do nothing;
end $$;

------------------------------------------------------------------ reading what the bot sent
create function app.arg(a jsonb, k text, max int default 300) returns text language plpgsql immutable set search_path = '' as $$
declare v text;
begin
  if jsonb_typeof(a -> k) in ('object', 'array') then raise exception '"%" should be plain text', k using errcode = '22023'; end if;
  v := nullif(btrim(a ->> k), '');
  if length(v) > max then raise exception '"%" is too long (limit % characters)', k, max using errcode = '22023'; end if;
  return v;
end $$;
create function app.only(a jsonb, variadic allowed text[]) returns void language plpgsql immutable set search_path = '' as $$
declare extra text;
begin
  select string_agg(k, ', ') into extra from jsonb_object_keys(a) k where k <> all (allowed);
  if extra is not null then raise exception 'Unknown field: %. Allowed: %', extra, array_to_string(allowed, ', ') using errcode = '22023'; end if;
end $$;
create function app.arg_tags(a jsonb) returns text[] language plpgsql immutable set search_path = '' as $$
begin
  if coalesce(jsonb_typeof(a -> 'tags'), 'null') = 'null' then return '{}'; end if;
  if jsonb_typeof(a -> 'tags') <> 'array' then raise exception '"tags" should be a list, like ["trades"]' using errcode = '22023'; end if;
  return coalesce((select array_agg(distinct lower(btrim(t))) from jsonb_array_elements_text(a -> 'tags') t where btrim(t) <> ''), '{}');
end $$;
-- A time without an offset means New York time.
create function app.arg_time(a jsonb, k text) returns timestamptz language plpgsql stable set search_path = '' as $$
declare v text := app.arg(a, k, 40);
begin
  if v is null then return null; end if;
  if v ~* '\d{2}:\d{2}.*(z|[+-]\d{2}(:?\d{2})?)$' then return v::timestamptz; end if;
  return v::timestamp at time zone 'America/New_York';
end $$;
create function app.arg_email(a jsonb) returns text language plpgsql immutable set search_path = '' as $$
declare v text := app.arg(a, 'email');
begin
  if v !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then raise exception 'That email address doesn''t look right' using errcode = '22023'; end if;
  return v;
end $$;

-- An id, a slug, a website, or an exact name. Never guesses between two.
create function app.find_company(ref text, with_deleted boolean default false) returns uuid language plpgsql stable set search_path = '' as $$
declare ids uuid[]; r text := btrim(coalesce(ref, ''));
begin
  if r = '' then raise exception 'Say which company: an id, slug, website or exact name' using errcode = '22023'; end if;
  select array_agg(id) into ids from public.companies where (id::text = lower(r) or slug = lower(r)) and (with_deleted or deleted_at is null);
  if ids is null and r ~ '\.' and r !~ '\s' then
    select array_agg(id) into ids from public.companies where domain = app.domain_of(r) and deleted_at is null;
  end if;
  if ids is null then select array_agg(id) into ids from public.companies where lower(name) = lower(r) and deleted_at is null; end if;
  if ids is null then raise exception 'No company matches "%"', left(r, 100) using errcode = 'CR404'; end if;
  if cardinality(ids) > 1 then
    raise exception 'More than one company matches "%". Use an id or slug.', left(r, 100) using errcode = 'CR409',
      detail = (select jsonb_agg(jsonb_build_object('id', id, 'slug', slug, 'name', name)) from public.companies where id = any (ids))::text;
  end if;
  return ids[1];
end $$;

------------------------------------------------------------------ what the bot gets back
create function app.show(r jsonb) returns jsonb language sql immutable set search_path = '' as $$
  select r - array['created_by', 'deleted_by', 'domain', 'next_step_task_id', 'stage_changed_at', 'counts_as_touch', 'completed_by', 'via']
    - case when r ->> 'deleted_at' is null then 'deleted_at' else '' end
    || case when r ->> 'via' = 'form' then '{"unverified_public_input": true}'::jsonb else '{}'::jsonb end
    || case when r ? 'email_status' and r ->> 'email' is not null then jsonb_build_object('email_trust',
         case when lower(btrim(r ->> 'email_status')) ~ '^(verified|sent)' then 'ok' when lower(btrim(r ->> 'email_status')) ~ '^bounced' then 'bounced' else 'unverified' end) else '{}'::jsonb end
$$;
create function app.show_card(c public.companies) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('id', c.id, 'slug', c.slug, 'name', c.name, 'stage', c.stage, 'warmth', c.warmth, 'industry', c.industry, 'website', c.website, 'city', c.city,
    'last_touch_date', c.last_touch_date, 'last_touch_channel', c.last_touch_channel, 'next_step', c.next_step, 'tags', c.tags, 'updated_at', c.updated_at)
    || case when c.via = 'form' then '{"unverified_public_input": true}'::jsonb else '{}'::jsonb end
$$;
create function app.show_company(cid uuid) returns jsonb language sql stable set search_path = '' as $$
  select app.show(to_jsonb(c)) || jsonb_build_object(
    'contacts', coalesce((select jsonb_agg(app.show(to_jsonb(k)) order by k.is_decision_maker desc, k.full_name) from public.contacts k where k.company_id = c.id and k.deleted_at is null), '[]'),
    'open_tasks', coalesce((select jsonb_agg(app.show(to_jsonb(t)) order by t.due_on, t.created_at) from public.tasks t where t.company_id = c.id and t.deleted_at is null and t.completed_at is null), '[]'),
    'activities', coalesce((select jsonb_agg(app.show(to_jsonb(a)) order by a.occurred_at desc) from
      (select * from public.activities x where x.company_id = c.id and x.deleted_at is null order by x.occurred_at desc limit 50) a), '[]'))
  from public.companies c where c.id = cid
$$;
create function app.show_task(t public.tasks) returns jsonb language sql stable set search_path = '' as $$
  select app.show(to_jsonb(t)) || jsonb_build_object('company', (select jsonb_build_object('slug', c.slug, 'name', c.name) from public.companies c where c.id = t.company_id))
$$;

------------------------------------------------------------------ the work itself, run as the bot's user
create function app.add_contact(cid uuid, a jsonb) returns public.contacts language plpgsql set search_path = '' as $$
declare r public.contacts;
begin
  if jsonb_typeof(a) <> 'object' then raise exception 'Each contact should look like {"full_name": "..."}' using errcode = '22023'; end if;
  perform app.only(a, 'full_name', 'role', 'email', 'email_status', 'phone', 'is_decision_maker', 'notes');
  if app.arg(a, 'full_name') is null then raise exception 'A contact needs "full_name"' using errcode = '22023'; end if;
  insert into public.contacts (company_id, full_name, role, email, email_status, phone, is_decision_maker, notes)
    values (cid, app.arg(a, 'full_name', 200), app.arg(a, 'role'), app.arg_email(a), app.arg(a, 'email_status'), app.arg(a, 'phone'),
      coalesce((a ->> 'is_decision_maker')::boolean, false), app.arg(a, 'notes', 10000)) returning * into r;
  return r;
end $$;

create function app.agent_run(act text, a jsonb) returns jsonb language plpgsql set search_path = '' as $$
declare
  c public.companies; k public.contacts; v public.activities; t public.tasks;
  cid uuid; rid uuid; tid uuid; n int; tbl text; base text; s text; q text; item jsonb; found jsonb;
  today date := app.ny_date(now());
  lim int := least(greatest(coalesce((a ->> 'limit')::int, 50), 1), 200); skip int := greatest(coalesce((a ->> 'offset')::int, 0), 0);
begin
  case act
  when 'me' then
    return jsonb_build_object('status', 200, 'body', jsonb_build_object('you_are', (select display_name from public.profiles where id = (select auth.uid())), 'today', today,
      'companies', (select count(*) from public.companies where deleted_at is null), 'open_tasks', (select count(*) from public.tasks where completed_at is null and deleted_at is null)));

  when 'today' then
    perform app.only(a, variadic '{}'::text[]);
    return jsonb_build_object('status', 200, 'body', jsonb_build_object('today', today,
      'new_website_leads', coalesce((select jsonb_agg(app.show_card(x) order by x.created_at desc) from public.companies x where x.via = 'form' and x.stage = 'lead' and x.deleted_at is null), '[]'),
      'tasks_due_this_week', coalesce((select jsonb_agg(app.show_task(x) order by x.due_on, x.created_at) from public.tasks x left join public.companies p on p.id = x.company_id
        where x.completed_at is null and x.deleted_at is null and p.deleted_at is null and x.due_on <= today + 7), '[]'),
      'they_answered_your_move', coalesce((select jsonb_agg(app.show_card(x) order by x.last_touch_date nulls first) from public.companies x where x.stage in ('replied', 'meeting', 'proposal') and x.deleted_at is null), '[]'),
      'gone_quiet_two_weeks', coalesce((select jsonb_agg(app.show_card(x) order by x.last_touch_date) from public.companies x where x.stage = 'contacted' and x.last_touch_date <= today - 14 and x.deleted_at is null), '[]')));

  when 'companies.list' then
    perform app.only(a, 'q', 'stage', 'tag', 'warmth', 'quiet_days', 'updated_since', 'limit', 'offset');
    q := '%' || replace(replace(replace(app.arg(a, 'q'), '\', '\\'), '%', '\%'), '_', '\_') || '%';
    select count(*), jsonb_agg(app.show_card(x.co) order by lower((x.co).name)) filter (where x.rn > skip and x.rn <= skip + lim) into n, found from (
      select co, row_number() over (order by lower(co.name), co.id) rn from public.companies co
      where co.deleted_at is null
        and (q is null or co.name ilike q or co.owner_name ilike q or co.industry ilike q or co.city ilike q or co.website ilike q or co.notes ilike q
          or exists (select 1 from public.contacts p where p.company_id = co.id and p.deleted_at is null and (p.full_name ilike q or p.email ilike q or p.phone ilike q)))
        and (app.arg(a, 'stage') is null or co.stage = app.arg(a, 'stage')::public.crm_stage)
        and (app.arg(a, 'warmth') is null or co.warmth = app.arg(a, 'warmth')::public.crm_warmth)
        and (app.arg(a, 'tag') is null or lower(app.arg(a, 'tag')) = any (co.tags))
        and (app.arg(a, 'quiet_days') is null or co.last_touch_date is null or co.last_touch_date <= today - app.arg(a, 'quiet_days')::int)
        and (app.arg(a, 'updated_since') is null or co.updated_at >= app.arg_time(a, 'updated_since'))) x;
    return jsonb_build_object('status', 200, 'body', jsonb_build_object('total', n, 'limit', lim, 'offset', skip, 'companies', coalesce(found, '[]')));

  when 'companies.get' then
    return jsonb_build_object('status', 200, 'body', app.show_company(app.find_company(a ->> 'company')));

  when 'companies.create' then
    perform app.only(a, 'name', 'company_type', 'industry', 'size_notes', 'website', 'address', 'city', 'state', 'owner_name', 'warmth', 'stage', 'next_step', 'source', 'tags', 'notes', 'contacts', 'allow_duplicate');
    s := app.arg(a, 'name', 200);
    if s is null then raise exception 'A company needs "name"' using errcode = '22023'; end if;
    if coalesce(jsonb_typeof(a -> 'contacts'), 'null') not in ('array', 'null') then raise exception '"contacts" should be a list' using errcode = '22023'; end if;
    if not coalesce((a ->> 'allow_duplicate')::boolean, false) then
      select jsonb_agg(jsonb_build_object('id', x.id, 'slug', x.slug, 'name', x.name)) into found from public.companies x
        where x.deleted_at is null and (lower(x.name) = lower(s) or x.domain = app.domain_of(app.arg(a, 'website')));
      if found is not null then
        raise exception 'This company may already be here. Update that one, or send "allow_duplicate": true.' using errcode = 'CR409', detail = found::text;
      end if;
    end if;
    base := coalesce(nullif(btrim(left(btrim(regexp_replace(lower(s), '[^a-z0-9]+', '-', 'g'), '-'), 60), '-'), ''), 'company');
    q := base; n := 1;
    while exists (select 1 from public.companies x where x.slug = q) loop n := n + 1; q := base || '-' || n; end loop;
    insert into public.companies (slug, name, company_type, industry, size_notes, website, address, city, state, owner_name, warmth, stage, next_step, source, tags, notes)
      values (q, s, coalesce(app.arg(a, 'company_type'), 'Prospect'), app.arg(a, 'industry'), app.arg(a, 'size_notes', 500), app.arg(a, 'website'), app.arg(a, 'address'), app.arg(a, 'city'), app.arg(a, 'state', 30),
        app.arg(a, 'owner_name'), coalesce(app.arg(a, 'warmth'), 'cold')::public.crm_warmth, coalesce(app.arg(a, 'stage'), 'lead')::public.crm_stage, app.arg(a, 'next_step', 500),
        coalesce(app.arg(a, 'source', 500), 'Grok Bot'), app.arg_tags(a), app.arg(a, 'notes', 10000)) returning id into cid;
    if jsonb_typeof(a -> 'contacts') = 'array' then
      for item in select * from jsonb_array_elements(a -> 'contacts') loop perform app.add_contact(cid, item); end loop;
    end if;
    return jsonb_build_object('status', 201, 'body', app.show_company(cid));

  when 'companies.update' then
    perform app.only(a, 'company', 'name', 'company_type', 'industry', 'size_notes', 'website', 'address', 'city', 'state', 'owner_name', 'warmth', 'stage', 'next_step', 'source', 'tags', 'notes');
    cid := app.find_company(a ->> 'company');
    if a ? 'name' and app.arg(a, 'name') is null then raise exception '"name" can''t be empty' using errcode = '22023'; end if;
    -- Only what was sent changes.
    update public.companies x set
      name = case when a ? 'name' then app.arg(a, 'name', 200) else x.name end,
      company_type = case when a ? 'company_type' then app.arg(a, 'company_type') else x.company_type end,
      industry = case when a ? 'industry' then app.arg(a, 'industry') else x.industry end,
      size_notes = case when a ? 'size_notes' then app.arg(a, 'size_notes', 500) else x.size_notes end,
      website = case when a ? 'website' then app.arg(a, 'website') else x.website end,
      address = case when a ? 'address' then app.arg(a, 'address') else x.address end,
      city = case when a ? 'city' then app.arg(a, 'city') else x.city end,
      state = case when a ? 'state' then app.arg(a, 'state', 30) else x.state end,
      owner_name = case when a ? 'owner_name' then app.arg(a, 'owner_name') else x.owner_name end,
      warmth = case when a ? 'warmth' then app.arg(a, 'warmth')::public.crm_warmth else x.warmth end,
      stage = case when a ? 'stage' then app.arg(a, 'stage')::public.crm_stage else x.stage end,
      next_step = case when a ? 'next_step' then app.arg(a, 'next_step', 500) else x.next_step end,
      source = case when a ? 'source' then app.arg(a, 'source', 500) else x.source end,
      tags = case when a ? 'tags' then app.arg_tags(a) else x.tags end,
      notes = case when a ? 'notes' then app.arg(a, 'notes', 10000) else x.notes end
      where x.id = cid;
    return jsonb_build_object('status', 200, 'body', app.show_company(cid));

  when 'contacts.create' then
    cid := app.find_company(a ->> 'company');
    k := app.add_contact(cid, a - 'company');
    return jsonb_build_object('status', 201, 'body', app.show(to_jsonb(k)));

  when 'contacts.update' then
    perform app.only(a, 'id', 'full_name', 'role', 'email', 'email_status', 'phone', 'is_decision_maker', 'notes');
    if a ? 'full_name' and app.arg(a, 'full_name') is null then raise exception '"full_name" can''t be empty' using errcode = '22023'; end if;
    update public.contacts x set
      full_name = case when a ? 'full_name' then app.arg(a, 'full_name', 200) else x.full_name end,
      role = case when a ? 'role' then app.arg(a, 'role') else x.role end,
      email = case when a ? 'email' then app.arg_email(a) else x.email end,
      -- A new address hasn't been checked yet, whatever the old one was.
      email_status = case when a ? 'email_status' then app.arg(a, 'email_status') when a ? 'email' and app.arg_email(a) is distinct from x.email then null else x.email_status end,
      phone = case when a ? 'phone' then app.arg(a, 'phone') else x.phone end,
      is_decision_maker = case when a ? 'is_decision_maker' then coalesce((a ->> 'is_decision_maker')::boolean, false) else x.is_decision_maker end,
      notes = case when a ? 'notes' then app.arg(a, 'notes', 10000) else x.notes end
      where x.id = (a ->> 'id')::uuid and x.deleted_at is null returning * into k;
    if k.id is null then raise exception 'No contact with that id' using errcode = 'CR404'; end if;
    return jsonb_build_object('status', 200, 'body', app.show(to_jsonb(k)));

  when 'activities.create' then
    perform app.only(a, 'company', 'kind', 'summary', 'direction', 'contact', 'occurred_at', 'next_step', 'due_on', 'external_id');
    s := btrim(app.arg(a, 'external_id', 500), '<> ');
    if s is not null then
      select * into v from public.activities where external_id = s;
      if v.id is not null then return jsonb_build_object('status', 200, 'body', app.show(to_jsonb(v)) || '{"already_logged": true}'); end if;
    end if;
    cid := app.find_company(a ->> 'company');
    if app.arg(a, 'kind') is null or app.arg(a, 'summary', 10000) is null then raise exception 'An activity needs "kind" and "summary"' using errcode = '22023'; end if;
    if app.arg(a, 'due_on') is not null and app.arg(a, 'next_step') is null then raise exception '"due_on" needs a "next_step" to go with it' using errcode = '22023'; end if;
    if app.arg(a, 'contact') is not null then
      select id into rid from public.contacts x where x.company_id = cid and x.deleted_at is null and (x.id::text = lower(app.arg(a, 'contact')) or lower(x.email) = lower(app.arg(a, 'contact')) or lower(x.full_name) = lower(app.arg(a, 'contact'))) order by x.created_at limit 1;
      if rid is null then raise exception 'That company has no contact matching "%"', app.arg(a, 'contact') using errcode = 'CR404'; end if;
    end if;
    insert into public.activities (company_id, contact_id, kind, direction, occurred_at, summary, next_step, external_id)
      values (cid, rid, app.arg(a, 'kind')::public.crm_activity_kind, coalesce(app.arg(a, 'direction'), 'outbound')::public.crm_direction, coalesce(app.arg_time(a, 'occurred_at'), now()), app.arg(a, 'summary', 10000), app.arg(a, 'next_step'), s)
      on conflict (external_id) do nothing returning * into v;
    if v.id is null then
      select * into v from public.activities where external_id = s;
      return jsonb_build_object('status', 200, 'body', app.show(to_jsonb(v)) || '{"already_logged": true}');
    end if;
    if app.arg(a, 'due_on') is not null then
      insert into public.tasks (company_id, contact_id, title, due_on) values (cid, rid, app.arg(a, 'next_step'), app.arg(a, 'due_on')::date) returning id into tid;
      update public.companies set next_step_task_id = tid where id = cid;
    end if;
    select * into c from public.companies where id = cid;
    return jsonb_build_object('status', 201, 'body', app.show(to_jsonb(v)) || jsonb_build_object('company', app.show_card(c), 'task_id', tid));

  when 'activities.update' then
    perform app.only(a, 'id', 'kind', 'summary', 'direction', 'occurred_at');
    update public.activities x set
      kind = case when a ? 'kind' then app.arg(a, 'kind')::public.crm_activity_kind else x.kind end,
      summary = case when a ? 'summary' then coalesce(app.arg(a, 'summary', 10000), '') else x.summary end,
      direction = case when a ? 'direction' then app.arg(a, 'direction')::public.crm_direction else x.direction end,
      occurred_at = coalesce(app.arg_time(a, 'occurred_at'), x.occurred_at)
      where x.id = (a ->> 'id')::uuid and x.deleted_at is null returning * into v;
    if v.id is null then raise exception 'No activity with that id' using errcode = 'CR404'; end if;
    return jsonb_build_object('status', 200, 'body', app.show(to_jsonb(v)));

  when 'tasks.list' then
    perform app.only(a, 'company', 'due_by', 'done', 'limit', 'offset');
    if app.arg(a, 'company') is not null then cid := app.find_company(a ->> 'company'); end if;
    select jsonb_agg(app.show_task(x.tk) order by x.rn) into found from (
      select tk, row_number() over (order by tk.due_on nulls last, tk.created_at) rn from public.tasks tk left join public.companies p on p.id = tk.company_id
      where tk.deleted_at is null and p.deleted_at is null and (cid is null or tk.company_id = cid)
        and (tk.completed_at is not null) = coalesce((a ->> 'done')::boolean, false)
        and (app.arg(a, 'due_by') is null or tk.due_on <= app.arg(a, 'due_by')::date)
      order by tk.due_on nulls last, tk.created_at limit lim offset skip) x;
    return jsonb_build_object('status', 200, 'body', jsonb_build_object('limit', lim, 'offset', skip, 'tasks', coalesce(found, '[]')));

  when 'tasks.create' then
    perform app.only(a, 'title', 'company', 'due_on');
    if app.arg(a, 'title') is null then raise exception 'A task needs "title"' using errcode = '22023'; end if;
    if app.arg(a, 'company') is not null then cid := app.find_company(a ->> 'company'); end if;
    insert into public.tasks (title, company_id, due_on) values (app.arg(a, 'title', 500), cid, app.arg(a, 'due_on')::date) returning * into t;
    return jsonb_build_object('status', 201, 'body', app.show_task(t));

  when 'tasks.update' then
    perform app.only(a, 'id', 'title', 'due_on', 'done');
    update public.tasks x set
      title = case when a ? 'title' then coalesce(app.arg(a, 'title', 500), '') else x.title end,
      due_on = case when a ? 'due_on' then app.arg(a, 'due_on')::date else x.due_on end,
      completed_at = case when not a ? 'done' then x.completed_at when (a ->> 'done')::boolean then coalesce(x.completed_at, now()) else null end
      where x.id = (a ->> 'id')::uuid and x.deleted_at is null returning * into t;
    if t.id is null then raise exception 'No task with that id' using errcode = 'CR404'; end if;
    return jsonb_build_object('status', 200, 'body', app.show_task(t));

  when 'delete', 'restore' then
    tbl := a ->> 'table';
    if tbl is null or tbl not in ('companies', 'contacts', 'activities', 'tasks') then raise exception 'Unknown kind of record' using errcode = 'CR404'; end if;
    perform app.only(a, 'table', 'id', 'permanent');
    if act = 'delete' and coalesce((a ->> 'permanent')::boolean, false) then
      rid := case when tbl = 'companies' then app.find_company(a ->> 'id', true) else (a ->> 'id')::uuid end;
      execute format('delete from public.%I where id = $1', tbl) using rid; s := 'permanently_deleted';
    elsif act = 'delete' then
      rid := case when tbl = 'companies' then app.find_company(a ->> 'id') else (a ->> 'id')::uuid end;
      execute format('update public.%I set deleted_at = now() where id = $1 and deleted_at is null', tbl) using rid; s := 'deleted';
    else
      rid := case when tbl = 'companies' then app.find_company(a ->> 'id', true) else (a ->> 'id')::uuid end;
      execute format('update public.%I set deleted_at = null where id = $1 and deleted_at is not null', tbl) using rid; s := 'restored';
    end if;
    get diagnostics n = row_count;
    if n = 0 then raise exception 'Nothing to % with that id', act using errcode = 'CR404'; end if;
    return jsonb_build_object('status', 200, 'body', jsonb_build_object('id', rid, 'result', s));

  when 'deleted' then
    perform app.only(a, 'limit');
    select jsonb_agg(jsonb_build_object('type', x.type, 'id', x.id, 'label', left(x.label, 120), 'deleted_at', x.deleted_at) order by x.deleted_at desc) into found from (
      select * from (select 'companies' type, id, name label, deleted_at from public.companies union all select 'contacts', id, full_name, deleted_at from public.contacts
        union all select 'activities', id, summary, deleted_at from public.activities union all select 'tasks', id, title, deleted_at from public.tasks) u
      where u.deleted_at is not null order by u.deleted_at desc limit lim) x;
    return jsonb_build_object('status', 200, 'body', jsonb_build_object('deleted', coalesce(found, '[]')));

  when 'history' then
    perform app.only(a, 'id', 'limit');
    select jsonb_agg(jsonb_build_object('at', x.at, 'by', coalesce((select p.display_name from public.profiles p where p.id = x.actor), x.via), 'action', x.action, 'type', x.table_name, 'id', x.row_id, 'changes', x.changes) order by x.id desc) into found
      from (select * from public.audit_log l where l.table_name in ('companies', 'contacts', 'activities', 'tasks') and (app.arg(a, 'id') is null or l.row_id = app.arg(a, 'id')::uuid) order by l.id desc limit lim) x;
    return jsonb_build_object('status', 200, 'body', jsonb_build_object('history', coalesce(found, '[]')));
  else
    raise exception 'No such address. See /api/agent/docs' using errcode = 'CR404';
  end case;
end $$;

------------------------------------------------------------------ the front door
create function public.agent_api(p_key text, p_action text, p_args jsonb default '{}', p_idempotency text default null) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare who record; past record; mark text; answer jsonb; code text; msg text; det text; st int;
begin
  -- Drop to the ordinary signed-in role first, as nobody, then become the key's owner. Both end with this transaction.
  perform set_config('request.jwt.claim.sub', '', true), set_config('request.jwt.claims', '', true), set_config('role', 'authenticated', true);
  select * into who from app.agent_login(p_key);
  if who.status = 401 then return '{"status": 401, "body": {"error": "That key is missing, wrong or switched off."}}'; end if;
  if who.status = 429 then return '{"status": 429, "body": {"error": "Too many requests. Wait a minute."}}'; end if;
  perform set_config('request.jwt.claims', jsonb_build_object('sub', who.agent, 'role', 'authenticated')::text, true), set_config('app.via', 'api', true);

  if p_idempotency is not null then
    if length(p_idempotency) not between 1 and 200 then return '{"status": 400, "body": {"error": "Idempotency-Key should be 1 to 200 characters."}}'; end if;
    mark := md5(p_action || p_args::text);
    select * into past from app.agent_recall(who.key_id, p_idempotency);
    if past.answer is not null then
      if past.fingerprint <> mark then return '{"status": 422, "body": {"error": "That Idempotency-Key was already used for a different request."}}'; end if;
      return past.answer || '{"replayed": true}';
    end if;
  end if;

  begin
    answer := app.agent_run(p_action, coalesce(p_args, '{}'));
  exception when others then
    -- Everything the request did is undone here, so it's all or nothing.
    get stacked diagnostics code = returned_sqlstate, msg = message_text, det = pg_exception_detail;
    st := case when code = 'CR404' then 404 when code in ('CR409', '23505') then 409 when code = '42501' then 403
      when code in ('22023', '22P02', '22007', '22008', '22003', '23514', '23502') then 400 else 500 end;
    if st = 500 then raise warning 'agent_api % failed: % %', p_action, code, msg; msg := 'Something went wrong here. Try again.'; end if;
    if code = '23514' then msg := 'A required field is empty or too long.'; elsif code = '23505' then msg := 'That already exists.'; end if;
    return jsonb_build_object('status', st, 'body', jsonb_build_object('error', msg) || case when code = 'CR409' then jsonb_build_object('matches', det::jsonb) else '{}'::jsonb end);
  end;
  if p_idempotency is not null then perform app.agent_remember(who.key_id, p_idempotency, mark, answer); end if;
  return answer;
end $$;

do $$ declare f text; begin
  foreach f in array array['agent_login(text)', 'agent_recall(uuid, text)', 'agent_remember(uuid, text, text, jsonb)', 'arg(jsonb, text, int)', 'only(jsonb, text[])', 'arg_tags(jsonb)', 'arg_time(jsonb, text)',
    'arg_email(jsonb)', 'find_company(text, boolean)', 'show(jsonb)', 'show_card(public.companies)', 'show_company(uuid)', 'show_task(public.tasks)', 'add_contact(uuid, jsonb)', 'agent_run(text, jsonb)'] loop
    execute format('revoke execute on function app.%s from public, anon', f);
    execute format('grant execute on function app.%s to authenticated', f);
  end loop;
end $$;
revoke execute on function app.key_rules() from public, anon, authenticated;
revoke execute on function public.agent_api(text, text, jsonb, text) from public;
grant execute on function public.agent_api(text, text, jsonb, text) to anon, authenticated;
