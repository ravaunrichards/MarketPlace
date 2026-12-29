-- Run after all Marketplace migrations in the disposable CI database.
insert into auth.users(id) values('22222222-2222-4222-8222-222222222222');
set role authenticated;
select set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',false);
insert into public.marketplace_profiles(user_id,active_mode) values(auth.uid(),'buyer');
insert into public.marketplace_buyer_addresses(buyer_user_id,recipient_name,phone,address_line1,city,country_code,is_default)
values(auth.uid(),'Buyer Test','8760000000','1 Test Road','Ocho Rios','JM',true);
insert into public.marketplace_seller_applications(applicant_user_id,store_name,store_slug,business_type,country_code)
values(auth.uid(),'Approved CI Store','approved-ci-store','individual','JM');
do $$ begin
 if (select count(*) from public.marketplace_buyer_addresses where buyer_user_id=auth.uid())<>1 then raise exception 'Buyer must read own shipping address'; end if;
 begin
  insert into public.marketplace_profiles(user_id,active_mode) values('22222222-2222-4222-8222-222222222222','admin');
  raise exception 'User-created admin mode unexpectedly allowed';
 exception when check_violation or insufficient_privilege then null; end;
end $$;
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','22222222-2222-4222-8222-222222222222',false);
select set_config('request.jwt.claims','{"app_metadata":{"marketplace_admin":true}}',false);
do $$ declare v_id uuid; v_result jsonb; begin
 select id into v_id from public.marketplace_seller_applications where store_slug='approved-ci-store';
 v_result:=public.marketplace_admin_review_seller_application(v_id,'approved','CI approval');
 if v_result->>'status'<>'approved' or v_result->>'store_id' is null then raise exception 'Trusted seller approval did not provision store'; end if;
 if not exists(select 1 from public.marketplace_stores where slug='approved-ci-store' and status='active') then raise exception 'Approved application did not activate storefront'; end if;
 if not exists(select 1 from public.marketplace_store_members where user_id='11111111-1111-4111-8111-111111111111' and role='owner') then raise exception 'Store owner membership missing'; end if;
 if (select count(*) from public.marketplace_stores where slug='approved-ci-store')<>1 then raise exception 'Marketplace admin cannot inspect provisioned storefront'; end if;
end $$;
reset role;
do $$ begin
 if has_function_privilege('anon','public.marketplace_admin_review_seller_application(uuid,text,text)','EXECUTE') then raise exception 'Anonymous role must not review seller applications'; end if;
end $$;
