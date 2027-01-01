# TIKORA Marketplace

TIKORA Marketplace is the standalone global commerce product integrated into the TIKORA platform.

## Product boundary

- This repository owns the Marketplace web application, buyer and seller experiences, business storefronts, product and service discovery, marketplace order experiences, and marketplace-specific administration.
- TIKORA remains the identity provider and host platform for the integrated experience.
- Marketplace and TikPoint POS remain separate products and repositories.
- Shared commerce capabilities must be exposed through versioned, authenticated APIs rather than copied business logic.

## Product areas

- Marketplace discovery, categories, search, product detail and storefronts
- Buyer Centre: profile, addresses, wishlist, orders, returns and reviews
- Seller Centre: listings, inventory views, promotions, orders and seller analytics
- Business Centre: organization profiles, team access, locations and verification
- Services Marketplace: provider profiles, quotes, appointments, bookings and milestones
- Social and live commerce entry points
- Marketplace administration: moderation, seller verification, disputes, commissions, payouts and operational reporting

## Integration contract

- Use the approved TIKORA Supabase project and shared TIKORA authentication; do not create a second identity silo.
- Standalone and embedded modes must use the same identity and authorization rules.
- Keep secrets and payment operations server-side. Never commit credentials, production data, payment tokens or private keys.
- Marketplace must not directly own or mutate TikPoint POS local/offline state.
- Inventory and order synchronization must use an explicit shared commerce API/event contract with idempotency, audit history and retry handling.
- Payment providers must be selected from the existing TIKORA Merchant & Payments configuration; do not replace or duplicate that system.
- Do not assume global shipping, tax, currency settlement or payout availability until each provider and jurisdiction is verified.

## Quality and security requirements

- Role-based authorization is enforced server-side for buyer, seller, business staff and platform administrator actions.
- Validate ownership and organization membership on every protected resource.
- Use auditable state transitions for orders, returns, disputes, refunds and payouts.
- Protect against duplicate order creation and webhook replay.
- Provide accessible, responsive, keyboard-operable interfaces.
- Add migrations in the repository's sequential naming convention.
- CI applies every migration to PostgreSQL, exercises RLS and cart behavior, runs schema safety tests, type-checks and builds the application.

## Current repository status

This repository includes a responsive Marketplace discovery experience, optional Supabase catalog reads, an additive schema for stores/listings/carts/orders, and a persistent authenticated buyer basket. The basket uses a SECURITY INVOKER database function, atomic quantity increments, row-level security, and active-store/listing checks. CI applies all migrations and exercises the cart function against PostgreSQL.

The storefront uses clearly labelled sample listings when Supabase is not configured. Buyer Centre and Seller Centre support account-mode switching, private delivery addresses, buyer order history, seller onboarding, owned listing views, product stock quantities and draft listings. Market Center provides cross-tenant seller review, audited catalog moderation, order/dispute/return/payout visibility, and read-only integration with the existing TIKORA Merchant & Payments configuration. Logistics tables support carrier-neutral quotes, shipment events, returns and refund requests. Explicit least-privilege grants restrict private data and prevent browser-side order, shipment, tracking or refund execution writes. Trusted checkout, payment capture, inventory reservation, live shipping rates/labels, refund execution, seller payout execution and verified cross-domain TIKORA SSO remain disabled until dedicated provider adapters and end-to-end verification are complete. Do not accept real orders or payments. See docs/PRODUCTION_READINESS.md for current deployment gates.
