import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { server } from '../../src/server.mjs';

const app = server();
let url;
before(() => new Promise((done) => app.listen(0, '127.0.0.1', () => { url = `http://127.0.0.1:${app.address().port}/quote`; done(); })));
after(() => app.close());

const post = (body) => fetch(url, { method: 'POST', body });

test('quotes the shipping for an order', async () => {
  const response = await post(JSON.stringify({ items: [{ name: 'Mug', priceCents: 1200, quantity: 1 }] }));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { shippingCents: 590 });
});

test('refuses a body that is not JSON, and an order with no items', async () => {
  assert.equal((await post('mug')).status, 400);
  assert.equal((await post('{"items":[]}')).status, 400);
});
