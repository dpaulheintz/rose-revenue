-- Checks every rule against the real database, then undoes itself. Any failure stops with a message.
begin;
insert into auth.users (id, email) values
 ('00000000-0000-4000-8000-000000000001','test-admin@example.test'),('00000000-0000-4000-8000-000000000002','test-viewer@example.test'),
 ('00000000-0000-4000-8000-000000000003','test-bot@example.test'),('00000000-0000-4000-8000-000000000004','test-off@example.test');
update public.profiles set is_active = true, role = 'admin' where id = '00000000-0000-4000-8000-000000000001';
-- Undone at the end like the rest: makes the test admin the only one, for the last-admin check.
update public.profiles set is_active = false where role = 'admin' and id <> '00000000-0000-4000-8000-000000000001';
update public.profiles set is_active = true where id = '00000000-0000-4000-8000-000000000002';
update public.profiles set is_active = true, role = 'agent' where id = '00000000-0000-4000-8000-000000000003';

create function pg_temp.be(n int) returns void language plpgsql as $$ begin
  perform set_config('request.jwt.claims', case when n = 0 then '' else json_build_object('sub', '00000000-0000-4000-8000-00000000000' || n, 'role', 'authenticated')::text end, true);
  perform set_config('role', case when n = 0 then 'anon' else 'authenticated' end, true); end $$;
create function pg_temp.ok(what text, good boolean) returns void language plpgsql as $$ begin
  if good is not true then raise exception 'FAILED: %', what; end if; end $$;
create function pg_temp.blocked(what text, q text) returns void language plpgsql as $$ declare n int; begin
  begin execute q; get diagnostics n = row_count; exception when others then return; end;
  if n > 0 then raise exception 'FAILED, was allowed: %', what; end if; end $$;
grant execute on all functions in schema pg_temp to anon, authenticated;

