# Marketplace architecture and delivery contract

## System context

```text
TIKORA identity / SSO
        |
        +---- TIKORA Marketplace (this repository)
        |
        +---- TikPoint POS (separate repository)

Shared commerce APIs
  - organizations and memberships
  - catalog and product variants
  - inventory availability and reservations
  - orders and order events
  - customer references
  - payment intents and settlement status
  - shipping quotes and tracking
  - audit events and notifications
```

## Ownership boundaries

| Domain | Owner | Rule |
|---|---|---|
| Identity and session | TIKORA | One account identity; no duplicate user store |
| Marketplace listings and storefronts | Marketplace | Marketplace-specific listing lifecycle |
| Buyer shopping experience | Marketplace | Buyer-facing UI and preferences |
| POS terminals and offline sales queue | TikPoint POS | POS owns local terminal state |
| Canonical product identity | Shared Commerce API | Stable product and variant IDs |
| Available stock | Shared Inventory API | Atomic reservations and idempotent adjustments |
| Marketplace orders | Shared Orders API | Order source and vendor allocation are explicit |
| Payment provider configuration | TIKORA Merchant & Payments | Reuse existing provider configuration |
| Payment execution and webhooks | Server-side payment service | Never trust client-supplied settlement state |
| Administrative access | TIKORA authorization | Server-side role and permission checks |

## Minimum service contracts

- Catalog: create/update/publish/archive products, variants, media metadata and category assignments.
- Inventory: read availability, reserve, release, adjust, transfer and reconcile stock.
- Orders: create idempotently, allocate vendors, track fulfillment, cancel and return.
- Payments: create payment intent, confirm through verified provider webhook, refund and reconcile.
- Shipping: quote, label, manifest, track and record delivery exceptions.
- Business: organization membership, store locations, staff roles and verification state.
- Audit: immutable actor, action, resource, timestamp, correlation ID and outcome.

## Transaction and reliability rules

1. A cart is not an order until server-side validation and stock reservation succeed.
2. Multi-vendor carts create one buyer-facing parent order and independently fulfillable seller sub-orders.
3. Payment status is derived from verified server-side provider events, never browser redirects alone.
4. Inventory changes use idempotency keys and append-only movement records.
5. Retries must not duplicate orders, captures, refunds, payouts or stock movements.
6. Out-of-order webhooks are reconciled against provider state.
7. POS offline transactions must reconcile through a conflict-aware queue; they must not silently overwrite online stock.

## Release gates

- Repository source and ownership audit completed.
- Supabase project and migration ownership confirmed.
- API schemas and event contracts reviewed.
- Authorization and tenant isolation tests pass.
- Payment and shipping providers verified for launch countries.
- Accessibility, responsive, load and failure-mode tests pass.
- CI and deployment checks pass; smoke tests verify actual deployed routes.
