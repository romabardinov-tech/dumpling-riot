'use strict';
// Same loopback origin for captures and timings. Point it at a complete checkout of either build.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const types = {'.html':'text/html; charset=utf-8', '.js':'text/javascript', '.png':'image/png',
  '.svg':'image/svg+xml', '.webp':'image/webp', '.webmanifest':'application/manifest+json'};

module.exports = root => http.createServer((req, res) => {
  let name;
  try { name = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
  catch { return res.writeHead(400).end(); }
  const file = path.resolve(root, '.' + (name === '/' ? '/index.html' : name));
  if (!file.startsWith(root + path.sep) || !fs.statSync(file, {throwIfNoEntry:false})?.isFile()) {
    return res.writeHead(404).end();
  }
  res.setHeader('content-type', types[path.extname(file)] || 'application/octet-stream');
  fs.createReadStream(file).on('error', () => res.destroy()).pipe(res);
});