do $$
declare c uuid; c2 uuid; a uuid; b uuid; t uuid; t2 uuid; p uuid; r record; tbl text;
begin
  perform pg_temp.be(1);
  insert into public.companies (slug, name, website, via, last_touch_date) values ('zz-test', 'ZZ TEST', 'https://www.Example.test/x?y', 'seed', '2020-01-01') returning * into r; c := r.id;
  perform pg_temp.ok('domain is cleaned', r.domain = 'example.test');
  perform pg_temp.ok('browser cannot fake via or last touch', r.via = 'web' and r.last_touch_date is null);
  insert into public.companies (slug, name) values ('zz-test-2', 'ZZ TEST 2') returning id into c2;
  insert into public.contacts (company_id, full_name) values (c2, 'ZZ Person') returning id into p;
  perform pg_temp.blocked('contact from another company', format('select public.log_activity(%L, ''call'', ''x'', p_contact => %L)', c, p));

  a := public.log_activity(c, 'note', 'just a note');
  select * into r from public.companies where id = c;
  perform pg_temp.ok('a note does not move the stage or last touch', r.stage = 'lead' and r.last_touch_date is null);
  a := public.log_activity(c, 'call', 'they called', 'inbound', null, now() - interval '9 days');
  select * into r from public.companies where id = c;
  perform pg_temp.ok('inbound counts as a touch but leaves the stage', r.stage = 'lead' and r.last_touch_channel = 'call');
  b := public.log_activity(c, 'email', 'late night', 'outbound', null, '2026-11-02 03:30+00');
  a := public.log_activity(c, 'call', 'spoke', 'outbound', null, now() - interval '1 hour', 'Send quote', current_date + 1);
  select * into r from public.companies where id = c; t := r.next_step_task_id;
  perform pg_temp.ok('outbound call moves lead to contacted', r.stage = 'contacted');
  perform pg_temp.ok('next step and its task are linked', r.next_step = 'Send quote' and t is not null);
  update public.activities set deleted_at = now() where company_id = c and kind = 'call';
  select * into r from public.companies where id = c;
  perform pg_temp.ok('deleting activities recalculates, on the New York date', r.last_touch_date = '2026-11-01' and r.last_touch_channel = 'email');
  update public.activities set occurred_at = '2026-10-05 16:00+00' where id = b;
  perform pg_temp.ok('editing an activity recalculates', (select last_touch_date from public.companies where id = c) = '2026-10-05');
  update public.companies set last_touch_date = '2020-01-01' where id = c;
  perform pg_temp.ok('last touch cannot be typed over', (select last_touch_date from public.companies where id = c) = '2026-10-05');
  perform pg_temp.blocked('future activity', format('select public.log_activity(%L, ''call'', ''x'', p_occurred_at => now() + interval ''1 day'')', c));

  insert into public.tasks (company_id, title) values (c, 'Other') returning id into t2;
  update public.tasks set completed_at = now() where id = t2;
  perform pg_temp.ok('finishing another task keeps the next step', (select next_step from public.companies where id = c) = 'Send quote');
  update public.tasks set completed_at = now() where id = t;
  perform pg_temp.ok('finishing its own task clears it', (select next_step from public.companies where id = c) is null);
  update public.tasks set completed_at = null where id = t;
  update public.companies set next_step = 'Typed by hand', next_step_task_id = t where id = c;
  update public.companies set next_step = 'Typed again' where id = c;
  update public.tasks set completed_at = now() where id = t;
  perform pg_temp.ok('a typed next step survives', (select next_step from public.companies where id = c) = 'Typed again');
  perform pg_temp.blocked('removing the last admin', 'update public.profiles set role = ''viewer'' where id = ''00000000-0000-4000-8000-000000000001''');

  foreach tbl in array array['companies','contacts','activities','tasks','profiles','audit_log'] loop
    perform pg_temp.be(0);
    perform pg_temp.blocked('anon reads ' || tbl, 'select * from public.' || tbl);
    perform pg_temp.be(4);
    perform pg_temp.blocked('switched-off user reads ' || tbl, 'select * from public.' || tbl || case tbl when 'profiles' then ' where id <> auth.uid()' else '' end);
  end loop;
  perform pg_temp.blocked('switched-off user promotes themselves', 'update public.profiles set is_active = true, role = ''admin''');

  perform pg_temp.be(2);
  perform pg_temp.ok('viewer can read', (select count(*) from public.companies where id = c) = 1);
  perform pg_temp.blocked('viewer adds', 'insert into public.companies (slug, name) values (''zz-v'', ''v'')');
  perform pg_temp.blocked('viewer edits', format('update public.companies set name = ''x'' where id = %L', c));
  perform pg_temp.blocked('viewer logs', format('select public.log_activity(%L, ''call'', ''x'')', c));
  perform pg_temp.blocked('viewer deletes', format('delete from public.companies where id = %L', c));
  perform pg_temp.blocked('viewer reads the audit log', 'select * from public.audit_log');

  perform pg_temp.be(3);
  update public.companies set notes = 'by bot' where id = c2;
  perform pg_temp.ok('bot changes are marked api', (select via from public.audit_log where row_id = c2 and actor = auth.uid()) = 'api');
  update public.companies set deleted_at = now() where id = c2;
  perform pg_temp.ok('bot can soft delete', (select deleted_by from public.companies where id = c2) = auth.uid());
  update public.companies set deleted_at = null where id = c2;
  perform pg_temp.ok('bot can restore', (select deleted_at from public.companies where id = c2) is null);
  update public.companies set deleted_at = now() where id = c2;
  perform pg_temp.blocked('bot makes a key', 'insert into public.agent_keys (name, hint, key_hash) values (''x'', ''x'', repeat(''a'', 64))');
  perform pg_temp.blocked('bot reads keys', 'select id from public.agent_keys');
  perform pg_temp.blocked('bot changes users', 'update public.profiles set role = ''admin''');
  perform pg_temp.blocked('bot writes the audit log', 'delete from public.audit_log');

  perform pg_temp.be(1);
  update public.companies set deleted_at = null where id = c2;
  perform pg_temp.ok('admin can restore', (select deleted_at from public.companies where id = c2) is null);
  perform pg_temp.blocked('admin edits the audit log', 'update public.audit_log set action = ''x''');
end $$;
reset role;
select 'ALL RULES PASS' as result;
rollback;
