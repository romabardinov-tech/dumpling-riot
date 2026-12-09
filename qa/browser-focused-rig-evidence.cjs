'use strict';
// Controlled enemy renderer contact sheets. Not live timing, collision, or subjective art acceptance.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..'),out=path.join(root,'browser-results','focused-rig-evidence');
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
const rows=[];
const groups=['kitchen','basement','forest','portals'];
const report=()=>fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({controlledPoseFixtures:true,liveAttacks:false,artReviewRequired:true,rows},null,2));
async function main(){
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+server.address().port+'/',browser=await chromium.launch({headless:true});
 try{
  for(const group of groups){
   const context=await browser.newContext({viewport:{width:1366,height:768},deviceScaleFactor:1,reducedMotion:'no-preference'});
   const page=await context.newPage(),errors=[],assetErrors=[];
   page.on('pageerror',e=>errors.push(String(e)));
   page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(url))assetErrors.push(r.url().slice(url.length)+': '+r.status())});
   page.on('requestfailed',r=>{if(r.url().startsWith(url))assetErrors.push(r.url().slice(url.length)+': '+r.failure()?.errorText)});
   try{
    await page.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>cb.name==='frame'?0:raf(cb)});
    await page.goto(url,{waitUntil:'load'});await page.waitForFunction(()=>typeof state!=='undefined'&&state==='menu');
    const fixtures=await page.evaluate(group=>{
     setLanguage('en');tutorialEnabled=false;campaignMode=false;coop=false;onlineMode=false;selectedChar='scar';selectedMap=group==='portals'?'kitchen':group;selectedModifier='classic';selectedContract='normal';
     startGame();if(state!=='game')throw Error('fixture did not start game');horrorFx=true;if(reduceMotion)throw Error('unexpected reduced motion');updateHud();render();
     const specs=[...bossRoster,...hiddenBosses,finalBossProfile];
     window.__bossFixture=f=>{
      if(f.portal){
       const spec=dimensionSpec(soloRun,f.round,selectedMap);if(!spec||spec.kind!=='portal')throw Error('missing portal spec');
       wave=f.round;portalPaintingWarm(spec);
       // Renderer-only dimension context; use actual dimensionMob constructor.
       dimension={spec,difficulty:dimensionDifficulty(spec,f.round)};
       const idx=f.lane===2?spec.count-1:f.lane;
       const e=dimensionMob(spec,idx,f.round,{x:player.x,y:player.y});
       e.dimensionMob.phase=f.phase;e.hp=e.maxhp*[1,.45,.18][f.phase-1];
       if(e.dimensionMob.variant!==f.lane||!portalPaintingKey(e,spec))throw Error('incorrect portal variant');
       return e;
      }
      dimension=null;wave=30;
      const p=specs.find(x=>x.id===f.id),e=makeBoss(30,p);
      e.stage=f.phase;e.hp=e.maxhp*[1,.45,.18][f.phase-1];e.artSeed=29;
      if(e.bossId!==f.id||bossStageFor(e)!==f.phase)throw Error('incorrect boss fixture');
      return e;
     };
     if(group==='portals')return [25,50,75,100].flatMap(round=>[{portal:true,round,lane:0,phase:1},{portal:true,round,lane:1,phase:1},...[1,2,3].map(phase=>({portal:true,round,lane:2,phase}))]);
     return specs.filter(p=>p.map===group||p.id===12&&group==='kitchen').flatMap(p=>[1,2,3].map(phase=>({id:p.id,phase})));
    },group);
    await page.waitForLoadState('networkidle',{timeout:30000});
    if(await page.evaluate(()=>state==='pause'))await page.locator('#resumeBtn').click();
    await page.waitForFunction(()=>state==='game');
    for(const f of fixtures.filter(f=>f.portal?f.lane===0:f.id>=12)){
     const key=f.portal?'rift-'+f.round+'-lane-'+f.lane+'-phase-'+f.phase:'boss-'+f.id+'-phase-'+f.phase;
     await page.evaluate(f=>{
      const e=window.__bossFixture(f);drawEnemy(e);
      if(f.portal)portalPaintingLoad(portalPortraits[portalPaintingKey(e,dimension.spec)].atlas);
      else {
       const q=f.id===12?sourceArtForms[f.phase-1]:hiddenFormsMotion[f.id][f.phase-1];
       for(const key of [q.main,q.body,q.part,q.tentacle,q.core].filter(Boolean))loadConceptFauna(key);
      }
     },f);
     await page.waitForLoadState('networkidle',{timeout:30000});
     await page.waitForFunction(f=>{
      if(f.portal){
       const a=portalPortraits[f.round+'-0-1'];return portalPaintingReady(portalPaintingLoad(a.atlas));
      }
      const q=f.id===12?sourceArtForms[f.phase-1]:hiddenFormsMotion[f.id][f.phase-1];
      return [q.main,q.body,q.part,q.tentacle,q.core].filter(Boolean).every(key=>loadConceptFauna(key)?.state==='ready');
     },f,{timeout:15000});
     const result=await page.evaluate(f=>{
      const source=document.getElementById('game'),cell=320,cols=8,scale=1.2;
      if(ctx.canvas!==source||source.width<cell||source.height<cell)throw Error('invalid actor raster');
      const sheet=document.createElement('canvas');sheet.width=cell*cols;sheet.height=4*(cell+22);
      const g=sheet.getContext('2d');g.fillStyle='#242027';g.fillRect(0,0,sheet.width,sheet.height);
      const samples=[];
      // Lane zero is an ordinary portal actor, not a keeper with its own dimension cast.
      const probe=window.__bossFixture(f),kind=f.portal?(squadAttackProfiles[probe.type]?.[0]==='ranged'?'projectile':'contact'):'special';
      const asset=f.portal?{parts:portalPortraits[portalPaintingKey(probe,dimension.spec)].parts.map(p=>p.role),type:probe.type}:{layers:f.id===12?['main','body','tentacle','core']:['main','body','part']};
      const center={x:player.x,y:player.y};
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
        if(data[i]!==36||data[i+1]!==32||data[i+2]!==39){pixels++;if(x===0||y===0||x===cell-1||y===cell-1)border++}
        for(let k=0;k<4;k++)hash=Math.imul(hash^data[i+k],16777619)>>>0;
       }
       if(pixels<30)throw Error('blank boss frame');
       const ox=col*cell,oy=row*(cell+22);g.drawImage(source,0,0,cell,cell,ox,oy,cell,cell);g.fillStyle='#ded7d1';g.font='12px monospace';g.fillText(label+' '+(dir>0?'R':'L')+' '+t.toFixed(2),ox+5,oy+cell+15);
       const beat=hostileBeat(e);
       const rig=f.portal?portalPortraitPose(e,beat,false):hostileBossPose(e,bossStageFor(e),beat);
       samples.push({label,dir,t,pixels,border,hash,beat:beat?{kind:beat.kind,wind:beat.wind,hit:beat.hit,recover:beat.recover}:null,rig});
      }
      for(let face=0;face<2;face++){
       const dir=face===0?1:-1;horrorTime=10+face*10;
       player.x=center.x+dir*90;player.y=center.y;
       const e=window.__bossFixture(f);e.x=center.x;e.y=center.y;e.animCue=0;e.attack=1;
       for(let col=0;col<cols;col++){
        horrorTime=11+face*10+col*.10;e.phase=col*Math.PI/4;e.x+=dir*4;capture(e,face*2,col,dir,'motion',col*.10);
       }
       horrorTime=13+face*10;e.animCue=2;
       const event=hostileEmit(e,kind,dir>0?0:Math.PI);
       if(!event||!Number.isFinite(event.max))throw Error('missing presentation event');
       for(let col=0;col<cols;col++){
        const t=event.max*col/7;horrorTime=event.t+t;e.phase=event.t*2+t*3;e.animCue=col===7?0:2;capture(e,face*2+1,col,dir,kind,t);
       }
      }
      player.x=center.x;player.y=center.y;
      return {png:sheet.toDataURL('image/png').split(',')[1],samples,kind,asset};
     },f);
     assert.equal(result.samples.length,32);
     const walks=[1,-1].map(dir=>new Set(result.samples.filter(s=>s.label==='motion'&&s.dir===dir).map(s=>s.hash)).size);
     const releases=[1,-1].map(dir=>new Set(result.samples.filter(s=>s.label===result.kind&&s.dir===dir).map(s=>s.hash)).size);
     fs.writeFileSync(path.join(out,key+'.png'),Buffer.from(result.png,'base64'));
     assert.deepEqual(errors,[],'runtime errors');assert.deepEqual(assetErrors,[],'asset errors');
     const row={...f,key,frames:result.samples.length,kind:result.kind,asset:result.asset,walks,releases,borderFrames:result.samples.filter(s=>s.border>0).length,samples:result.samples};rows.push(row);report();
     console.log(JSON.stringify({key,frames:row.frames,kind:row.kind,asset:row.asset,walks,releases,borderFrames:row.borderFrames}));
    }
   }catch(e){rows.push({group,error:String(e),errors,assetErrors});report();throw e}
   finally{await context.close()}
  }
  assert.equal(rows.length,13);
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
