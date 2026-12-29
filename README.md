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
- Add migrations in the repository's agreed sequential naming convention only after schema ownership and integration boundaries are approved.
- CI must cover type checking, unit tests, security checks, migration validation and production build.

## Current repository status

This repository now includes a responsive Marketplace web experience, optional Supabase catalog reads, and an additive initial schema for stores, listings, carts, orders and order items. PostgreSQL CI applies the migration and exercises public catalog visibility and seller moderation boundaries. The storefront uses clearly labelled sample listings when Supabase is not configured. Persistent cart UX, trusted checkout, payment processing, seller onboarding, shipping, seller payouts, moderation/admin workflows and verified cross-domain TIKORA SSO are not yet implemented. The interface must not be used to accept real orders or payments. See docs/PRODUCTION_READINESS.md for the current deployment gates.
