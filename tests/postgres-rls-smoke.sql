-- Run after 001_marketplace_core.sql in a disposable PostgreSQL database.
insert into auth.users(id) values ('11111111-1111-4111-8111-111111111111');
insert into public.marketplace_stores(id,owner_user_id,slug,display_name,status)
values
 ('22222222-2222-4222-8222-222222222222','11111111-1111-4111-8111-111111111111','approved-store','Approved Store','active'),
 ('33333333-3333-4333-8333-333333333333','11111111-1111-4111-8111-111111111111','pending-store','Pending Store','pending_review');
insert into public.marketplace_listings(id,store_id,status,title,slug,category,price_minor,inventory_quantity)
values
 ('44444444-4444-4444-8444-444444444444','22222222-2222-4222-8222-222222222222','active','Public Item','public-item','General',1000,5),
 ('55555555-5555-4555-8555-555555555555','33333333-3333-4333-8333-333333333333','active','Hidden Item','hidden-item','General',1000,5);

set role anon;
do $$
declare visible_count integer;
begin
  select count(*) into visible_count from public.marketplace_listings;
  if visible_count <> 1 then
    raise exception 'Anonymous catalog visibility expected 1 active approved listing, got %', visible_count;
  end if;
end $$;
reset role;

set role authenticated;
set request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
do $$
declare listing_status public.marketplace_listing_status;
begin
  begin
    insert into public.marketplace_stores(owner_user_id,slug,display_name,status)
    values ('11111111-1111-4111-8111-111111111111','self-approved','Self Approved','active');
    raise exception 'Seller unexpectedly self-approved a store';
  exception when insufficient_privilege then
    null;
  end;

  insert into public.marketplace_listings(store_id,status,title,slug,category,price_minor)
  values ('22222222-2222-4222-8222-222222222222','draft','Seller Draft','seller-draft','General',500);

  begin
    update public.marketplace_listings set status='active' where slug='seller-draft';
  exception when insufficient_privilege then
    null;
  end;
  select status into listing_status from public.marketplace_listings where slug='seller-draft';
  if listing_status <> 'draft' then
    raise exception 'Seller unexpectedly published a listing without moderation';
  end if;
end $$;
reset role;
