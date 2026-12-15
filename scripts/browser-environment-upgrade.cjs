'use strict';
// node scripts/browser-environment-upgrade.cjs <ce6b166-root> <candidate-root> <output> [passes=2] [frames=12] [--install]
// --install also runs the clean installation audit in a separate context.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const http=require('node:http'),crypto=require('node:crypto');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const audit=require('./browser-pwa-audit.cjs');
const [baseDir,candidateDir,outDir,...args]=process.argv.slice(2);
const [passes=2,frames=12]=args.filter(a=>!a.startsWith('--')).map(Number);
assert.ok([passes,frames].every(n=>Number.isSafeInteger(n)&&n>0));
const root=path.resolve(candidateDir),base=path.resolve(baseDir),out=path.resolve(outDir);
const digest=b=>crypto.createHash('sha256').update(b).digest('hex');
const cacheOf=dir=>fs.readFileSync(path.join(dir,'sw.js'),'utf8').match(/^const CACHE='([^']+)'/m)?.[1];
const oldCache='dumpling-riot-v82-39-environment-2',cache=cacheOf(root);
assert.equal(cacheOf(base),oldCache);
assert.ok(cache&&cache!==oldCache,'expected a new build cache');
const cases=[
 ...audit.maps.map(map=>({kind:'arena',map,id:map})),
 ...audit.maps.map(map=>({kind:'chamber',map,id:'room-'+map,w:10})),
 ...audit.portals.map((id,i)=>({kind:'portal',id,w:25*(i+1),map:'kitchen'}))
];
const report={oldCache,cache,passes,frames,attempts:{},errors:[],runs:[]};
let origin=base,offline=false;
const prefix='/dumpling-riot/';
const mime={'.html':'text/html;charset=utf-8','.js':'application/javascript','.png':'image/png','.webp':'image/webp',
 '.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{
 let name;
 try{name=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname)}
 catch{return res.writeHead(400).end()}
 if(offline){
  report.attempts[name]=(report.attempts[name]||0)+1;
  req.socket.destroy();return;
 }
 if(!name.startsWith(prefix))return res.writeHead(404).end();
 const file=path.resolve(origin,name.slice(prefix.length)||'index.html');
 if(!file.startsWith(origin+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile())return res.writeHead(404).end();
 res.setHeader('content-type',mime[path.extname(file)]||'application/octet-stream');
 fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res);
});

// Record only string IDs, never hold on to the underlying image or canvas objects.
function traceDraws(){
 const original=CanvasRenderingContext2D.prototype.drawImage;
 window.studioDrawn=new Set();
 CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
  const result=original.call(this,image,...args);
  if(image instanceof HTMLImageElement && image.src.includes('/assets/environment-v2/'))
   studioDrawn.add(image.src.split('/').pop().split('.')[0]);
  return result;
 };
}

async function scene({kind,map,id,w,frames}){
 if(state!=='menu')throw Error('missing menu before '+id);
 studioDrawn.clear();
 selectedMap=map;selectedChar='scar';campaignMode=onlineMode=coop=false;
 setTutorialEnabled(false);startGame();player.inv=999;
 let event;
 if(w){
  wave=w;soloRun.cleared=w;waveState='clear';
  if(!offerDimension()||dimensionGate.spec.kind!==kind||!enterDimension())throw Error('failed to enter '+id);
 }else{
  event={map,stage:'done',w:1,x:player.x,y:player.y};
  event.route=makeSecretRoute(event,arena,[]);
  if(!event.route)throw Error('missing route '+id);
 }
 const slot=kind==='arena'?'arena':'side';
 const terrain=()=>kind==='arena'?terrainCache:kind==='chamber'?nightChamberCache.get(dimension):refinedWorldCache.get(dimension);
 const ready=()=>worksSlots[slot]?.id===id && terrain()?.kit===worksSlots[slot].image &&
  terrain().kit.complete && terrain().kit.naturalWidth===1152 && terrain().kit.naturalHeight===1536;
 const expected=[id];
 if(kind==='arena')expected.push('wings','hatches');
 if(kind==='chamber'&&map==='basement')expected.push('fan');
 if(kind==='chamber'&&map==='slaughter')expected.push('press');
 const end=performance.now()+20000;
 for(;;){
  if(state!=='game')throw Error('game stopped in '+id);
  if(kind==='arena'){
   Object.assign(camera,event.route.entry);
   secretEncounter=event;
  }else if(kind==='chamber'){
   camera.x=(arena.l+arena.r)/2;camera.y=arena.t+16;
  }
  render();
  if(event)secretEncounter=null;
  if(ready()&&expected.every(k=>studioDrawn.has(k)))break;
  if(performance.now()>end)throw Error('missing V2 for '+id+' / draws '+[...studioDrawn].join(',')+' / slots '+Object.keys(worksSlots));
  await new Promise(requestAnimationFrame);
 }
 // The real game loop continues while we observe these display callbacks.
 for(let i=0;i<frames;i++)await new Promise(requestAnimationFrame);
 if(state!=='game'||!ready())throw Error('lost V2 while active '+id);
 const describe=()=>Object.fromEntries(Object.entries(worksSlots).map(([k,v])=>[k,v.id]));
 const active=describe(),drawn=[...studioDrawn].sort();
 goMenu();
 return {id,drawn,active,menu:describe()};
}

