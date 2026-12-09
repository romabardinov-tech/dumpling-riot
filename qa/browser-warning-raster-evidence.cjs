'use strict';
// Controlled enemy renderer contact sheets. Not live timing, collision, or subjective art acceptance.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..'),profile=process.argv[2]||'desktop',out=path.join(root,'browser-results','warning-raster-evidence-'+profile);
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
const mobile=profile==='phone';assert.ok(mobile||profile==='desktop');
const scenes=[...['kitchen','basement','foodcourt','slaughter','cemetery','forest'].map(map=>({map,round:0})),...[25,50,75,100].map(round=>({map:'kitchen',round}))],rows=[];
const report=()=>fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({profile,controlledStress:true,deviceBenchmark:false,contrastMetric:'difference attributable to final warning layer, not a perceptual accessibility score',rows},null,2));
async function main(){
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+server.address().port+'/',browser=await chromium.launch({headless:true});
 try{
  for(const scene of scenes){
   const context=await browser.newContext({viewport:mobile?{width:568,height:320}:{width:1366,height:768},deviceScaleFactor:mobile?2:1,isMobile:mobile,hasTouch:mobile,reducedMotion:'no-preference'});
   const page=await context.newPage(),errors=[],assetErrors=[];
   const key=scene.round?'portal-'+scene.round:scene.map;
   page.on('pageerror',e=>errors.push(String(e)));
   page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(url))assetErrors.push(r.url().slice(url.length)+': '+r.status())});
   page.on('requestfailed',r=>{if(r.url().startsWith(url))assetErrors.push(r.url().slice(url.length)+': '+r.failure()?.errorText)});
   try{
    await page.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>cb.name==='frame'?0:raf(cb)});
    await page.goto(url,{waitUntil:'load'});await page.waitForFunction(()=>typeof state!=='undefined'&&state==='menu');
    await page.evaluate(({map,round})=>{
     let seed=8129+round;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
     setLanguage('en');tutorialEnabled=false;campaignMode=false;coop=false;onlineMode=false;selectedChar='scar';selectedMap=map;selectedModifier='classic';selectedContract='normal';
     startGame();if(state!=='game')throw Error('scene start failed');
     if(round){wave=round;soloRun.cleared=round;waveState='clear';if(!offerDimension()||!enterDimension())throw Error('portal entry failed')}
     else {wave=100;for(let i=0;i<48;i++){const a=i*TAU/48,d=45+(i%6)*11;spawnEnemy(null,{x:player.x+Math.cos(a)*d,y:player.y+Math.sin(a)*d})}}
     player.inv=999;horrorTime=4;waveState='fighting';shake=0;
     for(let i=0;i<96;i++){const a=i*TAU/96,d=24+(i%9)*9;projectiles.push({x:player.x+Math.cos(a)*d,y:player.y+Math.sin(a)*d,vx:Math.cos(a)*100,vy:Math.sin(a)*100,life:2,r:3,damage:10,pierce:99,color:'#ef7777',enemy:true})}
     for(let i=0;i<32;i++){const a=i*TAU/32;rings.push({x:player.x+Math.cos(a)*70,y:player.y+Math.sin(a)*70,r:18,max:30,color:'#ff9860',life:.8,maxlife:1,artHero:'scar',artSlot:0,element:'fire'})}
     spawnParticles(player.x,player.y,COMBAT_FX.particles,'#efaa75');
     if(round)dimensionAttack(dimension);
     else for(let i=0;i<12;i++){const a=i*TAU/12,d=24+(i%3)*16;scheduleHazard(player.x+Math.cos(a)*d,player.y+Math.sin(a)*d,22,10,1.3,null,map==='foodcourt'?null:map)}
     if(!hazards.some(h=>h.damage>0&&h.remaining>0))throw Error('no damaging warnings');
     updateHud();render();
    },scene);
    await page.waitForLoadState('networkidle',{timeout:30000});
    if(await page.evaluate(()=>state==='pause'))await page.locator('#resumeBtn').click();
    await page.waitForFunction(()=>state==='game');
    const result=await page.evaluate(()=>{
     const canvas=document.getElementById('game'),samples=[];
     const original=paintHazardReadability,random=Math.random;
     const valid=h=>h.remaining>0&&h.damage>0&&h.radius>0&&!h.source?.dead&&h.kind!=='foodcourt';
     const active=hazards.filter(valid);
     if(!active.length)throw Error('no eligible hazards');
     try{
      for(const quality of ['high','low','off']){
       livingQuality=quality;
       for(const fraction of [.85,.50,.15]){
        for(const h of active)h.remaining=h.duration*fraction;
        const seen=new Map();
        const raster=()=>{let seed=4201;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);render();return ctx.getImageData(0,0,canvas.width,canvas.height).data};
        paintHazardReadability=original;raster();
        paintHazardReadability=function(g,h,...args){
         if(valid(h)){const m=g.getTransform();seen.set(h,{x:m.a*h.x+m.c*h.y+m.e,y:m.b*h.x+m.d*h.y+m.f,rx:Math.hypot(m.a,m.b)*h.radius,ry:Math.hypot(m.c,m.d)*h.radius})}
         return original(g,h,...args);
        };
        const before=JSON.stringify(active.map(h=>[h.x,h.y,h.radius,h.remaining,h.damage]));
        const full=raster();
        paintHazardReadability=function(g,h,...args){if(!valid(h))return original(g,h,...args)};
        const without=raster();
        paintHazardReadability=original;
        const repeats=raster();
        if(JSON.stringify(active.map(h=>[h.x,h.y,h.radius,h.remaining,h.damage]))!==before)throw Error('render mutated warning state');
        let drift=0;for(let i=0;i<full.length;i+=4)if(Math.max(Math.abs(full[i]-repeats[i]),Math.abs(full[i+1]-repeats[i+1]),Math.abs(full[i+2]-repeats[i+2]))>10)drift++;
        const perWarning=[];
        for(const [h,p] of seen){
         if(p.x-p.rx<15||p.x+p.rx>canvas.width-15||p.y-p.ry<20||p.y+p.ry>canvas.height-20)continue;
         let changed=0,stable=0,total=0;
         for(let y=Math.max(0,Math.floor(p.y-p.ry-4));y<Math.min(canvas.height,Math.ceil(p.y+p.ry+4));y++)for(let x=Math.max(0,Math.floor(p.x-p.rx-4));x<Math.min(canvas.width,Math.ceil(p.x+p.rx+4));x++){
          const radial=Math.hypot((x-p.x)/p.rx,(y-p.y)/p.ry);if(radial<.78||radial>1.18)continue;
          const i=(y*canvas.width+x)*4;total++;
          const diff=Math.max(Math.abs(full[i]-without[i]),Math.abs(full[i+1]-without[i+1]),Math.abs(full[i+2]-without[i+2]));
          const noise=Math.max(Math.abs(full[i]-repeats[i]),Math.abs(full[i+1]-repeats[i+1]),Math.abs(full[i+2]-repeats[i+2]));
          if(noise<=10){stable++;if(diff>=20)changed++}
         }
         perWarning.push({kind:h.kind,radius:h.radius,total,stable,changed});
        }
        if(!seen.size||!perWarning.length)throw Error('missing fully visible warning samples');
        samples.push({quality,fraction,eligible:active.length,drawn:seen.size,drift,perWarning,zeroSignal:perWarning.filter(p=>p.changed===0).length});
       }
      }
     }finally{paintHazardReadability=original;Math.random=random;livingQuality='high';render()}
     return {samples,particles:particles.length,particleCap:COMBAT_FX.particles,projectiles:projectiles.length,rings:rings.length};
    });
    assert.equal(result.samples.length,9);assert.ok(result.particles<=result.particleCap);assert.deepEqual(errors,[]);assert.deepEqual(assetErrors,[]);
    await page.screenshot({path:path.join(out,key+'.png')});
    rows.push({key,...result});report();console.log(JSON.stringify({key,samples:result.samples.length,fullyVisible:result.samples.reduce((a,b)=>a+b.perWarning.length,0),zeroSignal:result.samples.reduce((a,b)=>a+b.zeroSignal,0),driftMax:Math.max(...result.samples.map(x=>x.drift))}));
   }catch(e){rows.push({key,error:String(e),errors,assetErrors});report();throw e}
   finally{await context.close()}
  }
  assert.equal(rows.length,10);
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
