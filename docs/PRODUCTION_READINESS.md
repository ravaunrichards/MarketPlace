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
- PostgreSQL CI applies all migrations and tests public catalog visibility, seller moderation boundaries, cart increments, unavailable listings, quantity bounds and anonymous function denial.

## Not production-enabled

- Trusted checkout, payment callbacks, inventory reservation, refunds, disputes, commissions or seller payouts.
- Shipping labels, tax calculation, address validation, customs or delivery tracking.
- Seller identity/business verification, moderation and admin audit workflows.
- Complete buyer and seller account screens, wishlist, reviews, returns and seller onboarding.
- Cross-subdomain SSO: requires approved auth domain/cookie settings and browser end-to-end tests.
- Production database migration execution and production deployment: review and apply only to the intended Supabase project by an authorized operator.
- End-to-end browser tests against the approved TIKORA Supabase project.

## Security boundaries

- Never expose service-role credentials in Vite/browser variables.
- Browser roles cannot create or mutate orders. A trusted server checkout must validate current price, currency, stock, shipping, tax and signed provider events.
- Store activation remains a moderation/admin operation; sellers cannot approve their own stores.
- Cart additions are not proof of stock reservation; stock must be revalidated during trusted checkout.
- Review these policies against the existing TIKORA role model before enabling live data.
