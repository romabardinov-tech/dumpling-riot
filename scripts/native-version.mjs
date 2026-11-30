import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=path=>readFile(root+path,'utf8');
const {version}=JSON.parse(await read('package.json'));
assert.match(version,/^\d+\.\d+\.\d+$/);
const [major,minor,patch]=version.split('.').map(Number);
assert.ok(minor<1000&&patch<1000&&major<2100);
const build=major*1000000+minor*1000+patch;
assert.ok(build>0&&build<=2100000000);
const platform=process.argv[2];
if(platform==='android'){
 const file='android/app/build.gradle';
 let gradle=await read(file);
 for(const [pattern,replacement] of [[/^(\s*versionCode\s+)\d+\s*$/m,'$1'+build],[/^(\s*versionName\s+)"[^"]+"\s*$/m,'$1"'+version+'"']]){
  assert.match(gradle,pattern,'Unexpected Android version template');
  gradle=gradle.replace(pattern,(_,prefix)=>prefix+(replacement.includes('"')?'"'+version+'"':build));
 }
 await writeFile(root+file,gradle);
}else if(platform==='ios'){
 // Apple CFBundleVersion allows at most four digits in its first component,
 // two digits each in the following components.
 assert.ok(major<9999&&minor<100&&patch<100,'iOS build components out of range');
 // Major must be positive. Reserve a positive leading component for pre-1.0 builds.
 console.log('MARKETING_VERSION='+version);
 console.log('CURRENT_PROJECT_VERSION='+(major+1)+'.'+minor+'.'+patch);
}else throw Error('Expected android or ios');
