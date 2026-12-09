'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const pkg = JSON.parse(read('package.json'));
const expected = 'dumpling-riot-v' + pkg.version.replace(/^0\./, '').replace(/\./g, '-');
const actual = read('sw.js').match(/const CACHE='([^']+)'/);
if (!actual || actual[1] !== expected && !actual[1].startsWith(expected + '-')) throw Error('Cache/package version mismatch: expected ' + expected);
const html = read('index.html');
const fallbackEdition = html.match(/id="coldEdition">[^<]* · ([\d.]+)<\/span>/);
const localizedEdition = html.match(/coldEdition:L\("[^"]* · ([\d.]+)","[^"]* · ([\d.]+)"\)/);
if (!fallbackEdition || !localizedEdition || [fallbackEdition[1], localizedEdition[1], localizedEdition[2]].some(v => v !== pkg.version)) throw Error('Menu/package version mismatch: expected ' + pkg.version);
const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
if (!scripts.some(m => m[1].trim())) throw Error('No inline game script');
for (const m of scripts) if (m[1].trim()) new Function(m[1]);
const tests = fs.readdirSync(path.join(root, 'tests'), { withFileTypes: true })
  .filter(f => f.isFile() && f.name.endsWith('.cjs')).map(f => f.name).sort();
if (!tests.length) throw Error('No test suites discovered');
const failures = [];
for (const name of tests) {
  console.log('\n=== ' + name + ' ===');
  const result = spawnSync(process.execPath, [path.join(root, 'tests', name)], {
    cwd: root, stdio: 'inherit', timeout: 120000
  });
  if (result.error || result.status !== 0) failures.push(name + ': ' + (result.error?.message || result.signal || result.status));
}
console.log('\nSuites: ' + (tests.length - failures.length) + '/' + tests.length + ' passed.');
for (const failure of failures) console.error('FAIL ' + failure);
if (failures.length) process.exitCode = 1;
