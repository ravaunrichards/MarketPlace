-- Run after migrations 001 and 002 in a disposable PostgreSQL database.
set role authenticated;
set request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';

do $$
declare
  first_item uuid;
  second_item uuid;
  active_cart uuid;
  actual_quantity integer;
begin
  first_item := public.marketplace_add_to_cart('44444444-4444-4444-8444-444444444444', 2);
  second_item := public.marketplace_add_to_cart('44444444-4444-4444-8444-444444444444', 1);

  if first_item is null or second_item is distinct from first_item then
    raise exception 'Repeated add-to-cart should update the same cart item';
  end if;

  select ci.quantity into actual_quantity
  from public.marketplace_cart_items ci
  where ci.id = first_item;

  if actual_quantity <> 3 then
    raise exception 'Atomic add-to-cart expected quantity 3, got %', actual_quantity;
  end if;

  select c.id into active_cart from public.marketplace_carts c
  where c.buyer_user_id = auth.uid() and c.status = 'active';

  begin
    insert into public.marketplace_cart_items(cart_id, listing_id, quantity)
    values (active_cart, '55555555-5555-4555-8555-555555555555', 1);
    raise exception 'Direct cart insert unexpectedly accepted a listing from a pending store';
  exception when insufficient_privilege or sqlstate '22023' then
    null;
  end;

  begin
    perform public.marketplace_add_to_cart('55555555-5555-4555-8555-555555555555', 1);
    raise exception 'Inactive-store listing unexpectedly entered the cart';
  exception when sqlstate '22023' then
    null;
  end;

  begin
    perform public.marketplace_add_to_cart('44444444-4444-4444-8444-444444444444', 100);
    raise exception 'Out-of-range quantity unexpectedly accepted';
  exception when sqlstate '22023' then
    null;
  end;
end $$;

reset role;

do $$
begin
  if has_function_privilege('anon', 'public.marketplace_add_to_cart(uuid,integer)', 'EXECUTE') then
    raise exception 'Anonymous users must not execute add-to-cart';
  end if;
end $$;
