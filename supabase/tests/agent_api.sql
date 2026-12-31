-- Grok Bot's API, checked against the real database, then undone.
begin;
insert into auth.users (id, email) values ('00000000-0000-4000-8000-000000000001', 'test-admin@example.test'), ('00000000-0000-4000-8000-000000000002', 'test-viewer@example.test');
update public.profiles set is_active = true, role = 'admin' where id = '00000000-0000-4000-8000-000000000001';
update public.profiles set is_active = true where id = '00000000-0000-4000-8000-000000000002';
create function pg_temp.be(n int) returns void language plpgsql as $$ begin
  perform set_config('request.jwt.claims', case when n = 0 then '' else json_build_object('sub', '00000000-0000-4000-8000-00000000000' || n, 'role', 'authenticated')::text end, true);
  perform set_config('role', case when n = 0 then 'anon' else 'authenticated' end, true); end $$;
create function pg_temp.ok(what text, good boolean) returns void language plpgsql as $$ begin
  if good is not true then raise exception 'FAILED: %', what; end if; end $$;
create function pg_temp.blocked(what text, q text) returns void language plpgsql as $$ declare n int; begin
  begin execute q; get diagnostics n = row_count; exception when others then return; end;
  if n > 0 then raise exception 'FAILED, was allowed: %', what; end if; end $$;
-- Each call starts as an anonymous visitor, the way the website makes it.
create function pg_temp.api(act text, args jsonb default '{}', idem text default null, key text default 'zz-key-1') returns jsonb language plpgsql as $$
declare r jsonb; begin perform pg_temp.be(0); r := public.agent_api(key, act, args, idem); return r; end $$;
create function pg_temp.want(what text, r jsonb, st int) returns jsonb language plpgsql as $$ begin
  if (r ->> 'status')::int is distinct from st then raise exception 'FAILED: % wanted % got %', what, st, left(r::text, 300); end if; return r -> 'body'; end $$;
grant execute on all functions in schema pg_temp to anon, authenticated;

