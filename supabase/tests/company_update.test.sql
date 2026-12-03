-- 033: who may edit the company (owner/admin), which columns, and the unique name.
begin;
select plan(7);

insert into auth.users (id, email) values
  ('cccccccc-0000-0000-0000-000000000001', 'owner@example.test'),
  ('cccccccc-0000-0000-0000-000000000002', 'member@example.test');

insert into public.companies (id, name, default_currency) values
  ('cccccccc-1111-0000-0000-000000000001', 'Company C', 'USD'),
  ('cccccccc-1111-0000-0000-000000000002', 'Company Taken', 'USD');

insert into public.team_members (company_id, user_id, email, role, status) values
  ('cccccccc-1111-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000001', 'owner@example.test', 'owner', 'active'),
  ('cccccccc-1111-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000002', 'member@example.test', 'member', 'active');

-- a plain member: the update touches no row
set local role authenticated;
set local request.jwt.claims to '{"sub":"cccccccc-0000-0000-0000-000000000002","role":"authenticated"}';
update public.companies set name = 'Renamed by member' where id = 'cccccccc-1111-0000-0000-000000000001';
reset role;
select is((select name from public.companies where id = 'cccccccc-1111-0000-0000-000000000001'), 'Company C', 'a member cannot rename the company');

-- the owner: allowed columns change
set local role authenticated;
set local request.jwt.claims to '{"sub":"cccccccc-0000-0000-0000-000000000001","role":"authenticated"}';
select lives_ok(
  $$update public.companies set name = 'Company C2', tax_id = 'TX-1', default_currency = 'EUR', locale = 'de-DE'
    where id = 'cccccccc-1111-0000-0000-000000000001'$$,
  'the owner can update name, tax id, currency and locale');
-- a column outside the grant is refused
select throws_ok(
  $$update public.companies set monthly_document_limit = 100000 where id = 'cccccccc-1111-0000-0000-000000000001'$$,
  '42501', null, 'the owner cannot raise the document limit');
-- another company's name (normalized) is refused by the unique index
select throws_ok(
  $$update public.companies set name = '  company   taken ' where id = 'cccccccc-1111-0000-0000-000000000001'$$,
  '23505', null, 'a name another company has is refused');
reset role;

select is((select name from public.companies where id = 'cccccccc-1111-0000-0000-000000000001'), 'Company C2', 'the new name is stored');
select is((select default_currency from public.companies where id = 'cccccccc-1111-0000-0000-000000000001')::text, 'EUR', 'the new currency is stored');
select is((select locale from public.companies where id = 'cccccccc-1111-0000-0000-000000000001'), 'de-DE', 'the new locale is stored');

select * from finish();
rollback;
