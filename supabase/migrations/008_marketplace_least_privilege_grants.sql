-- 008: Explicit least-privilege grants for every Marketplace table.
-- Supabase project defaults may grant broad table privileges. RLS remains enabled,
-- but table grants are narrowed as a second independent authorization boundary.

revoke all on public.marketplace_stores,
 public.marketplace_listings,
 public.marketplace_carts,
 public.marketplace_cart_items,
 public.marketplace_orders,
 public.marketplace_order_items,
 public.marketplace_profiles,
 public.marketplace_buyer_addresses,
 public.marketplace_seller_applications,
 public.marketplace_store_members,
 public.marketplace_wishlists,
 public.marketplace_reviews,
 public.marketplace_vendor_orders,
 public.marketplace_order_events,
 public.marketplace_disputes,
 public.marketplace_commission_rules,
 public.marketplace_payout_records,
 public.marketplace_audit_events,
 public.marketplace_shipping_provider_registry,
 public.marketplace_shipping_rate_quotes,
 public.marketplace_shipments,
 public.marketplace_shipment_events,
 public.marketplace_return_requests,
 public.marketplace_refund_requests
from anon,authenticated;

grant select on public.marketplace_stores,public.marketplace_listings,public.marketplace_reviews to anon;

grant select,insert,update on public.marketplace_profiles to authenticated;
grant select,insert,update,delete on public.marketplace_buyer_addresses to authenticated;
grant select,insert on public.marketplace_seller_applications to authenticated;
grant select on public.marketplace_store_members to authenticated;
grant select,insert,delete on public.marketplace_wishlists to authenticated;

grant select,insert on public.marketplace_stores to authenticated;
grant update(slug,display_name,description,country_code,currency_code) on public.marketplace_stores to authenticated;
grant select,insert,update,delete on public.marketplace_listings to authenticated;

grant select,insert,update,delete on public.marketplace_carts,public.marketplace_cart_items to authenticated;

grant select on public.marketplace_orders,public.marketplace_order_items,public.marketplace_vendor_orders,public.marketplace_order_events to authenticated;

grant select,insert on public.marketplace_reviews to authenticated;
grant update(status) on public.marketplace_reviews to authenticated;
grant select,insert on public.marketplace_disputes to authenticated;
grant select,insert on public.marketplace_return_requests to authenticated;

grant select,insert,update,delete on public.marketplace_commission_rules to authenticated;
grant select on public.marketplace_payout_records,public.marketplace_audit_events to authenticated;
grant select,insert,update,delete on public.marketplace_shipping_provider_registry to authenticated;
grant select on public.marketplace_shipping_rate_quotes,public.marketplace_shipments,public.marketplace_shipment_events,public.marketplace_refund_requests to authenticated;

revoke all on public.marketplace_carts,public.marketplace_cart_items,
 public.marketplace_orders,public.marketplace_order_items,public.marketplace_profiles,
 public.marketplace_buyer_addresses,public.marketplace_seller_applications,
 public.marketplace_store_members,public.marketplace_wishlists,public.marketplace_vendor_orders,
 public.marketplace_order_events,public.marketplace_disputes,public.marketplace_commission_rules,
 public.marketplace_payout_records,public.marketplace_audit_events,
 public.marketplace_shipping_provider_registry,public.marketplace_shipping_rate_quotes,
 public.marketplace_shipments,public.marketplace_shipment_events,
 public.marketplace_return_requests,public.marketplace_refund_requests
from anon;

revoke insert,update,delete on public.marketplace_orders,public.marketplace_order_items,
 public.marketplace_vendor_orders,public.marketplace_order_events,
 public.marketplace_shipments,public.marketplace_shipment_events,
 public.marketplace_shipping_rate_quotes,public.marketplace_refund_requests,
 public.marketplace_payout_records,public.marketplace_audit_events
from anon,authenticated;
