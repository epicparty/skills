import { createServer } from 'node:http';
import { formatMoney } from '../../../packages/money/format.mjs';
import { products } from './products.mjs';

const page = (title, body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title></head><body>
<nav><a href="/">Shop</a></nav><main><h1>${title}</h1>${body}</main></body></html>`;

createServer((request, response) => {
  const send = (status, body) => response.writeHead(status, { 'content-type': 'text/html; charset=utf-8' }).end(body);
  const { pathname } = new URL(request.url, 'http://localhost');
  if (pathname === '/') {
    return send(200, page('Shop', `<ul>${products.map((p) => `<li><a href="/products/${p.id}">${p.name}</a> ${formatMoney(p.cents)}</li>`).join('')}</ul>`));
  }
  const product = products.find((p) => pathname === `/products/${p.id}`);
  if (product) return send(200, page(product.name, `<p>${product.about}</p><p><strong>${formatMoney(product.cents)}</strong></p>`));
  return send(404, page('Not found', '<p>There is no such page.</p>'));
}).listen(Number(process.env.PORT ?? 3000), '127.0.0.1');
