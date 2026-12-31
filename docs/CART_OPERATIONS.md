# Marketplace basket operations

## Buyer flow

The storefront uses the shared TIKORA Supabase browser session. A buyer must be authenticated before a listing can be added to a persistent basket. When no Supabase configuration is present, the storefront uses a clearly labelled in-memory preview basket only.

## Database contract

Call `public.marketplace_add_to_cart(p_listing_id, p_quantity)` as the authenticated user.

- The function is `SECURITY INVOKER`; it does not bypass table grants or row-level security.
- The function requires `auth.uid()` and accepts quantities from 1 through 99 per call.
- Only listings with `status = 'active'` in stores with `status = 'active'` can be added.
- One active cart per buyer is enforced by a partial unique index.
- Repeated additions increment the existing cart line atomically.
- The cart line constraint caps the resulting quantity at 999.
- Anonymous execution is revoked.
- Direct cart-item writes are also protected by RLS and require an active listing in an active store.

## Important commerce boundary

A basket is not an order, payment authorization, inventory reservation or seller commitment. Prices and stock can change after an item is added. A future trusted checkout service must re-read listings and inventory, calculate taxes/shipping, reserve stock transactionally, create an idempotent order, and verify signed payment-provider events using the existing TIKORA Merchant & Payments configuration. Browser clients must never write order totals or payment state.

## Validation

CI applies migrations in sequence to PostgreSQL and runs:
- Public catalog and seller moderation RLS tests.
- Authenticated basket creation and atomic increment tests.
- Rejection of pending-store listings and out-of-range quantities.
- Anonymous RPC permission checks.
- TypeScript type-check and production build.
