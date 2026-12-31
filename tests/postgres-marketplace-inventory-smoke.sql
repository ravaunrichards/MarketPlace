-- Physical-product stock guard behavior under an authenticated buyer/admin JWT.
insert into auth.users(id) values('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa') on conflict do nothing;
insert into public.marketplace_stores(id,owner_user_id,slug,display_name,status,currency_code)
values('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','inventory-ci-store','Inventory CI Store','active','USD')
on conflict do nothing;
insert into public.marketplace_listings(id,store_id,kind,status,title,slug,category,currency_code,price_minor,inventory_quantity)
values
 ('cccccccc-cccc-4ccc-8ccc-cccccccccccc','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','product','active','Limited stock item','limited-stock-item','CI','USD',100,2),
 ('dddddddd-dddd-4ddd-8ddd-dddddddddddd','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','product','draft','Zero stock item','zero-stock-item','CI','USD',100,0)
on conflict do nothing;

select set_config('request.jwt.claim.sub','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',false);
select set_config('request.jwt.claims','{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","app_metadata":{"marketplace_admin":true}}',false);
set role authenticated;
select public.marketplace_add_to_cart('cccccccc-cccc-4ccc-8ccc-cccccccccccc',1);
do $$
begin
 begin
  perform public.marketplace_add_to_cart('cccccccc-cccc-4ccc-8ccc-cccccccccccc',2);
  raise exception 'Cart accepted more units than available stock';
 exception when sqlstate '22023' then null;
 end;
 begin
  update public.marketplace_cart_items set quantity=3
  where listing_id='cccccccc-cccc-4ccc-8ccc-cccccccccccc';
  raise exception 'Direct cart update bypassed stock guard';
 exception when sqlstate '22023' then null;
 end;
 begin
  perform public.marketplace_admin_moderate_listing('dddddddd-dddd-4ddd-8ddd-dddddddddddd','active','zero stock publish test');
  raise exception 'Administrator published a physical product with zero stock';
 exception when object_not_in_prerequisite_state then null;
 end;
end $$;
reset role;

do $$
begin
 if (select quantity from public.marketplace_cart_items where listing_id='cccccccc-cccc-4ccc-8ccc-cccccccccccc')<>1 then raise exception 'Cart quantity changed after rejected stock updates'; end if;
 if (select status::text from public.marketplace_listings where id='dddddddd-dddd-4ddd-8ddd-dddddddddddd')<>'draft' then raise exception 'Zero-stock listing was published'; end if;
end $$;

delete from public.marketplace_cart_items where listing_id in('cccccccc-cccc-4ccc-8ccc-cccccccccccc','dddddddd-dddd-4ddd-8ddd-dddddddddddd');
delete from public.marketplace_carts where buyer_user_id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
delete from public.marketplace_listings where id in('cccccccc-cccc-4ccc-8ccc-cccccccccccc','dddddddd-dddd-4ddd-8ddd-dddddddddddd');
delete from public.marketplace_stores where id='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
delete from auth.users where id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
