-- 006: Marketplace logistics, returns and refund orchestration foundations.
-- Provider credentials and money movement remain server-side; this migration stores
-- only non-secret provider metadata and auditable lifecycle records.

create table if not exists public.marketplace_shipping_provider_registry(
 id uuid primary key default gen_random_uuid(),
 provider_key text not null unique check(provider_key ~ '^[a-z0-9][a-z0-9_-]{1,63}$'),
 provider_name text not null check(length(trim(provider_name)) between 2 and 120),
 provider_type text not null check(provider_type in('aggregator','carrier','local_carrier')),
 adapter_status text not null default 'planned' check(adapter_status in('planned','implemented','verified','suspended')),
 enabled boolean not null default false,
 supported_countries text[] not null default '{}',
 supported_services text[] not null default '{}',
 credential_reference text,
 last_test_status text not null default 'not_tested' check(last_test_status in('not_tested','passed','failed')),
 verified_at timestamptz,
 created_by uuid references auth.users(id) on delete set null,
 updated_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check(not enabled or (adapter_status='verified' and last_test_status='passed' and verified_at is not null))
);
alter table public.marketplace_shipping_provider_registry enable row level security;
create policy marketplace_shipping_registry_admin on public.marketplace_shipping_provider_registry for all to authenticated
using(public.marketplace_is_admin()) with check(public.marketplace_is_admin());
grant select,insert,update,delete on public.marketplace_shipping_provider_registry to authenticated;

create table if not exists public.marketplace_shipping_rate_quotes(
 id uuid primary key default gen_random_uuid(),
 buyer_user_id uuid not null references auth.users(id) on delete restrict,
 provider_key text not null references public.marketplace_shipping_provider_registry(provider_key) on delete restrict,
 provider_rate_id text,
 destination_snapshot jsonb not null,
 parcel_snapshot jsonb not null default '{}'::jsonb,
 service_name text not null,
 amount_minor bigint not null check(amount_minor>=0),
 currency_code char(3) not null,
 estimated_delivery_min_days integer,
 estimated_delivery_max_days integer,
 expires_at timestamptz not null,
 quote_status text not null default 'available' check(quote_status in('available','selected','expired','unavailable')),
 created_at timestamptz not null default now()
);
create index if not exists marketplace_shipping_quotes_buyer_idx on public.marketplace_shipping_rate_quotes(buyer_user_id,created_at desc);
alter table public.marketplace_shipping_rate_quotes enable row level security;
create policy marketplace_shipping_quotes_read on public.marketplace_shipping_rate_quotes for select to authenticated
using(buyer_user_id=auth.uid() or public.marketplace_is_admin());
grant select on public.marketplace_shipping_rate_quotes to authenticated;
revoke insert,update,delete on public.marketplace_shipping_rate_quotes from anon,authenticated;