do $$
declare b jsonb; n int; n2 int; cid text; tid text; aid text; h1 text := encode(sha256('zz-key-1'), 'hex'); h2 text := encode(sha256('zz-key-2'), 'hex');
begin
  perform pg_temp.be(2);
  perform pg_temp.blocked('viewer makes a key', format('insert into public.agent_keys (name, hint, key_hash) values (''v'', ''v'', %L)', h1));
  perform pg_temp.be(1);
  insert into public.agent_keys (name, hint, key_hash) values ('zz one', 'ey-1', h1), ('zz two', 'ey-2', h2);
  perform pg_temp.blocked('admin reads a fingerprint', 'select key_hash from public.agent_keys');
  perform pg_temp.be(2);
  perform pg_temp.blocked('viewer sees keys', 'select id from public.agent_keys');

  perform pg_temp.want('wrong key', pg_temp.api('me', key => 'nope'), 401);
  perform pg_temp.want('empty key', pg_temp.api('me', key => ''), 401);
  perform pg_temp.want('no key', pg_temp.api('me', key => null), 401);
  perform pg_temp.want('a fingerprint is not a key', pg_temp.api('me', key => h1), 401);
  perform pg_temp.be(0);
  perform pg_temp.blocked('anon skips the key', 'select app.agent_run(''me'', ''{}'')');
  perform pg_temp.blocked('anon looks up keys', 'select * from app.agent_login(''zz-key-1'')');
  perform pg_temp.blocked('anon reads keys', 'select id from public.agent_keys');
  b := pg_temp.want('right key', pg_temp.api('me'), 200);
  perform pg_temp.ok('acts as the bot', b ->> 'you_are' = 'Grok Bot' and (b ->> 'companies')::int > 0);
  perform pg_temp.want('today', pg_temp.api('today'), 200);
  perform pg_temp.want('unknown action', pg_temp.api('nope'), 404);

  b := pg_temp.want('create', pg_temp.api('companies.create', '{"name":"ZZ Bot Co","website":"https://www.zz-bot.test/a","tags":["Trades"," x "],"contacts":[{"full_name":"ZZ Ann","email":"ann@zz-bot.test"},{"full_name":"ZZ Bob"}]}'), 201);
  cid := b ->> 'id';
  perform pg_temp.ok('company and contacts came back', b ->> 'slug' = 'zz-bot-co' and jsonb_array_length(b -> 'contacts') = 2 and b -> 'tags' = '["trades","x"]');
  perform pg_temp.ok('unchecked email is flagged', b @? '$.contacts[*] ? (@.email_trust == "unverified")');
  perform pg_temp.ok('internal fields stay out', not b ? 'via' and not b ? 'created_by' and not b ? 'deleted_at');
  b := pg_temp.want('duplicate', pg_temp.api('companies.create', '{"name":"Another","website":"zz-bot.test"}'), 409);
  perform pg_temp.ok('duplicate lists the match', b #>> '{matches,0,slug}' = 'zz-bot-co');
  perform pg_temp.want('one bad contact', pg_temp.api('companies.create', '{"name":"ZZ Half","contacts":[{"full_name":"ok"},{"full_name":""}]}'), 400);
  perform pg_temp.want('stopped all of it', pg_temp.api('companies.get', '{"company":"zz-half"}'), 404);
  perform pg_temp.want('allowed duplicate', pg_temp.api('companies.create', '{"name":"ZZ Bot Co","website":"zz-bot.test","allow_duplicate":true}'), 201);
  b := pg_temp.want('two share a website', pg_temp.api('companies.update', '{"company":"zz-bot.test","notes":"x"}'), 409);
  perform pg_temp.ok('both are listed', jsonb_array_length(b -> 'matches') = 2);
  perform pg_temp.want('update', pg_temp.api('companies.update', '{"company":"zz-bot-co","industry":"Paving","notes":"hello"}'), 200);
  b := pg_temp.want('partial update', pg_temp.api('companies.update', '{"company":"zz-bot-co","city":"Dublin","notes":null}'), 200);
  perform pg_temp.ok('only sent fields change', b ->> 'industry' = 'Paving' and b ->> 'city' = 'Dublin' and b ->> 'notes' is null and b ->> 'website' is not null);
  perform pg_temp.want('unknown field', pg_temp.api('companies.update', '{"company":"zz-bot-co","colour":"red"}'), 400);
  perform pg_temp.want('bad stage', pg_temp.api('companies.update', '{"company":"zz-bot-co","stage":"maybe"}'), 400);
  b := pg_temp.want('search by contact', pg_temp.api('companies.list', '{"q":"ann@zz-bot"}'), 200);
  perform pg_temp.ok('search finds it', (b ->> 'total')::int = 1 and b #>> '{companies,0,id}' = cid);
  b := pg_temp.want('a percent sign is just text', pg_temp.api('companies.list', '{"q":"100%zz"}'), 200);
  perform pg_temp.ok('and matches nothing', (b ->> 'total')::int = 0);
  b := pg_temp.want('paging', pg_temp.api('companies.list', '{"limit":"5","offset":"5"}'), 200);
  perform pg_temp.ok('five at a time, with the full count', jsonb_array_length(b -> 'companies') = 5 and (b ->> 'total')::int > 100);

  b := pg_temp.want('log email', pg_temp.api('activities.create', '{"company":"zz-bot-co","kind":"email","summary":"Sent demo","contact":"ANN@zz-bot.test","external_id":"<m1@zz>","next_step":"Call Ann","due_on":"2027-01-04"}'), 201);
  aid := b ->> 'id'; tid := b ->> 'task_id';
  perform pg_temp.ok('email moves lead to contacted and sets the next step', b #>> '{company,stage}' = 'contacted' and b #>> '{company,next_step}' = 'Call Ann' and tid is not null and b ->> 'contact_id' is not null);
  b := pg_temp.want('same email again', pg_temp.api('activities.create', '{"company":"zz-bot-co","kind":"email","summary":"Sent demo","external_id":"m1@zz"}'), 200);
  perform pg_temp.ok('is not logged twice', b ->> 'id' = aid and (b ->> 'already_logged')::boolean);
  b := pg_temp.want('time without offset', pg_temp.api('activities.create', '{"company":"zz-bot-co","kind":"note","summary":"n","occurred_at":"2026-07-01T09:00"}'), 201);
  perform pg_temp.ok('means New York', (b ->> 'occurred_at')::timestamptz = '2026-07-01 13:00+00');
  b := pg_temp.want('time with offset', pg_temp.api('activities.create', '{"company":"zz-bot-co","kind":"note","summary":"n","occurred_at":"2026-07-01T09:00:00Z"}'), 201);
  perform pg_temp.ok('is taken as sent', (b ->> 'occurred_at')::timestamptz = '2026-07-01 09:00+00');
  perform pg_temp.want('future activity', pg_temp.api('activities.create', '{"company":"zz-bot-co","kind":"call","summary":"n","occurred_at":"2040-01-01"}'), 400);
  perform pg_temp.want('edit activity', pg_temp.api('activities.update', jsonb_build_object('id', aid, 'summary', 'Sent the demo')), 200);
  b := pg_temp.want('finish task', pg_temp.api('tasks.update', jsonb_build_object('id', tid, 'done', true)), 200);
  b := pg_temp.want('company', pg_temp.api('companies.get', '{"company":"zz-bot-co"}'), 200);
  perform pg_temp.ok('finishing it cleared the next step', b ->> 'next_step' is null and jsonb_array_length(b -> 'open_tasks') = 0);

  b := pg_temp.want('with a retry key', pg_temp.api('tasks.create', '{"title":"ZZ once"}', 'r1'), 201); tid := b ->> 'id';
  b := pg_temp.want('retried', pg_temp.api('tasks.create', '{"title":"ZZ once"}', 'r1'), 201);
  perform pg_temp.ok('a retry gives the same answer', b ->> 'id' = tid);
  perform pg_temp.want('same retry key, new request', pg_temp.api('tasks.create', '{"title":"ZZ other"}', 'r1'), 422);
  perform pg_temp.want('another key is separate', pg_temp.api('tasks.create', '{"title":"ZZ other"}', 'r1', 'zz-key-2'), 201);

  perform pg_temp.want('delete', pg_temp.api('delete', '{"table":"companies","id":"zz-bot-co"}'), 200);
  perform pg_temp.want('gone from reads', pg_temp.api('companies.get', '{"company":"zz-bot-co"}'), 404);
  b := pg_temp.want('listed as deleted', pg_temp.api('deleted'), 200);
  perform pg_temp.ok('and findable', b @? format('$.deleted[*] ? (@.id == "%s")', cid)::jsonpath);
  perform pg_temp.want('restore', pg_temp.api('restore', '{"table":"companies","id":"zz-bot-co"}'), 200);
  perform pg_temp.want('back', pg_temp.api('companies.get', '{"company":"zz-bot-co"}'), 200);
  perform pg_temp.want('permanent delete', pg_temp.api('delete', '{"table":"companies","id":"zz-bot-co","permanent":"true"}'), 200);
  perform pg_temp.want('nothing left to restore', pg_temp.api('restore', jsonb_build_object('table', 'companies', 'id', cid)), 404);
  perform pg_temp.want('users are not a record type', pg_temp.api('delete', '{"table":"profiles","id":"x"}'), 404);
  b := pg_temp.want('history', pg_temp.api('history', jsonb_build_object('id', cid)), 200);
  perform pg_temp.ok('history keeps the erased record, by name', b #>> '{history,0,action}' = 'hard_delete' and b #>> '{history,0,by}' = 'Grok Bot' and b #>> '{history,0,changes,name}' = 'ZZ Bot Co');

  perform pg_temp.be(1);
  update public.agent_keys set revoked_at = now() where name = 'zz one';
  perform pg_temp.want('revoked key', pg_temp.api('me'), 401);
  perform pg_temp.be(1);
  update public.agent_keys set revoked_at = null where name = 'zz one';
  perform pg_temp.want('a revoked key stays off', pg_temp.api('me'), 401);
  perform pg_temp.want('the other still works', pg_temp.api('me', key => 'zz-key-2'), 200);
end $$;
reset role;
update public.agent_keys set window_count = 300, window_start = now() where name = 'zz two';
do $$ begin perform pg_temp.want('too many', pg_temp.api('me', key => 'zz-key-2'), 429); end $$;
reset role;
select 'ALL AGENT CHECKS PASS' as result;
rollback;
