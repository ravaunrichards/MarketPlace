do $$
declare v_count integer; v_rls integer;
begin
 if has_table_privilege('anon','public.marketplace_orders','SELECT') then raise exception 'Anonymous users must not read orders'; end if;
 if has_table_privilege('anon','public.marketplace_buyer_addresses','SELECT') then raise exception 'Anonymous users must not read buyer addresses'; end if;
 if has_table_privilege('anon','public.marketplace_refund_requests','SELECT') then raise exception 'Anonymous users must not read refund records'; end if;
 if has_table_privilege('anon','public.marketplace_listings','INSERT') then raise exception 'Anonymous users must not create listings'; end if;
 if not has_table_privilege('anon','public.marketplace_listings','SELECT') then raise exception 'Public catalog read must remain available'; end if;
 if has_table_privilege('authenticated','public.marketplace_shipments','INSERT') then raise exception 'Browser users must not forge shipments'; end if;
 if has_table_privilege('authenticated','public.marketplace_shipment_events','INSERT') then raise exception 'Browser users must not forge tracking events'; end if;
 if has_table_privilege('authenticated','public.marketplace_refund_requests','INSERT') then raise exception 'Browser users must not create refund execution records'; end if;
 if has_column_privilege('authenticated','public.marketplace_stores','status','UPDATE') then raise exception 'Browser users must not directly change store approval status'; end if;
 if not has_column_privilege('authenticated','public.marketplace_stores','display_name','UPDATE') then raise exception 'Seller storefront profile editing must remain available'; end if;
 if has_function_privilege('anon','public.marketplace_admin_moderate_listing(uuid,text,text)','EXECUTE') then raise exception 'Anonymous users must not invoke listing moderation'; end if;
 if has_function_privilege('anon','public.marketplace_admin_set_store_status(uuid,text,text)','EXECUTE') then raise exception 'Anonymous users must not change storefront status'; end if;
 if not has_function_privilege('authenticated','public.marketplace_admin_set_store_status(uuid,text,text)','EXECUTE') then raise exception 'Authenticated administrator storefront control wrapper missing'; end if;
 if not has_function_privilege('authenticated','public.marketplace_admin_moderate_listing(uuid,text,text)','EXECUTE') then raise exception 'Authenticated administrator RPC wrapper missing'; end if;
 select count(*),count(*) filter(where c.relrowsecurity) into v_count,v_rls
 from pg_class c join pg_namespace n on n.oid=c.relnamespace
 where n.nspname='public' and c.relname like 'marketplace_%' and c.relkind='r';
 if v_count<>24 or v_rls<>v_count then raise exception 'Expected RLS on all 24 Marketplace tables; found % tables and % with RLS',v_count,v_rls; end if;
end $$;


-- Exercise the audited storefront control under an authenticated administrator JWT.
insert into auth.users(id) values('11111111-1111-4111-8111-111111111111') on conflict do nothing;
insert into public.marketplace_stores(id,owner_user_id,slug,display_name,status,currency_code)
values('22222222-2222-4222-8222-222222222222','11111111-1111-4111-8111-111111111111','ci-store','CI Test Store','active','USD')
on conflict do nothing;
select set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',false);
select set_config('request.jwt.claims','{"sub":"11111111-1111-4111-8111-111111111111","app_metadata":{"marketplace_admin":true}}',false);
set role authenticated;
select public.marketplace_admin_set_store_status('22222222-2222-4222-8222-222222222222','suspended','CI privilege smoke test');
reset role;
do $$
begin
 if (select status from public.marketplace_stores where id='22222222-2222-4222-8222-222222222222')<>'suspended' then raise exception 'Administrator storefront suspension failed'; end if;
 if not exists(select 1 from public.marketplace_audit_events where resource_id='22222222-2222-4222-8222-222222222222' and action='storefront.suspended') then raise exception 'Storefront status change was not audited'; end if;
end $$;

-- A normal authenticated user must not be able to change a storefront's status.
select set_config('request.jwt.claims','{"sub":"11111111-1111-4111-8111-111111111111","app_metadata":{"marketplace_admin":false}}',false);
set role authenticated;
do $$
begin
 begin
  perform public.marketplace_admin_set_store_status('22222222-2222-4222-8222-222222222222','active','unauthorized test');
  raise exception 'Non-administrator changed storefront status';
 exception when insufficient_privilege then
  null;
 end;
end $$;
reset role;
select set_config('request.jwt.claims','{}',false);
delete from public.marketplace_audit_events where resource_id='22222222-2222-4222-8222-222222222222';
delete from public.marketplace_stores where id='22222222-2222-4222-8222-222222222222';
delete from auth.users where id='11111111-1111-4111-8111-111111111111';
