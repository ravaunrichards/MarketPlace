import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('Shopping Destination exposes the requested categories and official external links', async () => {
  const source = await readFile(new URL('../src/shopping-destinations.ts', import.meta.url), 'utf8');
  const app = await readFile(new URL('../src/App.tsx', import.meta.url), 'utf8');
  for (const category of ['International Shopping','Fashion','Finance Market','Gift Cards','Event Tickets','Travel','Groceries','Courier & Loyalty']) {
    assert.ok(source.includes(category), 'missing category: ' + category);
  }
  for (const destination of ['Amazon','SHEIN','Jamaica Stock Exchange','Giftcards.com','Eventbrite','Booking.com','Walmart Grocery','DHL']) {
    assert.ok(source.includes("name:'" + destination + "'"), 'missing destination: ' + destination);
  }
  assert.ok(app.includes('id="shopping-destination"'));
  assert.ok(app.includes('target="_blank" rel="noreferrer noopener"'));
  assert.ok(app.includes('TIKORA does not process the external order or payment'));
  for (const [, raw] of source.matchAll(/url:'([^']+)'/g)) {
    const parsed = new URL(raw);
    assert.equal(parsed.protocol, 'https:');
    assert.equal(parsed.hostname.length > 0, true);
  }
});
