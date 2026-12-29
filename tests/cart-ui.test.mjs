import { readFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'

const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8')
assert.match(app, /role="dialog"/)
assert.match(app, /marketplace_cart_items/)
assert.match(app, /\.update\(\{ quantity \}\)/)
assert.match(app, /\.delete\(\)\.eq\('id', line\.id\)/)
assert.match(app, /Estimated subtotal/)
assert.match(app, /Checkout coming soon/)
assert.match(app, /Adding items does not reserve inventory/)
console.log('Marketplace basket UI safety assertions passed.')
