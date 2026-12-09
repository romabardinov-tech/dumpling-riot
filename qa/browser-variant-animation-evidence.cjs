'use strict';
// Controlled enemy renderer contact sheets. Not live timing, collision, or subjective art acceptance.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..'),out=path.join(root,'browser-results','variant-animation-evidence');
fs.mkdirSync(out,{recursive:true});
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.json':'application/json','.webmanifest':'application/manifest+json','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{
 try{
  const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/dumpling-riot\//,'/');
  const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return}
  res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);
 }catch(e){res.writeHead(400);res.end()}
});
const maps=['kitchen','basement','foodcourt','slaughter','cemetery','forest'],rows=[];
const report=()=>fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({controlledPoseFixtures:true,realVariantConstructors:true,liveAttacks:false,artReviewRequired:true,rows},null,2));
async function main(){
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+server.address().port+'/',browser=await chromium.launch({headless:true});
 try{
  for(const map of maps){
   const context=await browser.newContext({viewport:{width:1366,height:768},deviceScaleFactor:1,reducedMotion:'no-preference'});
   const page=await context.newPage(),errors=[],assetErrors=[];
   page.on('pageerror',e=>errors.push(String(e)));
   page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(url))assetErrors.push(r.url().slice(url.length)+': '+r.status())});
   page.on('requestfailed',r=>{if(r.url().startsWith(url))assetErrors.push(r.url().slice(url.length)+': '+r.failure()?.errorText)});
   try{
    await page.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>cb.name==='frame'?0:raf(cb)});
    await page.goto(url,{waitUntil:'load'});await page.waitForFunction(()=>typeof state!=='undefined'&&state==='menu');
    const roster=await page.evaluate(map=>{
     setLanguage('en');tutorialEnabled=false;campaignMode=false;coop=false;onlineMode=false;selectedChar='scar';selectedMap=map;selectedModifier='classic';selectedContract='normal';
     startGame();if(state!=='game')throw Error('failed to start '+map);
     horrorFx=true;if(reduceMotion)throw Error('unexpected reduced motion');
     updateHud();render();
     wave=11;
     window.__variantFixture=variant=>{
      const pool=arenaEnemyPool(map,11),type=variant==='elite'?pool.at(-1):variant==='champion'?championProfiles[map].type:variant==='mutant'?mutantProfiles[map].type:pool[0];
      const e=makeArenaEnemy(type,player.x,player.y,11,()=>.42);
      e.artWave=11;e.artSeed=29;
      if(variant==='elite'&&!empowerElite(e,map))throw Error('elite creation failed');
      if(variant==='champion'&&!empowerChampion(e,map,11))throw Error('champion creation failed');
      if(variant==='mutant'&&!empowerMutant(e,map))throw Error('mutant creation failed');
      if(variant==='strain'){
       const original=Math.random;strainCount=0;
       try{Math.random=()=>0;maybeRareStrain(e)}finally{Math.random=original}
       if(e.rareStrain!==map)throw Error('rare strain creation failed');
      }
      const key=hostileVariantKey(e,null,map);
      if(!key)throw Error('no real variant renderer for '+map+' '+variant);
      return e;
     };
     return ['elite','champion','mutant','strain'];
    },map);
    await page.waitForLoadState('networkidle',{timeout:30000});
    if(await page.evaluate(()=>state==='pause'))await page.locator('#resumeBtn').click();
    await page.waitForFunction(()=>state==='game');
    assert.equal(roster.length,4);
    for(const type of roster){
     // Warm the actual renderer so delayed assets do not masquerade as animation.
     await page.evaluate(type=>{const e=window.__variantFixture(type);drawEnemy(e)},type);
     await page.waitForLoadState('networkidle',{timeout:30000});
     const result=await page.evaluate(type=>{
      const source=document.getElementById('game'),cell=256,cols=8,scale=1.2,background=[36,32,39];
      if(ctx.canvas!==source||source.width<cell||source.height<cell)throw Error('invalid actor raster');
      const sheet=document.createElement('canvas');sheet.width=cell*cols;sheet.height=4*(cell+22);
      const g=sheet.getContext('2d');g.fillStyle='#242027';g.fillRect(0,0,sheet.width,sheet.height);
      const samples=[];
      // A contact/ranged event fixture probes presentation, not actual attack eligibility.
      const map=selectedMap,kind=type==='elite'?'elite':type==='champion'?'champion':type==='mutant'?({kitchen:'mutant-death',basement:'mutant-trap',foodcourt:'heal',slaughter:'mutant-rush',cemetery:'armor',forest:'mutant-trap'})[map]:({echo:'strain',shell:'armor',regen:'regen'})[rareStrainProfiles[map].kind];
      function capture(e,row,col,dir,label,t){
       ctx.save();
       try{
        ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.fillStyle='#242027';ctx.fillRect(0,0,cell,cell);
        ctx.beginPath();ctx.rect(0,0,cell,cell);ctx.clip();ctx.translate(cell/2,cell*.72);ctx.scale(scale,scale);ctx.translate(-Math.round(e.x),-Math.round(e.y));
        drawEnemy(e);
       }finally{ctx.restore()}
       const data=ctx.getImageData(0,0,cell,cell).data;let pixels=0,border=0,hash=2166136261;
       for(let y=0;y<cell;y++)for(let x=0;x<cell;x++){
        const i=(y*cell+x)*4;
        if(data[i]!==background[0]||data[i+1]!==background[1]||data[i+2]!==background[2]){pixels++;if(x===0||y===0||x===cell-1||y===cell-1)border++}
        for(let k=0;k<4;k++)hash=Math.imul(hash^data[i+k],16777619)>>>0;
       }
       if(pixels<30)throw Error('blank frame '+type+' '+label);
       const ox=col*cell,oy=row*(cell+22);g.drawImage(source,0,0,cell,cell,ox,oy,cell,cell);g.fillStyle='#ded7d1';g.font='12px monospace';g.fillText(label+' '+(dir>0?'R':'L')+' '+t.toFixed(2),ox+5,oy+cell+15);
       samples.push({label,dir,t,pixels,border,hash});
      }
      for(let f=0;f<2;f++){
       horrorTime=10+f*10;
       const dir=f===0?1:-1,e=window.__variantFixture(type);
       e.animCue=0;e.attack=1;
       for(let col=0;col<cols;col++){
        horrorTime=11+f*10+col*.10;e.phase=col*Math.PI/4;e.x+=dir*5;
        capture(e,f*2,col,dir,'walk',col*.10);
       }
       horrorTime=13+f*10;e.animCue=2;e.attack=1;const event=hostileEmit(e,kind,dir>0?0:Math.PI);
       if(!event||!Number.isFinite(event.max))throw Error('missing registered presentation event');
       for(let col=0;col<cols;col++){
        const t=event.max*col/7;horrorTime=event.t+t;e.phase=0;e.animCue=col===7?0:2;
        capture(e,f*2+1,col,dir,kind,t);
       }
      }
      return {png:sheet.toDataURL('image/png').split(',')[1],samples,kind};
     },type);
     assert.equal(result.samples.length,32);
     const walks=[1,-1].map(dir=>new Set(result.samples.filter(s=>s.label==='walk'&&s.dir===dir).map(s=>s.hash)).size);
     const releases=[1,-1].map(dir=>new Set(result.samples.filter(s=>s.label===result.kind&&s.dir===dir).map(s=>s.hash)).size);
     fs.writeFileSync(path.join(out,map+'-'+type+'.png'),Buffer.from(result.png,'base64'));
     assert.deepEqual(errors,[],'runtime errors');assert.deepEqual(assetErrors,[],'asset errors');
     const row={map,type,kind:result.kind,frames:result.samples.length,walks,releases,borderFrames:result.samples.filter(s=>s.border>0).length,samples:result.samples};rows.push(row);report();
     console.log(JSON.stringify({map,type,frames:row.frames,walks,releases,borderFrames:row.borderFrames}));
    }
   }catch(e){rows.push({map,error:String(e),errors,assetErrors});report();throw e}
   finally{await context.close()}
  }
  assert.equal(rows.length,24);
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
