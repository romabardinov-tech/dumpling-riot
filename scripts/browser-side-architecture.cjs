'use strict';
// Visual fixtures use the real gate, renderer and terrain caches; no simulated playthrough.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'browser-results/side-architecture');
const engine=process.argv[4]||'chromium',pw=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const mobile=process.argv.includes('--mobile');
function writeCapture(name,data){
 const buffer=Buffer.from(data,'base64');
 // WebKit can return PNG when canvas WebP encoding isn't supported.
 const ext=buffer.toString('ascii',0,4)==='RIFF'?'webp':'png';
 fs.writeFileSync(path.join(out,name+'.'+ext),buffer);
}
const server = require('./environment-server.cjs')(root);
async function run(){
 fs.mkdirSync(out,{recursive:true});await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 const browser=await pw[engine].launch(),page=await browser.newPage({
  viewport:mobile?{width:844,height:390}:{width:960,height:540},deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile,
  reducedMotion:'no-preference'});
 const errors=[],rows=[];page.on('pageerror',err=>errors.push(String(err)));
 try{
  await page.addInitScript(()=>{let seed=39041;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
   const raf=requestAnimationFrame;window.requestAnimationFrame=cb=>cb.name==='frame'?0:raf(cb);});
  await page.goto('http://127.0.0.1:'+server.address().port);
  await page.waitForFunction(()=>typeof state!=='undefined'&&state==='menu');
  const modules=await page.evaluate(async()=>{
   if(typeof sideArchitecture==='undefined')return null;
   await sideArchitecture.decode();
   return [sideArchitecture.naturalWidth,sideArchitecture.naturalHeight];
  });
  if(!process.argv.includes('--baseline'))assert.deepEqual(modules,[960,576]);
  const maps=['kitchen','basement','foodcourt','slaughter','cemetery','forest'];
  const jobs=[...maps.map(map=>({kind:'route',map})),...maps.map(map=>({kind:'chamber',map,w:10})),
    ...[25,50,75,100].map(w=>({kind:'portal',map:'kitchen',w})),
    ...['scar','vesa','nyx','pelmage','assassin','golem','warden','revenant'].map(hero=>({kind:'memory',map:'kitchen',hero,w:3}))];
  for(const job of jobs){
   const cameraPosition=await page.evaluate(({kind,map,hero,w})=>{
    if(state!=='menu')goMenu(); selectedMap=map; selectedChar=hero||'scar';
    if(hero==='warden')meta.campaignWins=1;
    if(hero==='revenant'&&!journal.includes('boss:13'))journal.push('boss:13');
    campaignMode=false;coop=false;onlineMode=false;setTutorialEnabled(false);startGame();horrorTime=4.25;
    if(hero&&soloRun.hero!==hero)throw Error('Missing hero fixture '+hero);
    if(kind==='route'){
     const event={map,stage:'done',w:1,x:player.x,y:player.y};
     event.route=makeSecretRoute(event,arena,[]);if(!event.route)throw Error('Missing route '+map);
     secretEncounter=event;Object.assign(camera,event.route.entry);player.x=camera.x;player.y=camera.y-16;
    }else{
     if(kind==='memory')soloRun.campaign=newCampaign(map);
     wave=w;soloRun.cleared=w;waveState='clear';
     const spec=dimensionSpec(soloRun,w,map);if(spec?.kind!==kind)throw Error('Wrong dimension '+kind);
     refinedChamberSelected(spec);portalPaintingWarm(spec);
     dimensionGate={x:player.x,y:player.y,spec};if(!enterDimension())throw Error('Failed to enter '+kind);
     if(kind==='chamber'){camera.x=(arena.l+arena.r)/2;camera.y=arena.t+16;}
     if(kind==='portal'){const [x,y]=livingWorldSpecs[spec.mark].points[0];camera.x=x;camera.y=y-10;}
     if(kind==='memory'){const [x,y]=memoryStages[hero].p;camera.x=x;camera.y=y;}
    }
    updateHud();render();return [camera.x,camera.y];
   },job);
   await page.waitForLoadState('networkidle');
   if(job.kind==='chamber')await page.waitForFunction(()=>refinedChambers[nightChamberSet(dimension.spec).id].ready);
   await page.evaluate(()=>render());
   const collect=()=>page.evaluate(()=>{render();return ctx.canvas.toDataURL('image/webp',.94).split(',')[1]});
   const name=job.kind+'-'+(job.hero||job.w&&job.kind==='portal'&&job.w||job.map);
   writeCapture(name,await collect());
   if(job.kind==='portal'||job.kind==='route'){
    await page.evaluate(()=>{horrorTime+=.75;if(secretEncounter?.route)secretEncounter.route.hold=.50;});
    writeCapture(name+'-open',await collect());
   }
   // Emulate the interval between a valid WebP header and the final bytes.
   // The next render must replace a fallback even if the room stays open.
   if(modules&&(job.kind==='chamber'||job.kind==='portal')){
    await page.evaluate(kind=>{
     const status=()=>kind==='chamber'?nightChamberCache.get(dimension)?.bayArt:refinedWorldCache.get(dimension)?.footingArt;
     Object.defineProperty(sideArchitecture,'complete',{configurable:true,value:false});
     try{
      render();
      if(status()!==false)throw Error('Partial atlas cached as complete in '+kind);
     }finally{delete sideArchitecture.complete}
     render();
     if(!status())throw Error('Completed atlas did not refresh '+kind);
    },job.kind);
   }
   let frameCount=0;
   if(modules&&job.kind!=='memory'){
    const frames=await page.evaluate(kind=>{
     const v2=typeof worksSlots!=='undefined';
     if(v2){
      const cache=()=>kind==='chamber'?nightChamberCache.get(dimension):kind==='portal'?refinedWorldCache.get(dimension):terrainCache;
      const kit=cache()?.kit;
      if(!kit?.complete||kit.naturalWidth!==1152||kit.naturalHeight!==1536)throw Error('V2 environment missing '+kind);
      Object.defineProperty(kit,'complete',{configurable:true,value:false});
      try{
       render();
       if(cache()?.kit)throw Error('Incomplete artwork used in '+kind);
      }finally{delete kit.complete}
      render();
      if(cache()?.kit!==kit)throw Error('Recovered environment not used '+kind);
     }
     if(kind==='chamber'&&!nightChamberCache.get(dimension)?.bayArt)throw Error('Missing chamber bay');
     if(kind==='portal'&&!refinedWorldCache.get(dimension)?.footingArt)throw Error('Missing rift footing');
     const sheet=document.createElement('canvas'),source=ctx.canvas;
     sheet.width=240*4;sheet.height=136*4;
     const g=sheet.getContext('2d'),samples=new Set(),cells=[];
     if(kind==='route'){
      secretEncounter.route.hold=0;
      // Keep the hero within the real 18-unit radius while exposing the moving hatch.
      player.x=camera.x+17;player.y=camera.y-5;
     }
     const original=CanvasRenderingContext2D.prototype.drawImage;
     CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
      if(image===sideArchitecture&&args[0]===drSecretIds.indexOf(selectedMap)*160)cells.push(args[1]/96);
      if(v2&&image===worksSlots.hatches?.image&&args[1]===drSecretIds.indexOf(selectedMap)*96)cells.push(2+args[0]/128);
      return original.call(this,image,...args);
     };
     try{
      for(let i=0;i<16;i++){
       horrorTime=4.25+(kind==='route'?0:i/8);
       if(kind==='route'&&i>0)secretRouteStep(secretEncounter.route,player,.042,false);
       render();
       const width=kind==='route'?.32:.5;
       const sy=kind==='chamber'?.09:kind==='route'?.29:.14;
       const tx=240*(i%4),ty=136*Math.floor(i/4);
       g.drawImage(source,source.width*(1-width)/2,source.height*sy,source.width*width,source.height*width,tx,ty,240,136);
       const raw=g.getImageData(tx,ty,240,136).data;
       let sig=0;for(let j=0;j<raw.length;j+=4)sig=(Math.imul(sig,31)+raw[j]+raw[j+1])>>>0;
       samples.add(sig);
      }
      if(kind==='route'){
       if(![2,3,4,5].every(n=>cells.includes(n)))throw Error('Missing hold frame '+cells);
       const route=secretEncounter.route,fx=horrorFx;
       try{
        for(const blocked of [true,false]){
         cells.length=0;route.blocked=blocked;horrorFx=blocked;render();
         if(!cells.length||cells.some(n=>n!==2))throw Error('Unstable blocked or static hatch '+cells);
        }
       }finally{route.blocked=false;horrorFx=fx}
       const atlases=[sideArchitecture,drSecretAtlas,drSecretIdle];
       if(v2){
        const hatch=worksSlots.hatches.image;
        if(!hatch.complete||hatch.naturalWidth!==512||hatch.naturalHeight!==576)throw Error('V2 hatch missing');
        // Validate all four V1 hold poses too, with the new sheet unavailable.
        Object.defineProperty(hatch,'complete',{configurable:true,value:false});
        const held=route.hold;
        try{
         cells.length=0;
         for(const hold of [0,.2,.4,.6]){route.hold=hold;render()}
         if(![2,3,4,5].every(n=>cells.includes(n)))throw Error('Incomplete fallback hatch animation');
        }finally{delete hatch.complete;route.hold=held}
        atlases.push(hatch);
       }
       // A discovered route must still mark the floor if all art packs failed.
       const sample=document.createElement('canvas').getContext('2d');
       sample.translate(32-route.entry.x,32-route.entry.y);
       try{
        for(const atlas of atlases)Object.defineProperty(atlas,'naturalWidth',{configurable:true,value:0});
        drawPassageCacheRoute(sample,route,{x:route.entry.x-32,y:route.entry.y-32,w:64,h:64});
        if(!sample.getImageData(32,32,1,1).data[3])throw Error('No fallback for a revealed route');
       }finally{for(const atlas of atlases)delete atlas.naturalWidth}
      }
     }finally{CanvasRenderingContext2D.prototype.drawImage=original}
     return {count:samples.size,image:sheet.toDataURL('image/webp',.94).split(',')[1]};
    },job.kind);
    frameCount=frames.count;assert.ok(frameCount>=4,'No visible animation in '+name);
    writeCapture(name+'-frames',frames.image);
   }
   rows.push({...job,camera:cameraPosition,frameCount});console.log(name,cameraPosition,frameCount);
  }
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(out,'scenes.json'),JSON.stringify({seed:39041,engine:browser.version(),viewport:page.viewportSize(),modules,rows,errors},null,2));
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
