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
const upstreamHost = new URL(backend);
const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.webp': 'image/webp', '.ico': 'image/x-icon', '.json': 'application/json', '.woff2': 'font/woff2', '.mp4': 'video/mp4',
};

// vercel.json "source" patterns used here: "/(.*)", "/assets/(.*)", "/api/:path*".
// Escape every regex character, then turn the two wildcard forms back into (.*).
const toRegex = (source) => {
  const escaped = source.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
  return new RegExp('^' + escaped.replace(/\\\(\\\.\\\*\\\)/g, '(.*)').replace(/:path\\\*/g, '(.*)') + '$');
};
const headerRules = config.headers.map((h) => ({ re: toRegex(h.source), headers: h.headers }));
const apiRewrite = config.rewrites.find((r) => r.source.startsWith('/api'));
const apiPattern = apiRewrite ? toRegex(apiRewrite.source) : null;

// The servable files, listed once at start-up. Requests are looked up in this map,
// so a request path is never used to build a filesystem path.
const files = new Map();
(function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else files.set('/' + path.relative(dist, full).split(path.sep).join('/'), full);
  }
})(dist);
const indexHtml = path.join(dist, 'index.html');

http.createServer((req, res) => {
  const requested = new URL(req.url, 'http://placeholder');
  const urlPath = requested.pathname;
  if (apiPattern?.test(urlPath)) {
    // Host and port are fixed to the backend; only the path and query come from the request.
    const forwardedFor = req.headers['x-forwarded-for'] ?? req.socket.remoteAddress;
    const upstream = http.request(
      {
        protocol: upstreamHost.protocol,
        hostname: upstreamHost.hostname,
        port: upstreamHost.port,
        path: urlPath + requested.search,
        method: req.method,
        headers: { ...req.headers, host: upstreamHost.host, 'x-forwarded-for': forwardedFor },
      },
      (up) => {
        res.writeHead(up.statusCode, up.headers);
        up.pipe(res);
      }
    );
    upstream.on('error', () => { res.writeHead(502); res.end('Bad gateway'); });
    req.pipe(upstream);
    return;
  }
  for (const rule of headerRules) if (rule.re.test(urlPath)) for (const { key, value } of rule.headers) res.setHeader(key, value);
  // Unknown paths get the SPA shell, as on Vercel.
  const file = files.get(urlPath) ?? indexHtml;
  res.setHeader('Content-Type', TYPES[path.extname(file)] || 'application/octet-stream');
  fs.createReadStream(file).pipe(res);
}).listen(Number(port), () => console.log(`prod-like frontend on http://localhost:${port} -> ${backend}`));
