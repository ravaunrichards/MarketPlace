-- 005: Platform administrator access to all Marketplace operational records.
-- Read/write visibility is still governed by trusted app_metadata admin claims and RLS.
drop policy if exists marketplace_admin_stores_all on public.marketplace_stores;
create policy marketplace_admin_stores_all on public.marketplace_stores for all to authenticated
using(public.marketplace_is_admin()) with check(public.marketplace_is_admin());
drop policy if exists marketplace_admin_listings_all on public.marketplace_listings;
create policy marketplace_admin_listings_all on public.marketplace_listings for all to authenticated
using(public.marketplace_is_admin()) with check(public.marketplace_is_admin());
drop policy if exists marketplace_admin_carts_read on public.marketplace_carts;
create policy marketplace_admin_carts_read on public.marketplace_carts for select to authenticated
using(public.marketplace_is_admin());
drop policy if exists marketplace_admin_cart_items_read on public.marketplace_cart_items;
create policy marketplace_admin_cart_items_read on public.marketplace_cart_items for select to authenticated
using(public.marketplace_is_admin());
drop policy if exists marketplace_admin_orders_read on public.marketplace_orders;
create policy marketplace_admin_orders_read on public.marketplace_orders for select to authenticated
using(public.marketplace_is_admin());
drop policy if exists marketplace_admin_order_items_read on public.marketplace_order_items;
create policy marketplace_admin_order_items_read on public.marketplace_order_items for select to authenticated
using(public.marketplace_is_admin());
grant update(status) on public.marketplace_stores to authenticated;
