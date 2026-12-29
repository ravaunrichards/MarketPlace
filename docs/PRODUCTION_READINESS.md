# Marketplace production readiness

## Implemented
- Responsive standalone React + TypeScript discovery interface.
- Additive Supabase schema for stores, listings, carts, orders and order items.
- Row-level security policies for active public listings and owner/buyer-scoped records.
- Browser Supabase client configuration using the approved TIKORA project URL and public anon key only.

## Not production-enabled
- Trusted checkout, payment callbacks, inventory reservation, refunds, disputes, commissions or seller payouts.
- Shipping labels, tax calculation, address validation, customs or delivery tracking.
- Seller identity/business verification, moderation and admin audit workflows.
- Persistent cart UX and complete buyer/seller account screens.
- Cross-subdomain SSO: requires approved auth domain/cookie settings and browser end-to-end tests.
- Database migration execution: review and apply only to the intended Supabase project by an authorized operator.

## Security boundaries
- Never expose service-role credentials in Vite/browser variables.
- Browser roles cannot create or mutate orders. A trusted server checkout must validate current price, currency, stock, shipping, tax and signed provider events.
- Store activation remains a moderation/admin operation; sellers cannot approve their own stores.
- Review these policies against the existing TIKORA role model before enabling live data.
