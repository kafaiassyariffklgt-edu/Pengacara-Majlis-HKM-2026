/* serve.mjs — pelayan statik kecil untuk ujian tempatan.
   Jalankan: node serve.mjs   (atau double-click start.bat)
   Fail tunggal Skrip-Pengacara.html tidak memerlukan pelayan ini. */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT) || 5173;
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2'
};

function tolak(res, kod, mesej) {
  res.writeHead(kod, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(mesej);
}

const pelayan = http.createServer(function (req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return tolak(res, 405, 'Kaedah tidak dibenarkan');
  }

  let url;
  try {
    url = decodeURIComponent((req.url || '/').split('?')[0]);
  } catch (e) {
    return tolak(res, 400, 'URL tidak sah');
  }

  if (url === '/') url = '/index.html';

  const fail = path.resolve(root, '.' + url);
  const relatif = path.relative(root, fail);
  if (relatif.startsWith('..') || path.isAbsolute(relatif)) {
    return tolak(res, 403, 'Akses ditolak');
  }

  let stat;
  try {
    stat = fs.statSync(fail);
  } catch (e) {
    return tolak(res, 404, 'Tidak dijumpai');
  }

  if (!stat.isFile()) return tolak(res, 404, 'Tidak dijumpai');

  res.writeHead(200, {
    'Content-Type': mime[path.extname(fail).toLowerCase()] || 'application/octet-stream',
    'Content-Length': stat.size,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });

  if (req.method === 'HEAD') return res.end();

  fs.createReadStream(fail)
    .on('error', function () { res.destroy(); })
    .pipe(res);
});

pelayan.on('error', function (e) {
  if (e.code === 'EADDRINUSE') {
    console.error('❌ Port ' + port + ' sedang digunakan. Tutup pelayan lain atau set PORT.');
  } else {
    console.error('❌ Pelayan gagal: ' + e.message);
  }
  process.exit(1);
});

pelayan.listen(port, function () {
  console.log('Buka http://localhost:' + port);
});
