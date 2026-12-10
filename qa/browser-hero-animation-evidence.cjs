'use strict';
// Controlled renderer contact sheets. Not live timing, collision, or subjective art acceptance.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..'),out=path.join(root,'browser-results','hero-animation-evidence');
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
const heroes=['scar','vesa','nyx','pelmage','assassin','golem','warden','revenant'],rows=[];
const report=()=>fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({controlledPoseFixtures:true,liveAttacks:false,artReviewRequired:true,coverageMetric:'RGB difference from known background',rows},null,2));
async function main(){
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+server.address().port+'/',browser=await chromium.launch({headless:true});
 try{
  for(const hero of heroes){
   const context=await browser.newContext({viewport:{width:1366,height:768},deviceScaleFactor:1,reducedMotion:'no-preference'});
   const page=await context.newPage(),errors=[],assetErrors=[];
   page.on('pageerror',e=>errors.push(String(e)));
   page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(url))assetErrors.push(r.url().slice(url.length)+': '+r.status())});
   page.on('requestfailed',r=>{if(r.url().startsWith(url))assetErrors.push(r.url().slice(url.length)+': '+r.failure()?.errorText)});
   try{
    await page.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>cb.name==='frame'?0:raf(cb)});
    await page.goto(url,{waitUntil:'load'});await page.waitForFunction(()=>typeof state!=='undefined'&&state==='menu');
    await page.evaluate(hero=>{
     setLanguage('en');tutorialEnabled=false;campaignMode=false;coop=false;onlineMode=false;selectedChar=hero;selectedMap='kitchen';selectedModifier='classic';selectedContract='normal';
     if(hero==='warden')meta.campaignWins=Math.max(1,meta.campaignWins);
     if(hero==='revenant'&&!journal.includes('boss:13'))journal.push('boss:13');
     startGame();if(state!=='game'||player.charId!==hero)throw Error('wrong hero: '+hero);
     horrorFx=true;if(reduceMotion)throw Error('unexpected reduced-motion context');updateHud();render();
    },hero);
    await page.waitForLoadState('networkidle',{timeout:30000});
    if(await page.evaluate(()=>state==='pause'))await page.locator('#resumeBtn').click();
    await page.waitForFunction(()=>state==='game');
    // Exercise every weapon renderer first to permit lazy artwork requests.
    await page.evaluate(()=>{for(let slot=0;slot<4;slot++){weapon=slot;player.recoilSlot=slot;player.recoilT=.09;player.recoilAim=0;render()}});
    await page.waitForLoadState('networkidle',{timeout:30000});
    // Require the real rig and held atlas before testing attachment; do not silently accept fallback art.
    await page.waitForFunction(hero=>{
     const entry=hero==='vesa'?vesaBattleArt:armoryLoaded[hero]?.body||conceptHeroArt[hero];
     const atlas=hero==='scar'?scarfArmsAtlas:hero==='vesa'?vesaArmsAtlas:armoryLoaded[hero]?.atlas;
     return entry?.state==='ready'&&entry.rig?.parts.some(p=>p.role==='hand')&&atlas?.complete&&atlas.naturalWidth>0;
    },hero,{timeout:15000});
    const result=await page.evaluate(hero=>{
     const source=document.getElementById('game'),ch=chars.find(x=>x.id===hero);
     if(!ch||ctx.canvas!==source)throw Error('missing real actor renderer');
     const cell=256,cols=8,scale=1.6;
     if(source.width<cell||source.height<cell)throw Error('source raster too small');
     const sheet=document.createElement('canvas');sheet.width=cols*cell;sheet.height=10*(cell+22);
     const g=sheet.getContext('2d');g.fillStyle='#242027';g.fillRect(0,0,sheet.width,sheet.height);
     const samples=[];
     function capture(row,col,slot,aim,phase,recoil,kind){
      weapon=slot;player.aim=aim;player.recoilAim=aim;player.recoilSlot=slot;player.recoilT=recoil;
      player.animMotion=kind==='walk'?1:0;player.animPhase=phase;
      player.vx=kind==='walk'?Math.cos(aim)*(player.speed||80):0;player.vy=0;
      horrorTime=2+phase/6;player.x=0;player.y=0;player.dash=0;player.hurtT=0;
      ctx.save();
      try{
       ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.fillStyle='#242027';ctx.fillRect(0,0,cell,cell);
       ctx.beginPath();ctx.rect(0,0,cell,cell);ctx.clip();
       ctx.translate(cell/2,cell*.72);ctx.scale(scale,scale);
       drawHero(player,ch);
      }finally{ctx.restore()}
      const data=ctx.getImageData(0,0,cell,cell).data;
      let opaque=0,border=0,hash=2166136261; // changed RGB pixels, not alpha: game canvas is opaque
      for(let y=0;y<cell;y++)for(let x=0;x<cell;x++){
       const i=(y*cell+x)*4;if(data[i]!==36||data[i+1]!==32||data[i+2]!==39){opaque++;if(x===0||y===0||x===cell-1||y===cell-1)border++}
       for(let k=0;k<4;k++)hash=Math.imul(hash^data[i+k],16777619)>>>0;
      }
      if(opaque<30)throw Error('blank actor frame '+hero+' '+slot+' '+kind);
      const ox=col*cell,oy=row*(cell+22);
      g.drawImage(source,0,0,cell,cell,ox,oy,cell,cell);
      g.fillStyle='#ded7d1';g.font='12px monospace';g.fillText(kind+' '+slot+' '+(aim===0?'R':'L')+' '+(kind==='walk'?phase.toFixed(2):recoil.toFixed(3)),ox+5,oy+cell+15);
      samples.push({kind,slot,aim,phase,recoil,opaque,border,hash});
     }
     for(let face=0;face<2;face++){
      const aim=face*Math.PI;
      for(let col=0;col<cols;col++)capture(face,col,0,aim,col*Math.PI/4,0,'walk');
      for(let slot=0;slot<4;slot++)for(let col=0;col<cols;col++)capture(2+face*4+slot,col,slot,aim,0,[0,.14,.12,.10,.08,.05,.02,0][col],'recoil');
     }
     // Observe actual Canvas draw calls, not a second implementation of weapon pose equations.
     const gripEvidence=[];
     const entry=hero==='vesa'?vesaBattleArt:armoryLoaded[hero]?.body||conceptHeroArt[hero];
     const hand=entry.rig.parts.find(p=>p.role==='hand');
     const atlas=hero==='scar'?scarfArmsAtlas:hero==='vesa'?vesaArmsAtlas:armoryLoaded[hero].atlas;
     const grip=hero==='scar'?[302,173]:hero==='vesa'?[152,146]:armoryAssets[hero].grip;
     const originalDraw=ctx.drawImage;
     const matrixPoint=(x,y)=>{const p=ctx.getTransform().transformPoint({x,y});return [p.x,p.y]};
     let observed;
     ctx.drawImage=function(img,...args){
      if(observed&&img===hand.bit&&args.length===4){
       const [dx,dy,dw,dh]=args;
       observed.hand.push(matrixPoint(dx+(grip[0]-hand.x)*dw/img.width,dy+(grip[1]-hand.y)*dh/img.height));
      }
      if(observed&&img===atlas)observed.atlasCalls.push({args:args.slice(),origin:matrixPoint(0,0)});
      if(observed&&img===atlas&&args.length===8){
       const [sx,sy,sw,sh,dx,dy,dw,dh]=args;
       // The registered handle is the destination origin of the held atlas.
       if(sx===observed.slot*sw&&sy===0&&dx===(hero==='scar'?-14:-18)&&dy===-sh/2&&dw===sw&&dh===sh)observed.weapon.push(matrixPoint(0,0));
      }
      return originalDraw.call(this,img,...args);
     };
     try{
      for(let dir=0;dir<8;dir++)for(let slot=0;slot<4;slot++)for(const recoil of [0,.14,.112,.07,.028]){
       const aim=dir*Math.PI/4;
       weapon=slot;player.aim=aim;player.recoilAim=aim;player.recoilSlot=slot;player.recoilT=recoil;
       player.x=0;player.y=0;player.animMotion=.8;player.animPhase=dir*.7;
       player.vx=Math.cos(aim)*80;player.vy=Math.sin(aim)*80;
       player.dash=0;player.hurtT=0;horrorTime=4+dir*.2;
       observed={slot,hand:[],weapon:[],atlasCalls:[]};
       ctx.save();try{
        ctx.setTransform(1,0,0,1,cell/2,cell*.72);ctx.scale(scale,scale);drawHero(player,ch);
       }finally{ctx.restore()}
       const {hand:hh,weapon:ww,atlasCalls}=observed;observed=null;
       const released=hero==='scar'&&slot===1&&recoil>0&&1-recoil/.14<.79;
       const distance=hh.length===1&&ww.length===1?Math.hypot(hh[0][0]-ww[0][0],hh[0][1]-ww[0][1])/scale:null;
       gripEvidence.push({dir,slot,recoil,released,handCalls:hh.length,weaponCalls:ww.length,atlasCalls,distance});
      }
     }finally{observed=null;ctx.drawImage=originalDraw}
     let lantern=null;
     if(hero==='warden'){
      const c=document.createElement('canvas');c.width=c.height=160;const g=c.getContext('2d');
      const rows=[];
      for(const low of [false,true])for(const aim of [0,Math.PI/4,Math.PI/2,Math.PI,Math.PI*1.5]){
       g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,160,160);g.translate(80,80);
       paintWardenLight(g,aim,low,.5);
       const q=wardenLightShape(aim,low,.5),data=g.getImageData(0,0,160,160).data;
       let maxAlpha=0,pixels=0,maxForward=0,behind=0;
       for(let y=0;y<160;y++)for(let x=0;x<160;x++){
        const a=data[(y*160+x)*4+3];if(!a)continue;pixels++;maxAlpha=Math.max(maxAlpha,a);
        const forward=(x+.5-80)*Math.cos(aim)+(y+.5-80)*Math.sin(aim);
        maxForward=Math.max(maxForward,forward);if(forward<9)behind++;
       }
       if(pixels<50||maxAlpha>Math.ceil(q.alpha*255)+2||maxForward>q.length+1||behind)throw Error('lantern light escaped opacity or geometry limits');
       rows.push({aim,low,pixels,maxAlpha,maxForward,behind});
      }
      lantern=rows;
     }
     return {png:sheet.toDataURL('image/png').split(',')[1],samples,lantern,gripEvidence};
    },hero);
    const {png,samples,lantern,gripEvidence}=result; if(hero==='warden')assert.equal(lantern.length,10);
    assert.equal(samples.length,80);
    assert.equal(gripEvidence.length,160);
    const gripIssues=gripEvidence.filter(x=>x.handCalls!==1||x.weaponCalls!==(x.released?0:1)||(!x.released&&(x.distance===null||x.distance>.25)));
    const gripCounts={};
    for(const x of gripEvidence){const key=x.handCalls+'/'+x.weaponCalls+'/'+x.atlasCalls.length+'/'+(x.released?'released':'held');gripCounts[key]=(gripCounts[key]||0)+1;}
    console.log(JSON.stringify({hero,gripCounts,firstIssue:gripIssues[0]??null,measuredDistances:gripEvidence.filter(x=>x.distance!==null).length}));
    // Report suspected mismatches separately: a pivot discrepancy is not subjective art acceptance.
    console.log(JSON.stringify({hero,gripSamples:gripEvidence.length,gripIssues:gripIssues.length,maxDistance:Math.max(0,...gripEvidence.map(x=>x.distance??0))}));
    const walks=[0,Math.PI].map(aim=>new Set(samples.filter(s=>s.kind==='walk'&&s.aim===aim).map(s=>s.hash)).size);
    assert.ok(walks.every(n=>n>1),'static walk renderer');
    const attackVariation=[];
    for(const aim of [0,Math.PI])for(let slot=0;slot<4;slot++){
     const n=new Set(samples.filter(s=>s.kind==='recoil'&&s.aim===aim&&s.slot===slot).map(s=>s.hash)).size;
     attackVariation.push({aim,slot,distinctFrames:n});
    }
    fs.writeFileSync(path.join(out,hero+'.png'),Buffer.from(png,'base64'));
    assert.deepEqual(errors,[],'runtime errors');assert.deepEqual(assetErrors,[],'asset errors');
    rows.push({hero,frames:samples.length,walks,attackVariation,borderFrames:samples.filter(s=>s.border>0).length,samples,lantern,gripEvidence,gripIssues,errors,assetErrors});report();
    console.log(JSON.stringify({hero,frames:samples.length,walks,attackVariation,borderFrames:rows.at(-1).borderFrames,lantern}));
   }catch(e){rows.push({hero,error:String(e),errors,assetErrors});report();throw e}
   finally{await context.close()}
  }
  assert.equal(rows.length,heroes.length);
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
