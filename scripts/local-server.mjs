import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.PORT || 4173);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.ico': 'image/x-icon'
};

const apiRoutes = new Map([
  ['/api/health', path.join(root, 'api/health.js')],
  ['/api/availability', path.join(root, 'api/availability.js')],
  ['/api/bookings', path.join(root, 'api/bookings.js')],
  ['/api/sponsors', path.join(root, 'api/sponsors.js')],
  ['/api/admin/auth', path.join(root, 'api/admin/auth.js')],
  ['/api/admin/overview', path.join(root, 'api/admin/overview.js')],
  ['/api/admin/bookings', path.join(root, 'api/admin/bookings.js')],
  ['/api/admin/sponsors', path.join(root, 'api/admin/sponsors.js')],
  ['/api/admin/settings', path.join(root, 'api/admin/settings.js')],
  ['/api/admin/export', path.join(root, 'api/admin/export.js')]
]);

const handlerCache = new Map();

async function getHandler(filePath) {
  if (!handlerCache.has(filePath)) {
    const mod = await import(pathToFileURL(filePath).href);
    handlerCache.set(filePath, mod.default);
  }
  return handlerCache.get(filePath);
}

export function createAppServer() {
  return http.createServer(async (req, res) => {
    const parsedUrl = new URL(req.url || '/', `http://127.0.0.1:${port}`);
    let pathname = parsedUrl.pathname;

    // Mirror vercel.json dynamic admin routes
    const bookingIdMatch = pathname.match(/^\/api\/admin\/bookings\/([^/]+)$/);
    if (bookingIdMatch) {
      pathname = '/api/admin/bookings';
      parsedUrl.searchParams.set('id', decodeURIComponent(bookingIdMatch[1]));
      req.url = `${pathname}?${parsedUrl.searchParams.toString()}`;
    }
    const sponsorIdMatch = pathname.match(/^\/api\/admin\/sponsors\/([^/]+)$/);
    if (sponsorIdMatch) {
      pathname = '/api/admin/sponsors';
      parsedUrl.searchParams.set('id', decodeURIComponent(sponsorIdMatch[1]));
      req.url = `${pathname}?${parsedUrl.searchParams.toString()}`;
    }

    if (apiRoutes.has(pathname)) {
      try {
        const handler = await getHandler(apiRoutes.get(pathname));
        await handler(req, res);
      } catch (err) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ ok: false, error: err.message || 'Server error' }));
      }
      return;
    }

    // Mirror vercel.json static routes
    if (pathname === '/' || pathname === '') pathname = '/index.html';
    if (pathname === '/admin' || pathname === '/admin/') pathname = '/admin/index.html';

    const safeRel = path.normalize(pathname).replace(/^(\.\.(\/|\\|$))+/, '');
    const filePath = path.join(root, safeRel);
    if (!filePath.startsWith(root) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      res.statusCode = 404;
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.end('Not found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const mime = MIME[ext] || 'application/octet-stream';
    const stat = fs.statSync(filePath);
    const rangeHeader = req.headers.range;

    if (rangeHeader && (ext === '.mp4' || ext === '.webm')) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader);
      if (match) {
        const start = match[1] ? Number(match[1]) : 0;
        const end = match[2] ? Math.min(Number(match[2]), stat.size - 1) : stat.size - 1;
        if (start >= stat.size || start > end) {
          res.statusCode = 416;
          res.setHeader('Content-Range', `bytes */${stat.size}`);
          res.end();
          return;
        }
        res.statusCode = 206;
        res.setHeader('Content-Type', mime);
        res.setHeader('Accept-Ranges', 'bytes');
        res.setHeader('Content-Range', `bytes ${start}-${end}/${stat.size}`);
        res.setHeader('Content-Length', String(end - start + 1));
        fs.createReadStream(filePath, { start, end }).pipe(res);
        return;
      }
    }

    res.statusCode = 200;
    res.setHeader('Content-Type', mime);
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Content-Length', String(stat.size));
    fs.createReadStream(filePath).pipe(res);
  });
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = createAppServer();
  server.listen(port, '127.0.0.1', () => {
    console.log(`Karachi Badminton Open local server running at http://127.0.0.1:${port}`);
  });
}
