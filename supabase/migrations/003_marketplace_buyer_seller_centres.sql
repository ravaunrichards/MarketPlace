-- 003: Buyer and seller account centres, addresses, onboarding and operations.
create or replace function public.marketplace_is_admin()
returns boolean language sql stable security invoker set search_path=''
as $ select auth.uid() is not null and (coalesce(auth.jwt()->'app_metadata'->>'marketplace_admin','false')='true'
 or coalesce(auth.jwt()->'app_metadata'->>'role','') in ('platform_admin','super_admin')) $;
revoke all on function public.marketplace_is_admin() from public,anon;
grant execute on function public.marketplace_is_admin() to authenticated;

create table if not exists public.marketplace_profiles(
 user_id uuid primary key references auth.users(id) on delete cascade,
 active_mode text not null default 'buyer' check(active_mode in('buyer','seller')),
 display_name text not null default '', phone text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.marketplace_buyer_addresses(
 id uuid primary key default gen_random_uuid(), buyer_user_id uuid not null references auth.users(id) on delete cascade,
 recipient_name text not null check(length(trim(recipient_name)) between 2 and 120), phone text not null,
 address_line1 text not null, address_line2 text not null default '', city text not null,
 parish_region text not null default '', postal_code text not null default '', country_code char(2) not null,
 is_default boolean not null default false, created_at timestamptz not null default now()
);
create index if not exists marketplace_buyer_addresses_owner_idx on public.marketplace_buyer_addresses(buyer_user_id);
create unique index if not exists marketplace_buyer_one_default_address on public.marketplace_buyer_addresses(buyer_user_id) where is_default;
create table if not exists public.marketplace_seller_applications(
 id uuid primary key default gen_random_uuid(), applicant_user_id uuid not null references auth.users(id) on delete restrict,
 store_name text not null check(length(trim(store_name)) between 2 and 120),
 store_slug text not null check(store_slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
 business_type text not null check(business_type in('individual','business')), country_code char(2) not null,
 description text not null default '', status text not null default 'pending' check(status in('pending','approved','rejected','needs_information')),
 reviewer_user_id uuid references auth.users(id) on delete set null, reviewer_note text not null default '',
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create unique index if not exists marketplace_one_open_seller_application on public.marketplace_seller_applications(applicant_user_id) where status in('pending','needs_information');
create table if not exists public.marketplace_store_members(
 id uuid primary key default gen_random_uuid(), store_id uuid not null references public.marketplace_stores(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 role text not null check(role in('owner','manager','catalog','fulfillment','support')), created_at timestamptz not null default now(), unique(store_id,user_id)
);
insert into public.marketplace_store_members(store_id,user_id,role)
select id,owner_user_id,'owner' from public.marketplace_stores on conflict(store_id,user_id) do nothing;
create table if not exists public.marketplace_wishlists(
 id uuid primary key default gen_random_uuid(), buyer_user_id uuid not null references auth.users(id) on delete cascade,
 listing_id uuid not null references public.marketplace_listings(id) on delete cascade, created_at timestamptz not null default now(), unique(buyer_user_id,listing_id)
);
create table if not exists public.marketplace_reviews(
 id uuid primary key default gen_random_uuid(), buyer_user_id uuid not null references auth.users(id) on delete restrict,
 listing_id uuid not null references public.marketplace_listings(id) on delete restrict,
 order_item_id uuid not null references public.marketplace_order_items(id) on delete restrict,
 rating smallint not null check(rating between 1 and 5), review_text text not null default '',
 status text not null default 'pending' check(status in('pending','published','rejected','hidden')),
 created_at timestamptz not null default now(), unique(buyer_user_id,order_item_id)
);
create table if not exists public.marketplace_vendor_orders(
 id uuid primary key default gen_random_uuid(), order_id uuid not null references public.marketplace_orders(id) on delete restrict,
 store_id uuid not null references public.marketplace_stores(id) on delete restrict,
 status text not null default 'pending_payment' check(status in('pending_payment','paid','accepted','processing','shipped','delivered','cancelled','returned','refunded')),
 subtotal_minor bigint not null default 0 check(subtotal_minor>=0), shipping_minor bigint not null default 0 check(shipping_minor>=0),
 currency_code char(3) not null, tracking_provider text, tracking_number text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(order_id,store_id)
);
create table if not exists public.marketplace_order_events(
 id uuid primary key default gen_random_uuid(), order_id uuid not null references public.marketplace_orders(id) on delete restrict,
 vendor_order_id uuid references public.marketplace_vendor_orders(id) on delete restrict,
 actor_user_id uuid references auth.users(id) on delete set null, event_type text not null,
 from_status text, to_status text, note text not null default '', created_at timestamptz not null default now()
);
create table if not exists public.marketplace_disputes(
 id uuid primary key default gen_random_uuid(), order_id uuid not null references public.marketplace_orders(id) on delete restrict,
 opened_by uuid not null references auth.users(id) on delete restrict, reason text not null, details text not null default '',
 status text not null default 'open' check(status in('open','investigating','resolved','rejected')),
 resolution text not null default '', created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.marketplace_commission_rules(
 id uuid primary key default gen_random_uuid(), category text, rate_bps integer not null check(rate_bps between 0 and 5000),
 active boolean not null default true, effective_from timestamptz not null default now(), created_at timestamptz not null default now()
);
create table if not exists public.marketplace_payout_records(
 id uuid primary key default gen_random_uuid(), store_id uuid not null references public.marketplace_stores(id) on delete restrict,
 amount_minor bigint not null check(amount_minor>0), currency_code char(3) not null,
 status text not null default 'pending' check(status in('pending','processing','paid','failed','cancelled')),
 provider_reference text, created_at timestamptz not null default now()
);
create table if not exists public.marketplace_audit_events(
 id uuid primary key default gen_random_uuid(), actor_user_id uuid references auth.users(id) on delete set null,
 action text not null, resource_type text not null, resource_id uuid, details jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);
do $$ declare t text; begin foreach t in array array[
'marketplace_profiles','marketplace_buyer_addresses','marketplace_seller_applications','marketplace_store_members',
'marketplace_wishlists','marketplace_reviews','marketplace_vendor_orders','marketplace_order_events',
'marketplace_disputes','marketplace_commission_rules','marketplace_payout_records','marketplace_audit_events'
] loop execute format('alter table public.%I enable row level security',t); end loop; end $$;

create policy marketplace_profiles_self on public.marketplace_profiles for all to authenticated
using(user_id=auth.uid() or public.marketplace_is_admin())
with check((user_id=auth.uid() and active_mode in('buyer','seller')) or public.marketplace_is_admin());
create policy marketplace_addresses_owner on public.marketplace_buyer_addresses for all to authenticated
using(buyer_user_id=auth.uid() or public.marketplace_is_admin()) with check(buyer_user_id=auth.uid() or public.marketplace_is_admin());
create policy marketplace_seller_application_read on public.marketplace_seller_applications for select to authenticated
using(applicant_user_id=auth.uid() or public.marketplace_is_admin());
create policy marketplace_seller_application_insert on public.marketplace_seller_applications for insert to authenticated
with check(applicant_user_id=auth.uid() and status='pending');
create policy marketplace_seller_application_admin_update on public.marketplace_seller_applications for update to authenticated
using(public.marketplace_is_admin()) with check(public.marketplace_is_admin());
create policy marketplace_store_members_read on public.marketplace_store_members for select to authenticated
using(user_id=auth.uid() or exists(select 1 from public.marketplace_stores s where s.id=store_id and s.owner_user_id=auth.uid()) or public.marketplace_is_admin());
create policy marketplace_wishlist_owner on public.marketplace_wishlists for all to authenticated
using(buyer_user_id=auth.uid() or public.marketplace_is_admin()) with check(buyer_user_id=auth.uid() or public.marketplace_is_admin());
create policy marketplace_reviews_read on public.marketplace_reviews for select to anon,authenticated
using(status='published' or buyer_user_id=auth.uid() or public.marketplace_is_admin());
create policy marketplace_reviews_insert on public.marketplace_reviews for insert to authenticated
with check(buyer_user_id=auth.uid() and status='pending' and exists(
 select 1 from public.marketplace_order_items oi join public.marketplace_orders o on o.id=oi.order_id
 where oi.id=order_item_id and oi.listing_id=marketplace_reviews.listing_id and o.buyer_user_id=auth.uid() and o.status in('paid','processing','fulfilled')));
create policy marketplace_reviews_admin_update on public.marketplace_reviews for update to authenticated
using(public.marketplace_is_admin()) with check(public.marketplace_is_admin());
create policy marketplace_vendor_orders_access on public.marketplace_vendor_orders for select to authenticated
using(public.marketplace_is_admin() or exists(select 1 from public.marketplace_orders o where o.id=order_id and o.buyer_user_id=auth.uid())
 or exists(select 1 from public.marketplace_stores s where s.id=store_id and s.owner_user_id=auth.uid()));
create policy marketplace_order_events_access on public.marketplace_order_events for select to authenticated
using(public.marketplace_is_admin() or exists(select 1 from public.marketplace_orders o where o.id=order_id and o.buyer_user_id=auth.uid())
 or exists(select 1 from public.marketplace_vendor_orders vo join public.marketplace_stores s on s.id=vo.store_id where vo.id=vendor_order_id and s.owner_user_id=auth.uid()));
create policy marketplace_disputes_read on public.marketplace_disputes for select to authenticated
using(public.marketplace_is_admin() or opened_by=auth.uid() or exists(select 1 from public.marketplace_orders o where o.id=order_id and o.buyer_user_id=auth.uid()));
create policy marketplace_disputes_insert on public.marketplace_disputes for insert to authenticated
with check(opened_by=auth.uid() and exists(select 1 from public.marketplace_orders o where o.id=order_id and o.buyer_user_id=auth.uid()));
create policy marketplace_disputes_admin_update on public.marketplace_disputes for update to authenticated
using(public.marketplace_is_admin()) with check(public.marketplace_is_admin());
create policy marketplace_commission_admin on public.marketplace_commission_rules for all to authenticated
using(public.marketplace_is_admin()) with check(public.marketplace_is_admin());
create policy marketplace_payout_read on public.marketplace_payout_records for select to authenticated
using(public.marketplace_is_admin() or exists(select 1 from public.marketplace_stores s where s.id=store_id and s.owner_user_id=auth.uid()));
create policy marketplace_audit_admin_read on public.marketplace_audit_events for select to authenticated using(public.marketplace_is_admin());

grant select,insert,update on public.marketplace_profiles to authenticated;
grant select,insert,update,delete on public.marketplace_buyer_addresses to authenticated;
grant select,insert on public.marketplace_seller_applications to authenticated;
grant update(status,reviewer_user_id,reviewer_note,updated_at) on public.marketplace_seller_applications to authenticated;
grant select on public.marketplace_store_members to authenticated;
grant select,insert,delete on public.marketplace_wishlists to authenticated;
grant select,insert on public.marketplace_reviews to anon,authenticated;
grant update(status) on public.marketplace_reviews to authenticated;
grant select on public.marketplace_vendor_orders,public.marketplace_order_events,public.marketplace_disputes,public.marketplace_payout_records to authenticated;
grant insert on public.marketplace_disputes to authenticated;
grant update(status,resolution,updated_at) on public.marketplace_disputes to authenticated;
grant select,insert,update,delete on public.marketplace_commission_rules to authenticated;
grant select on public.marketplace_audit_events to authenticated;
revoke insert,update,delete on public.marketplace_vendor_orders,public.marketplace_order_events,public.marketplace_payout_records,public.marketplace_audit_events from anon,authenticated;