create table if not exists public.marketplace_shipments(
 id uuid primary key default gen_random_uuid(),
 order_id uuid not null references public.marketplace_orders(id) on delete restrict,
 vendor_order_id uuid not null unique references public.marketplace_vendor_orders(id) on delete restrict,
 store_id uuid not null references public.marketplace_stores(id) on delete restrict,
 provider_key text references public.marketplace_shipping_provider_registry(provider_key) on delete restrict,
 service_name text,
 tracking_number text,
 tracking_url text,
 shipment_status text not null default 'pending' check(shipment_status in('pending','label_created','ready_for_pickup','in_transit','out_for_delivery','delivered','exception','returned','cancelled')),
 shipped_at timestamptz,
 delivered_at timestamptz,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists marketplace_shipments_order_idx on public.marketplace_shipments(order_id,created_at desc);
create table if not exists public.marketplace_shipment_events(
 id uuid primary key default gen_random_uuid(),
 shipment_id uuid not null references public.marketplace_shipments(id) on delete restrict,
 provider_event_id text,
 event_type text not null,
 shipment_status text not null,
 location_label text,
 event_note text not null default '',
 occurred_at timestamptz not null,
 received_at timestamptz not null default now(),
 unique(shipment_id,provider_event_id)
);
create index if not exists marketplace_shipment_events_timeline_idx on public.marketplace_shipment_events(shipment_id,occurred_at desc);
alter table public.marketplace_shipments enable row level security;
alter table public.marketplace_shipment_events enable row level security;
create policy marketplace_shipments_read on public.marketplace_shipments for select to authenticated
using(public.marketplace_is_admin()
 or exists(select 1 from public.marketplace_orders o where o.id=order_id and o.buyer_user_id=auth.uid())
 or exists(select 1 from public.marketplace_stores s where s.id=store_id and s.owner_user_id=auth.uid()));
create policy marketplace_shipment_events_read on public.marketplace_shipment_events for select to authenticated
using(public.marketplace_is_admin() or exists(
 select 1 from public.marketplace_shipments sh join public.marketplace_orders o on o.id=sh.order_id
 where sh.id=shipment_id and (o.buyer_user_id=auth.uid() or exists(select 1 from public.marketplace_stores s where s.id=sh.store_id and s.owner_user_id=auth.uid()))
));
grant select on public.marketplace_shipments,public.marketplace_shipment_events to authenticated;
revoke insert,update,delete on public.marketplace_shipments,public.marketplace_shipment_events from anon,authenticated;

create table if not exists public.marketplace_return_requests(
 id uuid primary key default gen_random_uuid(),
 order_id uuid not null references public.marketplace_orders(id) on delete restrict,
 order_item_id uuid not null references public.marketplace_order_items(id) on delete restrict,
 buyer_user_id uuid not null references auth.users(id) on delete restrict,
 reason text not null check(length(trim(reason)) between 3 and 120),
 details text not null default '',
 status text not null default 'requested' check(status in('requested','approved','rejected','item_received','refunded','closed')),
 resolution text not null default '',
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists marketplace_returns_buyer_idx on public.marketplace_return_requests(buyer_user_id,created_at desc);
alter table public.marketplace_return_requests enable row level security;
create policy marketplace_returns_read on public.marketplace_return_requests for select to authenticated
using(public.marketplace_is_admin() or buyer_user_id=auth.uid() or exists(
 select 1 from public.marketplace_order_items oi join public.marketplace_stores s on s.id=oi.store_id
 where oi.id=order_item_id and s.owner_user_id=auth.uid()
));
create policy marketplace_returns_buyer_insert on public.marketplace_return_requests for insert to authenticated
with check(buyer_user_id=auth.uid() and status='requested' and exists(
 select 1 from public.marketplace_orders o join public.marketplace_order_items oi on oi.order_id=o.id
 where o.id=marketplace_return_requests.order_id and oi.id=marketplace_return_requests.order_item_id and o.buyer_user_id=auth.uid() and o.status in('paid','processing','fulfilled')
));
create policy marketplace_returns_admin_update on public.marketplace_return_requests for update to authenticated
using(public.marketplace_is_admin()) with check(public.marketplace_is_admin());
grant select,insert on public.marketplace_return_requests to authenticated;
grant update(status,resolution,updated_at) on public.marketplace_return_requests to authenticated;

create table if not exists public.marketplace_refund_requests(
 id uuid primary key default gen_random_uuid(),
 order_id uuid not null references public.marketplace_orders(id) on delete restrict,
 return_request_id uuid references public.marketplace_return_requests(id) on delete restrict,
 buyer_user_id uuid not null references auth.users(id) on delete restrict,
 amount_minor bigint not null check(amount_minor>0),
 currency_code char(3) not null,
 reason text not null,
 status text not null default 'requested' check(status in('requested','approved','processing','succeeded','failed','rejected')),
 provider_key text,
 provider_reference text,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists marketplace_refunds_buyer_idx on public.marketplace_refund_requests(buyer_user_id,created_at desc);
alter table public.marketplace_refund_requests enable row level security;
create policy marketplace_refunds_read on public.marketplace_refund_requests for select to authenticated
using(public.marketplace_is_admin() or buyer_user_id=auth.uid());
grant select on public.marketplace_refund_requests to authenticated;
revoke insert,update,delete on public.marketplace_refund_requests from anon,authenticated;

-- The trusted service role is the only writer for provider quotes, shipments,
-- carrier events and refund execution records. Browser clients cannot forge delivery
-- events, shipment tracking, refund approvals or provider settlement.