function slots(state){
 for(const [key,id] of Object.entries(state)){
  if(key==='arena')assert.ok(audit.maps.includes(id),id);
  else if(key==='side')assert.ok(audit.portals.includes(id)||audit.maps.some(map=>'room-'+map===id),id);
  else{assert.ok(['fan','press','wings','hatches'].includes(key),key);assert.equal(key,id)}
 }
 assert.ok(Object.keys(state).length<=6);
}
async function run(){
 fs.mkdirSync(out,{recursive:true});
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 const url='http://127.0.0.1:'+server.address().port+'/',scope=new URL(prefix,url).href;
 const browser=await chromium.launch({args:['--enable-precise-memory-info']});
 report.browser=browser.version();
 const save=()=>fs.writeFileSync(path.join(out,'upgrade.json'),JSON.stringify(report,null,2)+'\n');
 try{
  if(args.includes('--install')){
   origin=root;await audit(browser,url,out,root);report.freshInstall=true;origin=base;
  }
  const context=await browser.newContext({serviceWorkers:'allow',viewport:{width:1280,height:720}});
  const page=await context.newPage();
  page.setDefaultTimeout(60000);
  page.on('pageerror',err=>report.errors.push(err.message));
  const baseline=await page.goto(scope,{waitUntil:'load'});
  assert.equal(digest(await baseline.body()),digest(fs.readFileSync(path.join(base,'index.html'))));
  await page.evaluate(async()=>{await navigator.serviceWorker.register('./sw.js')});
  await page.waitForFunction(()=>navigator.serviceWorker.controller?.state==='activated');
  assert.deepEqual(await page.evaluate(()=>caches.keys()),[oldCache]);
  await page.locator('#languageSelect').selectOption('ru');
  origin=root;
  await page.evaluate(async()=>{
   window.oldWorker=navigator.serviceWorker.controller;
   await (await navigator.serviceWorker.ready).update();
  });
  await page.waitForFunction(()=>navigator.serviceWorker.controller!==oldWorker && navigator.serviceWorker.controller?.state==='activated');
  assert.deepEqual(await page.evaluate(()=>caches.keys()),[cache]);
  report.updated=true;
  await page.addInitScript(traceDraws);
  await context.setOffline(true);offline=true;
  const navigation=await page.goto(scope+'index.html?offline=1',{waitUntil:'load'});
  assert.ok(navigation.ok()&&navigation.fromServiceWorker());
  report.offlineHtml=digest(await navigation.body());
  assert.equal(report.offlineHtml,digest(fs.readFileSync(path.join(root,'index.html'))));
  await page.waitForFunction(()=>typeof state!=='undefined'&&state==='menu'&&typeof worksSlots!=='undefined'&&sideArchitectureReady());
  assert.equal(await page.locator('#languageSelect').inputValue(),'ru');
  report.offline=true;
  const start=Date.now();
  for(let i=1;i<=passes;i++){
   const drawn=new Set(),rows=[];
   for(const test of cases){
    const row=await page.evaluate(scene,{...test,frames});
    slots(row.active);slots(row.menu);
    row.drawn.forEach(id=>drawn.add(id));rows.push(row);
   }
   assert.deepEqual([...drawn].sort(),Object.keys(audit.sizes).sort());
   const heap=await page.evaluate(()=>performance.memory.usedJSHeapSize);
   report.runs.push({pass:i,heap,rows});
   assert.deepEqual(report.errors,[]);save();
   console.log('Offline V2 pass',i,'worlds',rows.length,'drawn atlases',drawn.size,'heap',heap);
  }
  report.seconds=(Date.now()-start)/1000;
  // Verify file bytes only after the actual rendering test, avoiding a prewarmed decode.
  report.studio=await audit.checkStudio(page,cache,root);
  assert.deepEqual(Object.keys(report.attempts).filter(k=>k.includes('/assets/environment-v2/')),[]);
  assert.deepEqual(report.errors,[]);
  report.pass=true;console.log('Verified cached assets',report.studio.assets.length,'cache entries',report.studio.entryCount);
 }catch(e){report.errors.push(String(e));throw e}
 finally{save();await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
