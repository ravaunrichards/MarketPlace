import { readFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
const sql = readFileSync(new URL('../supabase/migrations/001_marketplace_core.sql', import.meta.url), 'utf8')
assert.match(sql, /enable row level security/gi)
assert.match(sql, /marketplace_public_active_listings/)
assert.match(sql, /marketplace_public_active_stores/)
assert.match(sql, /status='pending_review'/)
assert.match(sql, /status in \('draft','paused'\)/)
assert.match(sql, /marketplace_orders_seller_read/)
assert.match(sql, /marketplace_listing_owner_all/)
assert.match(sql, /marketplace_cart_owner_all/)
assert.match(sql, /revoke insert,update,delete on public\.marketplace_orders from anon,authenticated/i)
assert.match(sql, /trusted checkout function validates totals/)
console.log('Marketplace schema safety assertions passed.')
