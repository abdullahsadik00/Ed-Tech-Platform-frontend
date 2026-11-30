// Serves the built SPA the way Vercel does: the headers and the /api rewrite from
// vercel.json, except that /api goes to a local backend instead of production.
//   node e2e/support/prodlike-server.mjs [port] [backend-origin]
//
// Test harness only. Unlike Vercel, it keeps a client-supplied X-Forwarded-For, so
// API-level test helpers can give each simulated user their own IP (and their own
// rate-limit budget), as the backend's integration tests do.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const [, , port = process.env.E2E_PORT ?? '4180', backend = process.env.E2E_BACKEND_ORIGIN ?? 'http://localhost:3000'] = process.argv;
const config = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
const dist = path.resolve(root, 'dist');
const backendOrigin = new URL(backend).origin;
const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.webp': 'image/webp', '.ico': 'image/x-icon', '.json': 'application/json', '.woff2': 'font/woff2',
};

// vercel.json "source" patterns used here: "/(.*)", "/assets/(.*)", "/api/:path*".
const toRegex = (source) => new RegExp('^' + source.replace(/:path\*/g, '(.*)').replace(/\//g, '\\/') + '$');
const headerRules = config.headers.map((h) => ({ re: toRegex(h.source), headers: h.headers }));
const apiRewrite = config.rewrites.find((r) => r.source.startsWith('/api'));

http.createServer((req, res) => {
  const urlPath = req.url.split('?')[0];
  if (apiRewrite && toRegex(apiRewrite.source).test(urlPath)) {
    // Only the path and query come from the request; the host is always the backend,
    // so a request like "GET http://elsewhere/" can't redirect the proxy.
    const requested = new URL(req.url, 'http://placeholder');
    const target = new URL(requested.pathname + requested.search, backendOrigin);
    const forwardedFor = req.headers['x-forwarded-for'] ?? req.socket.remoteAddress;
    const upstream = http.request(target, { method: req.method, headers: { ...req.headers, host: target.host, 'x-forwarded-for': forwardedFor } }, (up) => {
      res.writeHead(up.statusCode, up.headers);
      up.pipe(res);
    });
    upstream.on('error', () => { res.writeHead(502); res.end('Bad gateway'); });
    req.pipe(upstream);
    return;
  }
  for (const rule of headerRules) if (rule.re.test(urlPath)) for (const { key, value } of rule.headers) res.setHeader(key, value);
  // Resolve inside dist/ and refuse anything that escapes it ("..", encoded or not).
  let file;
  try {
    file = path.resolve(dist, '.' + path.posix.normalize(decodeURIComponent(urlPath)));
  } catch {
    file = '';
  }
  if (!file.startsWith(dist + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(dist, 'index.html');
  res.setHeader('Content-Type', TYPES[path.extname(file)] || 'application/octet-stream');
  fs.createReadStream(file).pipe(res);
}).listen(Number(port), () => console.log(`prod-like frontend on http://localhost:${port} -> ${backend}`));
