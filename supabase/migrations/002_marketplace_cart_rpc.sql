-- Restrict direct cart-item writes as well as RPC writes to currently purchasable listings.
drop policy if exists marketplace_cart_items_owner_all on public.marketplace_cart_items;
create policy marketplace_cart_items_owner_all on public.marketplace_cart_items
for all to authenticated
using (
  exists (
    select 1 from public.marketplace_carts c
    where c.id = cart_id and c.buyer_user_id = auth.uid()
  )
)
with check (
  exists (
    select 1 from public.marketplace_carts c
    where c.id = cart_id and c.buyer_user_id = auth.uid()
  )
  and exists (
    select 1
    from public.marketplace_listings l
    join public.marketplace_stores s on s.id = l.store_id
    where l.id = listing_id and l.status = 'active' and s.status = 'active'
  )
);

-- Atomic, authenticated cart mutation. This function is SECURITY INVOKER so table grants and RLS remain authoritative.
create or replace function public.marketplace_add_to_cart(
  p_listing_id uuid,
  p_quantity integer default 1
)
returns uuid
language plpgsql
security invoker
set search_path = pg_catalog, public
as $function$
declare
  v_user_id uuid := auth.uid();
  v_cart_id uuid;
  v_item_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  if p_quantity is null or p_quantity < 1 or p_quantity > 99 then
    raise exception 'Quantity must be between 1 and 99' using errcode = '22023';
  end if;

  if not exists (
    select 1
    from public.marketplace_listings l
    join public.marketplace_stores s on s.id = l.store_id
    where l.id = p_listing_id
      and l.status = 'active'
      and s.status = 'active'
  ) then
    raise exception 'Listing is unavailable' using errcode = '22023';
  end if;

  insert into public.marketplace_carts (buyer_user_id)
  values (v_user_id)
  on conflict (buyer_user_id) where status = 'active'
  do update set updated_at = now()
  returning id into v_cart_id;

  insert into public.marketplace_cart_items (cart_id, listing_id, quantity)
  values (v_cart_id, p_listing_id, p_quantity)
  on conflict (cart_id, listing_id)
  do update set quantity = public.marketplace_cart_items.quantity + excluded.quantity
  returning id into v_item_id;

  return v_item_id;
end;
$function$;

revoke all on function public.marketplace_add_to_cart(uuid, integer) from public, anon;
grant execute on function public.marketplace_add_to_cart(uuid, integer) to authenticated;
