import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const HOST = process.env.HOST || '0.0.0.0';
const PORT = Math.max(1, Math.min(65535, Number.parseInt(process.env.PORT || '3000', 10) || 3000));
const DIST_DIR = path.resolve(__dirname, 'dist');
const INDEX_FILE = path.join(DIST_DIR, 'index.html');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
};

const COMPRESSIBLE_EXTS = new Set([
  '.html',
  '.js',
  '.mjs',
  '.css',
  '.json',
  '.svg',
  '.txt',
  '.xml',
  '.webmanifest',
]);

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), payment=()',
};

// Prevent transient errors or rejected promises from taking down the server.
process.on('uncaughtException', (err) => {
  console.error('[server] uncaughtException prevented crash:', err?.message || err);
});

process.on('unhandledRejection', (reason) => {
  console.error('[server] unhandledRejection prevented crash:', reason);
});

function setSecurityHeaders(res) {
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    res.setHeader(key, value);
  }
}

function resolveSafeFile(urlPathname) {
  let decoded = '/';
  try {
    decoded = decodeURIComponent(urlPathname);
  } catch {
    return null;
  }

  const normalized = path.normalize(decoded).replace(/^(\.\.(\/|\\|$))+/, '');
  const candidate = path.resolve(DIST_DIR, `.${normalized}`);

  if (!candidate.startsWith(DIST_DIR + path.sep) && candidate !== DIST_DIR) {
    return null;
  }
  return candidate;
}

function sendCompressedOrRaw(req, res, filePath, stat, isIndexFallback) {
  const ext = path.extname(filePath).toLowerCase();
  const mime = MIME_TYPES[ext] || 'application/octet-stream';
  const etag = `W/"${stat.size.toString(16)}-${Math.floor(stat.mtimeMs).toString(16)}"`;

  setSecurityHeaders(res);
  res.setHeader('Content-Type', mime);
  res.setHeader('ETag', etag);

  const isHashedAsset = !isIndexFallback && filePath.includes(`${path.sep}assets${path.sep}`);
  res.setHeader(
    'Cache-Control',
    isIndexFallback || ext === '.html' || ext === '.webmanifest'
      ? 'no-cache, must-revalidate'
      : isHashedAsset
        ? 'public, max-age=31536000, immutable'
        : 'public, max-age=86400'
  );

  if (req.headers['if-none-match'] === etag) {
    res.statusCode = 304;
    res.end();
    return;
  }

  if (req.method === 'HEAD') {
    res.statusCode = 200;
    res.end();
    return;
  }

  const acceptEncoding = String(req.headers['accept-encoding'] || '');
  const shouldCompress = COMPRESSIBLE_EXTS.has(ext) && stat.size >= 1024;
  const stream = fs.createReadStream(filePath);

  stream.on('error', (err) => {
    console.error('[server] stream error:', err?.message || err);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ ok: false, error: 'Internal Server Error' }));
    } else {
      res.destroy();
    }
  });

  if (shouldCompress && acceptEncoding.includes('br')) {
    res.setHeader('Content-Encoding', 'br');
    res.setHeader('Vary', 'Accept-Encoding');
    const br = zlib.createBrotliCompress({
      params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 },
    });
    br.on('error', () => res.destroy());
    res.statusCode = 200;
    stream.pipe(br).pipe(res);
    return;
  }

  if (shouldCompress && acceptEncoding.includes('gzip')) {
    res.setHeader('Content-Encoding', 'gzip');
    res.setHeader('Vary', 'Accept-Encoding');
    const gzip = zlib.createGzip({ level: 6 });
    gzip.on('error', () => res.destroy());
    res.statusCode = 200;
    stream.pipe(gzip).pipe(res);
    return;
  }

  res.setHeader('Content-Length', stat.size);
  res.statusCode = 200;
  stream.pipe(res);
}

const server = http.createServer((req, res) => {
  try {
    const reqMethod = (req.method || 'GET').toUpperCase();
    const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = parsedUrl.pathname;

    if (pathname === '/healthz' || pathname === '/readyz') {
      const distReady = fs.existsSync(INDEX_FILE);
      setSecurityHeaders(res);
      res.statusCode = distReady ? 200 : 503;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.end(
        JSON.stringify({
          ok: distReady,
          uptimeSeconds: Math.round(process.uptime()),
          timestamp: new Date().toISOString(),
        })
      );
      return;
    }

    if (reqMethod !== 'GET' && reqMethod !== 'HEAD') {
      setSecurityHeaders(res);
      res.statusCode = 405;
      res.setHeader('Allow', 'GET, HEAD');
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ ok: false, error: 'Method Not Allowed' }));
      return;
    }

    const candidate = resolveSafeFile(pathname);
    if (!candidate) {
      setSecurityHeaders(res);
      res.statusCode = 400;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ ok: false, error: 'Bad Request' }));
      return;
    }

    let fileStat = null;
    if (fs.existsSync(candidate)) {
      const st = fs.statSync(candidate);
      if (st.isFile()) {
        fileStat = st;
      }
    }

    if (fileStat) {
      sendCompressedOrRaw(req, res, candidate, fileStat, false);
      return;
    }

    // SPA fallback for client routes (never mask missing asset extensions)
    if (path.extname(pathname)) {
      setSecurityHeaders(res);
      res.statusCode = 404;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ ok: false, error: 'Not Found' }));
      return;
    }

    if (fs.existsSync(INDEX_FILE)) {
      const indexStat = fs.statSync(INDEX_FILE);
      sendCompressedOrRaw(req, res, INDEX_FILE, indexStat, true);
      return;
    }

    setSecurityHeaders(res);
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ ok: false, error: 'Build output missing. Run npm run build.' }));
  } catch (err) {
    console.error('[server] request error:', err?.message || err);
    if (!res.headersSent) {
      setSecurityHeaders(res);
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ ok: false, error: 'Internal Server Error' }));
    } else {
      res.destroy();
    }
  }
});

// Tune HTTP timeouts for fast keep-alive performance and protection against stalled sockets.
server.keepAliveTimeout = 65_000;
server.headersTimeout = 66_000;
server.requestTimeout = 30_000;

server.on('clientError', (_err, socket) => {
  if (socket.writable) {
    socket.end('HTTP/1.1 400 Bad Request\r\n\r\n');
  }
});

server.on('error', (err) => {
  console.error('[server] fatal listen error:', err?.message || err);
  if (err && err.code === 'EADDRINUSE') {
    process.exit(1);
  }
});

server.listen(PORT, HOST, () => {
  console.log(`[server] Sabbah production server running on http://${HOST}:${PORT}`);
});

let shuttingDown = false;
function gracefulShutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`[server] Received ${signal}, draining connections...`);
  const forceTimer = setTimeout(() => {
    process.exit(0);
  }, 5_000);
  forceTimer.unref();
  server.close(() => {
    clearTimeout(forceTimer);
    process.exit(0);
  });
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
