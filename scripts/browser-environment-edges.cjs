'use strict';
// Paired, fixed-camera production renderer captures, not a balance run.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
// Arguments: baseline web root, baseline plates report.json, output directory
const root=path.resolve(__dirname,'..');
const serverFor=require('./environment-server.cjs');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const sites=JSON.parse(fs.readFileSync(process.argv[3],'utf8')).rows;
const seed=920103;
const out=path.resolve(process.argv[4]);
const digest=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
async function shoot(browser,folder,side){
 const server=serverFor(folder);
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const dir=path.join(out,side);fs.mkdirSync(dir,{recursive:true});
 const report={browser:browser.version(),source:digest(path.join(folder,'index.html')),seed,rows:[],errors:[]};
 try{
  for(const entry of [...sites,...[25,50,75,100].map(w=>({w,id:'kitchen'}))]){
   const page=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:1,serviceWorkers:'block'});
   page.on('pageerror',e=>report.errors.push(e.message));
   page.on('response',r=>{if(r.status()>=400&&r.url().includes('/assets/'))report.errors.push(r.url())});
   try{
    await page.addInitScript(seed=>{
     let n=seed;
     Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
     const raf=requestAnimationFrame.bind(window);
     window.requestAnimationFrame=cb=>cb.name==='frame'?0:raf(cb);
    },seed);
    await page.goto('http://127.0.0.1:'+server.address().port+'/');
    await page.waitForFunction(()=>typeof state!=='undefined'&&state==='menu');
    await page.evaluate(({id,w})=>{
      selectedChar='scar';selectedMap=id;selectedContract='normal';selectedModifier='classic';
      campaignMode=false;onlineMode=false;coop=false;horrorFx=true;setTutorialEnabled(false);startGame();
      wave=w||25;soloRun.cleared=wave-(w?0:1);
      if(w){
       waveState='clear';
       if(!offerDimension()||!enterDimension())throw Error('portal '+w);
      }else{
       beginWave();resetBossCinema();
       if(!boss||!enemies.includes(boss))throw Error('boss '+id);
       boss.stage=2;boss.hp=boss.maxhp*.5;
      }
      if(!mazeActive())throw Error('No active grid');
      player.inv=0;horrorTime=4.25;waveTime=4.25;
      render();
    },entry);
    await page.waitForLoadState('networkidle');
    for(const direction of entry.w?['north','west','south','east']:['fixture','center']){
      const meta=await page.evaluate(({direction,entry})=>{
       const {l,r,t,b}=arena,xx=(l+r)/2,yy=(t+b)/2, f=entry.fixture;
       const [tx,ty]={north:[xx,t],west:[l,yy],south:[xx,b],east:[r,yy],
         fixture:[f?.x+42,f?.y+59],center:[1280,720]}[direction];
       const nodes=mazeNodes.map(mazeCenter);
       const near=(x,y)=>(a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y);
       const q=nodes.sort(near(tx,ty))[0];
       Object.assign(player,q);player.serverX=q.x;player.serverY=q.y;
       camera.x=clamp(q.x,W/2,world.w-W/2);camera.y=clamp(q.y,H/2,world.h-H/2);
       hazards=[];rings=[];particles=[];texts=[];shake=0;
       if(!entry.w){
        const target=nodes.filter(n=>Math.hypot(q.x-n.x,q.y-n.y)>110&&mazeCanHit(n.x,n.y,q.x,q.y)).sort(near(q.x-140,q.y+10))[0];
        if(!target)throw Error('No boss position '+entry.id);
        Object.assign(boss,target);boss.arenaTrapStage=0;
        if(!tryBossArenaTrap(boss,player))throw Error('No trap '+entry.id+' '+direction);
        const spots=nodes.filter(n=>Math.abs(n.x-q.x)<213&&Math.abs(n.y-q.y)<103&&Math.hypot(n.x-q.x,n.y-q.y)>61&&Math.hypot(n.x-target.x,n.y-target.y)>56);
        let i=0;
        for(const e of enemies)if(e!==boss&&spots.length){
         const j=Math.floor(spots.length*((++i*.618034)%1));
         Object.assign(e,spots.splice(j,1)[0]);
        }
       }else if(direction==='south')dimensionAttack(dimension);
       if(hazards.length)updateHazards(.33);
       updateHud();render();
       const visible=enemies.filter(e=>!e.dead&&Math.abs(e.x-camera.x)<W/2&&Math.abs(e.y-camera.y)<H/2);
       if(!entry.w&&!visible.includes(boss))throw Error('Boss outside camera '+entry.id);
       return {camera:[camera.x,camera.y],player:[q.x,q.y],mask:mazeFloor.reduce((h,n)=>(Math.imul(h,31)+n)>>>0,1),
         world:mazeGeometryId,view:[W,H],boss:boss?[boss.bossId,boss.x,boss.y]:null,wave,
         visible:visible.map(e=>[e.type,e.x,e.y]),hazards:hazards.map(h=>[h.kind,h.x,h.y,h.radius])};
      },{direction,entry});
      await page.waitForLoadState('networkidle');
      const result=await page.evaluate(()=>{
       render();
       const img=(dimension?refinedWorldCache.get(dimension):terrainCache)?.kit;
       return {kit:img?[img.naturalWidth,img.naturalHeight]:null,bytes:ctx.canvas.toDataURL('image/webp',.94).split(',')[1]};
      });
      if(side==='after')assert.deepEqual(result.kit,[1152,1536],entry.id+' V2 atlas unavailable');
      const name=(entry.w?'portal-'+entry.w:entry.id)+'-'+direction;
      fs.writeFileSync(path.join(dir,name+'.webp'),Buffer.from(result.bytes,'base64'));
      report.rows.push({name,...meta});
    }
    console.log(side,entry.w||entry.id,report.rows.length);
   }finally{await page.close()}
  }
  assert.deepEqual(report.errors,[]);
  assert.equal(report.source,digest(path.join(folder,'index.html')),'Source changed during capture');
  fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(report,null,2));
  return report;
 }finally{server.close()}
}
(async()=>{
 const browser=await chromium.launch();
 try{
  const before=await shoot(browser,path.resolve(process.argv[2]),'before');
  const after=await shoot(browser,root,'after');
  assert.deepEqual(before.rows,after.rows);
  console.log('Matched camera, player, hazards, visible enemies, boss, wave and grid in',before.rows.length,'pairs');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
