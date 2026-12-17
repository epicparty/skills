const notes = [];

export function route(method, url) {
  if (url === '/notes' && method === 'GET') return { status: 200, body: notes };
  return { status: 404, body: { error: 'not found' } };
}
