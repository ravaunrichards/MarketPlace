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
- Buyer Centre and Seller Centre are separate account experiences under one authenticated TIKORA identity; active mode is stored per Marketplace profile and cannot be set to administrator.
- Buyer shipping addresses are private to the buyer under RLS.
- Seller onboarding is a reviewed application; approval provisions the storefront and owner membership through a trusted administrator-only transaction.
- Platform administrator authority reuses the existing TIKORA `is_tikora_admin()` authorization helper and `tikora_admins` records; Marketplace does not create a parallel admin identity or trust user-editable metadata.
- Marketplace administrators have RLS-gated visibility and listing/store moderation access across all Marketplace tenants; payment and order settlement remain server-controlled.
- Market Center includes seller-application review, product/service listing moderation, order/dispute/return/payout visibility, payment-provider readiness and shipping registry views. Moderation decisions use audited administrator RPCs; preview is explicitly non-impersonating.
- Migration 006 adds a carrier-neutral provider registry, expiring shipping-rate quote records, shipment/tracking events, return requests and refund-request records. Provider enablement requires an implemented adapter, successful test and verification timestamp. Browser clients cannot write shipping quotes, shipment tracking/events or refund execution records.
- Migration 007 restricts cross-tenant listing moderation to audited privileged RPCs and adds audited dispute/return review transitions.
- PostgreSQL CI applies all migrations and tests public catalog visibility, seller moderation boundaries, cart increments, unavailable listings, quantity bounds and anonymous function denial.

## Not production-enabled

- Trusted checkout, payment callbacks, inventory reservation, real shipping quotes/labels, payment settlement, refunds and seller payouts remain disabled pending trusted service adapters and provider configuration.
- Shipping labels, tax calculation, address validation, customs or delivery tracking.
- Full seller identity/business verification integrations, complete product moderation, comprehensive admin controls and audit event ingestion remain incomplete.
- Buyer/seller order history, wishlist/reviews workflows, returns UI, staff/team permissions and complete seller catalog/order management remain incomplete.
- Cross-subdomain SSO: requires approved auth domain/cookie settings and browser end-to-end tests.
- Marketplace migrations 001–005 have been applied to the shared TIKORA Supabase production project. Migration 006–007 are pending production application until their latest CI passes. Live verification for migrations 001–005: 18 Marketplace tables, all with RLS enabled; zero critical security findings; anonymous execution denied for privileged seller provisioning.
- Render deployment is blocked by the current Hobby workspace limit of 25 services. No existing service was removed or repurposed. A service slot or plan-capacity change is required before deployment.
- End-to-end browser tests against the approved TIKORA Supabase project and a real TIKORA administrator session remain pending.

## Security boundaries

- Never expose service-role credentials in Vite/browser variables.
- Browser roles cannot create or mutate orders. A trusted server checkout must validate current price, currency, stock, shipping, tax and signed provider events.
- Store activation remains a moderation/admin operation; sellers cannot approve their own stores.
- Cart additions are not proof of stock reservation; stock must be revalidated during trusted checkout.
- Marketplace administrator checks reuse the existing `public.is_tikora_admin()` helper backed by `tikora_admins`; live session-level buyer/seller/admin browser validation remains pending.
