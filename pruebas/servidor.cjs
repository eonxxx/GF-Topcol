/* Servidor estático que imita GitHub Pages: el sitio vive en /GF-Topcol/ y lo que no existe responde 404.html. */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');

const RAIZ = path.resolve(__dirname, '..');
const BASE = '/GF-Topcol/';
const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.xml': 'application/xml', '.txt': 'text/plain' };

function iniciar() {
  const srv = http.createServer((req, res) => {
    const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let archivo = null;
    if (url.startsWith(BASE)) {
      let rel = url.slice(BASE.length);
      if (rel === '' || rel.endsWith('/')) rel += 'index.html';
      const abs = path.resolve(RAIZ, rel);
      if (abs.startsWith(RAIZ + path.sep) && fs.existsSync(abs) && fs.statSync(abs).isFile()) archivo = abs;
    }
    if (!archivo) {
      res.writeHead(404, { 'content-type': TIPOS['.html'] });
      return res.end(fs.readFileSync(path.join(RAIZ, '404.html')));
    }
    res.writeHead(200, { 'content-type': TIPOS[path.extname(archivo)] || 'application/octet-stream' });
    fs.createReadStream(archivo).pipe(res);
  });
  return new Promise((ok) => srv.listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${srv.address().port}${BASE}`, cerrar: () => new Promise((c) => srv.close(c)) })));
}
module.exports = { iniciar };
