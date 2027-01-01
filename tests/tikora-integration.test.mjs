import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';

const read = (path) => readFile(new URL('../' + path, import.meta.url), 'utf8');

test('Marketplace remains compatible with the embedded TIKORA route and shared session', async () => {
  const [app, supabase, styles] = await Promise.all([
    read('src/App.tsx'),
    read('src/lib/supabase.ts'),
    read('src/styles.css'),
  ]);
  for (const file of ['src/MarketplaceCentres.tsx','src/MarketCenter.tsx','src/AdminSellerQueue.tsx']) {
    await access(new URL('../' + file, import.meta.url));
  }
  assert.ok(app.includes("export { setMarketplaceSupabaseClient } from './lib/supabase'"));
  assert.ok(app.includes("export type MarketplaceInitialScreen = 'marketplace' | 'buyer-centre' | 'seller-centre'"));
  assert.ok(app.includes("screen==='marketplace' && <>"));
  assert.ok(app.includes("<MarketplaceCentres initialMode={screen==='buyer-centre'?'buyer':screen==='seller-centre'?'seller':undefined} />"));
  assert.ok(supabase.includes('export function setMarketplaceSupabaseClient'));
  assert.ok(supabase.includes('export let supabase: SupabaseClient | null'));
  assert.ok(supabase.includes('autoRefreshToken: true'));
  assert.ok(supabase.includes('detectSessionInUrl: false'));
  assert.ok(styles.includes('.centres-shell'));
  assert.ok(styles.includes('.market-center'));
});
