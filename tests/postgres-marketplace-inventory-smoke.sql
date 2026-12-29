-- Physical-product stock guard behavior under an authenticated buyer/admin JWT.
insert into auth.users(id) values('77777777-7777-4777-8777-777777777777') on conflict do nothing;
insert into public.marketplace_stores(id,owner_user_id,slug,display_name,status,currency_code)
values('66666666-6666-4666-8666-666666666666','77777777-7777-4777-8777-777777777777','inventory-ci-store','Inventory CI Store','active','USD')
on conflict do nothing;
insert into public.marketplace_listings(id,store_id,kind,status,title,slug,category,currency_code,price_minor,inventory_quantity)
values
 ('55555555-5555-4555-8555-555555555555','66666666-6666-4666-8666-666666666666','product','active','Limited stock item','limited-stock-item','CI','USD',100,2),
 ('44444444-4444-4444-8444-444444444444','66666666-6666-4666-8666-666666666666','product','draft','Zero stock item','zero-stock-item','CI','USD',100,0)
on conflict do nothing;

select set_config('request.jwt.claim.sub','77777777-7777-4777-8777-777777777777',false);
select set_config('request.jwt.claims','{"sub":"77777777-7777-4777-8777-777777777777","app_metadata":{"marketplace_admin":true}}',false);
set role authenticated;
select public.marketplace_add_to_cart('55555555-5555-4555-8555-555555555555',1);
do $$
begin
 begin
  perform public.marketplace_add_to_cart('55555555-5555-4555-8555-555555555555',2);
  raise exception 'Cart accepted more units than available stock';
 exception when sqlstate '22023' then null;
 end;
 begin
  update public.marketplace_cart_items set quantity=3
  where listing_id='55555555-5555-4555-8555-555555555555';
  raise exception 'Direct cart update bypassed stock guard';
 exception when sqlstate '22023' then null;
 end;
 begin
  perform public.marketplace_admin_moderate_listing('44444444-4444-4444-8444-444444444444','active','zero stock publish test');
  raise exception 'Administrator published a physical product with zero stock';
 exception when object_not_in_prerequisite_state then null;
 end;
end $$;
reset role;

do $$
begin
 if (select quantity from public.marketplace_cart_items where listing_id='55555555-5555-4555-8555-555555555555')<>1 then raise exception 'Cart quantity changed after rejected stock updates'; end if;
 if (select status::text from public.marketplace_listings where id='44444444-4444-4444-8444-444444444444')<>'draft' then raise exception 'Zero-stock listing was published'; end if;
end $$;

delete from public.marketplace_cart_items where listing_id in('55555555-5555-4555-8555-555555555555','44444444-4444-4444-8444-444444444444');
delete from public.marketplace_carts where buyer_user_id='77777777-7777-4777-8777-777777777777';
delete from public.marketplace_listings where id in('55555555-5555-4555-8555-555555555555','44444444-4444-4444-8444-444444444444');
delete from public.marketplace_stores where id='66666666-6666-4666-8666-666666666666';
delete from auth.users where id='77777777-7777-4777-8777-777777777777';
