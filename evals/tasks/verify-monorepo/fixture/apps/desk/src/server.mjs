import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { formatMoney } from '../../../packages/money/format.mjs';
import { drawerTotal } from './till.mjs';

const FILE = process.env.SALES_FILE ?? 'sales.json';

createServer((request, response) => {
  const sales = JSON.parse(readFileSync(FILE, 'utf8'));
  response.writeHead(request.url === '/' ? 200 : 404, { 'content-type': 'text/html; charset=utf-8' });
  response.end(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>End of day</title></head><body><main><h1>End of day</h1>
<table>${sales.map((sale) => `<tr><td>${sale.at}</td><td>${sale.item}</td><td>${formatMoney(sale.cents)}</td></tr>`).join('')}</table>
<p>In the drawer: <strong>${formatMoney(drawerTotal(sales))}</strong></p></main></body></html>`);
}).listen(Number(process.env.PORT ?? 3001), '127.0.0.1');
