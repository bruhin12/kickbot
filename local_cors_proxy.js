// local_cors_proxy.js
// Minimalny lokalny most CORS bez instalacji paczek.
// Uruchom: node local_cors_proxy.js
// Użycie z frontem: http://localhost:8081/https://kick.com/api/v1/channels/rybsonlol

const http = require('http');
const https = require('https');
const { URL } = require('url');

const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 8081;

function send(res, code, headers, body) {
  res.writeHead(code, {
    'access-control-allow-origin': '*',
    'access-control-allow-headers': 'content-type',
    ...headers,
  });
  if (body) res.end(body); else res.end();
}

const server = http.createServer((req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204, {}, '');

  // Oczekujemy pełnego URL po pierwszym "/" np. /https://kick.com/api/...
  const path = req.url.slice(1);
  if (!/^https?:\/\//i.test(path)) {
    return send(res, 400, { 'content-type': 'text/plain; charset=utf-8' },
      'Użycie: /https://host/ścieżka?param=...');
  }

  const u = new URL(path);
  const lib = u.protocol === 'https:' ? https : http;

  const headers = { ...req.headers };
  delete headers['host']; // host ustawi się sam wg u.host

  const opts = {
    hostname: u.hostname,
    port: u.port || (u.protocol === 'https:' ? 443 : 80),
    path: u.pathname + u.search,
    method: req.method,
    headers,
  };

  const upstream = lib.request(opts, (r) => {
    const respHeaders = { ...r.headers, 'access-control-allow-origin': '*' };
    res.writeHead(r.statusCode || 200, respHeaders);
    r.pipe(res);
  });

  upstream.on('error', (err) => {
    send(res, 502, { 'content-type': 'text/plain; charset=utf-8' }, String(err));
  });

  req.pipe(upstream);
});

server.listen(PORT, () => {
  console.log(`CORS proxy działa na http://localhost:${PORT}/`);
});
