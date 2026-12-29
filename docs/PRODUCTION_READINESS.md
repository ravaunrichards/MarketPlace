# Marketplace production readiness

## Implemented

- Responsive standalone React + TypeScript discovery interface.
- Additive Supabase schema for stores, listings, carts, orders and order items.
- Row-level security for public active listings, owner-scoped stores/listings, and buyer-owned carts/orders.
- Atomic authenticated cart RPC using SECURITY INVOKER; no elevated database role is used.
- Cart RPC validates authentication, quantity bounds, active listing and active store, and increments existing cart quantities atomically.
- Direct cart-item writes are restricted by RLS to listings from active stores.
- Storefront loads the signed-in buyer's saved basket and persists additions through the RPC.
- Browser Supabase client uses public environment variables only.
- Buyer Centre and Seller Centre are separate account experiences under one authenticated TIKORA identity; active mode is stored per Marketplace profile and cannot be set to administrator. Buyer Centre displays order history and private delivery addresses; Seller Centre displays owned stores and listings with pause controls.
- Buyer shipping addresses are private to the buyer under RLS.
- Seller onboarding is a reviewed application; approval provisions the storefront and owner membership through a trusted administrator-only transaction.
- Platform administrator authority reuses the existing TIKORA `is_tikora_admin()` authorization helper and `tikora_admins` records; Marketplace does not create a parallel admin identity or trust user-editable metadata.
- Marketplace administrators have RLS-gated visibility and listing/store moderation access across all Marketplace tenants; payment and order settlement remain server-controlled.
- Market Center includes seller-application review, product/service listing moderation, order/dispute/return/payout visibility, payment-provider readiness and shipping registry views. Moderation decisions use audited administrator RPCs; preview is explicitly non-impersonating.
- Migration 006 adds a carrier-neutral provider registry, expiring shipping-rate quote records, shipment/tracking events, return requests and refund-request records. Provider enablement requires an implemented adapter, successful test and verification timestamp. Browser clients cannot write shipping quotes, shipment tracking/events or refund execution records.
- Migration 007 adds audited administrator RPCs for listing moderation, dispute review and return review; direct cross-tenant listing moderation writes are removed.
- Migration 008 narrows table privileges explicitly, preserving public reads only for the catalog and published reviews while removing anonymous access to private Marketplace data and browser writes to order, shipping and refund execution records.
- Migration 007 restricts cross-tenant listing moderation to audited privileged RPCs and adds audited dispute/return review transitions.
- PostgreSQL CI applies all migrations and tests public catalog visibility, seller moderation boundaries, cart increments, unavailable listings, quantity bounds and anonymous function denial.

## Not production-enabled

- Trusted checkout, payment callbacks, inventory reservation, real shipping quotes/labels, payment settlement, refunds and seller payouts remain disabled pending trusted service adapters and provider configuration.
- Shipping labels, tax calculation, address validation, customs or delivery tracking.
- Full seller identity/business verification integrations, comprehensive seller order fulfilment, full wishlist/review workflows, and carrier-side webhook ingestion remain incomplete.
- Buyer order history and seller listing views are present; wishlist/reviews workflows, buyer return-request UI, staff/team permissions and complete seller order fulfilment remain incomplete.
- Cross-subdomain SSO: requires approved auth domain/cookie settings and browser end-to-end tests.
- Marketplace migrations 001–008 have been applied to the shared TIKORA Supabase production project. Live verification: 24 Marketplace tables, all with RLS enabled; anonymous SELECT is granted only on stores, listings and reviews; buyer addresses, carts, orders, refunds and administrative records are not anonymously readable. Browser roles cannot create shipments, tracking events or refund execution records, and cannot directly change store approval status. Privileged moderation and seller-provisioning functions are SECURITY DEFINER only in the private schema, public wrappers are SECURITY INVOKER, and anonymous function execution is denied.
- Render deployment is blocked by the current Hobby workspace limit of 25 services. No existing service was removed or repurposed. A service slot or plan-capacity change is required before deployment.
- Current TIKORA Merchant & Payments state has zero enabled providers and zero fully verified providers. Primary merchant is unselected; backup is NCB Jamaica, whose adapter is not implemented. PayPal and WiPay adapters exist for wallet top-ups only and are not enabled for Marketplace checkout.
- No shipping provider is registered or verified in the Marketplace logistics registry. Live rates, labels and tracking cannot be enabled yet.
- Render rejected creation of the `tikora-marketplace` static site because the Hobby tier is at its 25-service cap. The existing services were not removed or repurposed.
- End-to-end browser tests against the approved TIKORA Supabase project and a real TIKORA administrator session remain pending.

## Security boundaries

- Never expose service-role credentials in Vite/browser variables.
- Browser roles cannot create or mutate orders. A trusted server checkout must validate current price, currency, stock, shipping, tax and signed provider events.
- Store activation remains a moderation/admin operation; sellers cannot approve their own stores.
- Cart additions are not proof of stock reservation; stock must be revalidated during trusted checkout.
- Marketplace administrator checks reuse the existing `public.is_tikora_admin()` helper backed by `tikora_admins`; live session-level buyer/seller/admin browser validation remains pending.
