import assert from 'node:assert/strict';
import {readFile,stat} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
assert.equal(process.argv.length,3,'Usage: node scripts/check-native-assets.mjs PACKAGED_PUBLIC_DIRECTORY');
const bundled=resolve(process.argv[2]),www=resolve(root,'www');
const names=['index.html','build-profile.json','privacy.html','manifest.webmanifest','icon-v38-180.png','icon-v38-192.png','icon-v38-512.png'];
const hash=b=>createHash('sha256').update(b).digest('hex');
for(const name of names){
 const expected=await readFile(resolve(www,name)),actual=await readFile(resolve(bundled,name));
 assert.ok(actual.length>0,name);assert.equal(hash(actual),hash(expected),'Stale/missing native asset: '+name);
}
const profile=JSON.parse(await readFile(resolve(bundled,'build-profile.json'),'utf8'));
const html=await readFile(resolve(bundled,'index.html'),'utf8');
assert.equal(profile.profile,'offline-release');
assert.equal(hash(html),profile.htmlSha256);
assert.match(html,/const ONLINE_COOP_ENABLED=false;/);
await assert.rejects(stat(resolve(bundled,'vendor/peerjs.min.js')),{code:'ENOENT'});
console.log('Packaged native offline assets verified: '+profile.version+' ('+names.length+' files).');
