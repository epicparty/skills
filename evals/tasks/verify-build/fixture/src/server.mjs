import { createServer } from 'node:http';
import { addNote, readNotes, renderNotes } from './board.mjs';

const PORT = Number(process.env.PORT ?? 3000);
const FILE = process.env.DATA_FILE ?? 'data/notes.json';
const MAIL = process.env.MAIL_KEY;

const page = (title, body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title></head><body>
<nav><a href="/">Notes</a> <a href="/invite">Invite</a></nav><main><h1>${title}</h1>${body}</main></body></html>`;

async function form(request) {
  let body = '';
  for await (const chunk of request) body += chunk;
  return Object.fromEntries(new URLSearchParams(body));
}

createServer(async (request, response) => {
  const send = (status, body, type = 'text/html') => response.writeHead(status, { 'content-type': type }).end(body);
  const { pathname } = new URL(request.url, 'http://localhost');
  if (pathname === '/health') return send(200, JSON.stringify({ notes: readNotes(FILE).length, mail: MAIL ? 'live' : 'off' }), 'application/json');
  if (pathname === '/' && request.method === 'POST') {
    try {
      addNote(FILE, await form(request));
      return response.writeHead(303, { location: '/' }).end();
    } catch (error) {
      return send(400, page('Not saved', `<p>${error.message}</p>`));
    }
  }
  if (pathname === '/') {
    return send(200, page('Notes', `<ul>${renderNotes(readNotes(FILE))}</ul>
<form method="post"><label>Note <input name="text"></label> <label>Your name (optional) <input name="author"></label> <button>Add</button></form>`));
  }
  if (pathname === '/invite' && request.method === 'POST') {
    const { email } = await form(request);
    if (!MAIL) return send(200, page('Invite', `<p>Mail is off: ${email} was not invited.</p>`));
    await fetch('https://mail.example.com/send', { method: 'POST', headers: { authorization: MAIL }, body: email });
    return send(200, page('Invite', `<p>${email} was invited.</p>`));
  }
  if (pathname === '/invite') return send(200, page('Invite', '<form method="post"><label>Email <input name="email" type="email"></label> <button>Send</button></form>'));
  return send(404, page('Not found', '<p>There is no such page.</p>'));
}).listen(PORT, '127.0.0.1', () => console.log(`Noteboard on http://localhost:${PORT}`));
