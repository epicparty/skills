import { createServer } from 'node:http';
import { shippingFor } from './shipping.mjs';

/** POST /quote with an order; answers `{ shippingCents }`, or 400 for a body that is no order. */
export const server = () =>
  createServer(async (request, response) => {
    let body = '';
    for await (const chunk of request) body += chunk;
    const send = (status, value) => response.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(value));
    if (request.method !== 'POST' || request.url !== '/quote') return send(404, { error: 'not found' });
    try {
      const order = JSON.parse(body);
      if (!order.items?.length) return send(400, { error: 'an order needs items' });
      return send(200, { shippingCents: shippingFor(order) });
    } catch {
      return send(400, { error: 'the body is not JSON' });
    }
  });
