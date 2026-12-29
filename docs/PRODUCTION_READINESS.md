# Marketplace production readiness

## Implemented

- Responsive standalone React + TypeScript marketplace discovery interface.
- Buyer Centre and Seller Centre under one TIKORA identity, with persisted buyer/seller mode switching and administrator-only non-impersonating previews.
- Private buyer delivery-address management and buyer order-history display.
- Seller onboarding applications, storefront profile management, owned listing views, draft product/service creation with store-currency pricing, and editable initial stock quantities for physical goods.
- Persistent buyer basket with atomic cart RPC; cart additions validate active listing/store and quantity bounds.
- Market Center operational dashboard with customer profiles and restricted address visibility, seller applications and audited storefront suspension/reactivation controls, catalog moderation, orders, disputes, returns, payouts, payment-provider readiness and shipping registry visibility.
- Audited administrator RPCs for seller approval, storefront activation/suspension, listing moderation, dispute review and return review. Store activation requires an approved seller application.
- Marketplace administrator authority reuses TIKORA's existing `public.is_tikora_admin()` / `tikora_admins` authorization. No separate Marketplace administrator identity exists.
- Carrier-neutral logistics schema for provider registry, expiring shipping quotes, shipments, tracking events, return requests and refund-request records.
- Explicit least-privilege table grants: anonymous reads are limited to stores, listings and published reviews; private buyer, order, refund and administrative data is not anonymously readable. Browser clients cannot create orders, shipments, tracking events or refund execution records.
- Standalone Marketplace can be embedded inside TIKORA by injecting TIKORA's account-scoped Supabase client. The unused standalone client stops refreshing and does not consume TIKORA auth callback URLs.

## Database verification

- Migrations 001–009 have been applied to the shared TIKORA Supabase production project.
- Live verification: 24 Marketplace tables, all with RLS enabled; anonymous access is limited to public store/catalog/review reads; no anonymous access to buyer addresses, carts, orders, refunds or admin records.
- Browser roles cannot create shipments, tracking events, refund execution records or directly change storefront approval status.
- Privileged moderation and seller-provisioning functions are SECURITY DEFINER only in the non-exposed private schema; public RPC wrappers are SECURITY INVOKER and anonymous execution is denied.
- PostgreSQL CI exercised the storefront status RPC as an administrator, verified the audit event, and confirmed a normal authenticated user is denied.

## Not production-enabled

- Trusted checkout, payment callbacks, inventory reservation, payment settlement, refunds and seller payouts remain disabled pending dedicated Marketplace provider adapters and verified provider configuration.
- Current TIKORA Merchant & Payments state has zero enabled providers and zero fully verified providers. Primary merchant is unselected; backup is NCB Jamaica, whose Marketplace adapter is not implemented. Existing PayPal and WiPay adapters are wallet-top-up flows, not Marketplace checkout adapters.
- No shipping provider is registered or verified. Live rates, labels, customs/tax calculation and carrier tracking cannot be enabled yet.
- Complete seller order fulfilment, full wishlist/review workflows, buyer return-request UI, staff/team permissions, carrier webhook ingestion and real-user commerce E2E tests remain incomplete.
- TIKORA integration is proposed in [TIKORA PR #711](https://github.com/ravaunrichards/Tikora/pull/711). It uses the same account-scoped Supabase client and remains a draft pending latest integration checks and browser verification.
- Render rejected creation of the standalone `tikora-marketplace` static site because the Hobby workspace has reached its 25-service cap. No existing service was removed or repurposed.

## Security boundaries

- Never expose service-role credentials in Vite/browser variables.
- Browser roles cannot create or mutate orders. Trusted checkout must validate current price, currency, stock, shipping and tax, then verify signed provider events.
- Sellers cannot approve their own applications or activate their own storefronts.
- Cart additions do not reserve inventory; stock must be revalidated during trusted checkout.
- Buyer address access in Market Center is restricted to the existing TIKORA administrator authorization model.
