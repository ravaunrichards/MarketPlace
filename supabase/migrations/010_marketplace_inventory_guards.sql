-- 010: Enforce physical-product stock limits in buyer carts and publishing.
-- Cart quantities are availability checks only; they do not reserve inventory.
-- Checkout must still atomically revalidate and reserve stock before payment.

create or replace function public.marketplace_enforce_cart_inventory()
returns trigger language plpgsql security invoker set search_path='pg_catalog,public'
as $$
declare v_kind text; v_stock integer; v_other integer;
begin
 if auth.uid() is null and current_user<>'service_role' then raise exception 'Authentication required' using errcode='28000'; end if;
 if new.quantity is null or new.quantity<1 or new.quantity>99 then raise exception 'Quantity must be between 1 and 99' using errcode='22023'; end if;
 select l.kind::text,l.inventory_quantity into v_kind,v_stock
 from public.marketplace_listings l join public.marketplace_stores s on s.id=l.store_id
 where l.id=new.listing_id and l.status='active' and s.status='active';
 if not found then raise exception 'Listing is unavailable' using errcode='22023'; end if;
 if v_kind='product' then
  select coalesce(sum(ci.quantity),0)::integer into v_other
  from public.marketplace_cart_items ci
  join public.marketplace_carts c on c.id=ci.cart_id
  where c.buyer_user_id=auth.uid() and c.status='active'
    and ci.listing_id=new.listing_id
    and (tg_op='INSERT' or ci.id<>new.id);
  if v_other+new.quantity>coalesce(v_stock,0) then
   raise exception 'Requested quantity exceeds available stock' using errcode='22023';
  end if;
 end if;
 return new;
end $$;
revoke all on function public.marketplace_enforce_cart_inventory() from public,anon,authenticated;
drop trigger if exists marketplace_cart_inventory_guard on public.marketplace_cart_items;
create trigger marketplace_cart_inventory_guard
before insert or update of listing_id,quantity on public.marketplace_cart_items
for each row execute function public.marketplace_enforce_cart_inventory();

create or replace function private.marketplace_admin_moderate_listing(
 p_listing_id uuid,p_decision text,p_reviewer_note text default ''
) returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_listing public.marketplace_listings%rowtype; v_store_status text;
begin
 if auth.uid() is null or not public.marketplace_is_admin() then raise exception 'Marketplace administrator permission required' using errcode='42501'; end if;
 if p_decision not in('active','paused') then raise exception 'Unsupported listing decision' using errcode='22023'; end if;
 select * into v_listing from public.marketplace_listings where id=p_listing_id for update;
 if not found then raise exception 'Marketplace listing not found' using errcode='P0002'; end if;
 select status into v_store_status from public.marketplace_stores where id=v_listing.store_id;
 if p_decision='active' and v_store_status is distinct from 'active' then raise exception 'Only listings belonging to active stores can be published' using errcode='55000'; end if;
 if p_decision='active' and v_listing.kind::text='product' and coalesce(v_listing.inventory_quantity,0)<1 then raise exception 'Add available stock before publishing a physical product' using errcode='55000'; end if;
 update public.marketplace_listings set status=p_decision::public.marketplace_listing_status,updated_at=pg_catalog.now() where id=p_listing_id;
 insert into public.marketplace_audit_events(actor_user_id,action,resource_type,resource_id,details)
 values(auth.uid(),'listing.moderated','marketplace_listing',p_listing_id,pg_catalog.jsonb_build_object('decision',p_decision,'reviewer_note',coalesce(p_reviewer_note,''),'store_id',v_listing.store_id));
 return pg_catalog.jsonb_build_object('listing_id',p_listing_id,'status',p_decision);
end $$;
revoke all on function private.marketplace_admin_moderate_listing(uuid,text,text) from public,anon;
grant execute on function private.marketplace_admin_moderate_listing(uuid,text,text) to authenticated;
