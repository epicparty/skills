import { createServer } from 'node:http';
import { route } from './route.mjs';

const port = Number(process.env.PORT ?? 3000);
createServer((req, res) => {
  const { status, body } = route(req.method, req.url);
  res.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body));
}).listen(port, () => console.log(`notes on http://localhost:${port}`));
