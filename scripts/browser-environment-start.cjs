'use strict';
// A separate transition probe. Existing menu selection and direct start exercise
// different lazy-loading paths. Never mix these samples with steady-state FPS.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const crypto=require('node:crypto'),serverFor=require('./environment-server.cjs');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const [baseDir,candidateDir,file]=process.argv.slice(2);
const variants=[baseDir,candidateDir].map(root=>{
  root=path.resolve(root);
  return {server:serverFor(root),hash:crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'index.html'))).digest('hex')};
});
const approach=process.argv.includes('--approach');
const cases=approach?[
  ...['ash','circuit','mirror','heart'].map((id,i)=>({id,map:'kitchen',menu:true,wave:(i+1)*25})),
  ...['kitchen','basement','foodcourt','slaughter','cemetery','forest'].map(map=>({map,id:'room-'+map,menu:true,wave:10}))
]:[
  {id:'kitchen',menu:true},
  {id:'basement',menu:true},
  {id:'basement',menu:false},
  {id:'heart',menu:false}
];
async function run(browser,variant,test){
  const base=variants[variant],ctx=await browser.newContext({viewport:{width:1280,height:720},serviceWorkers:'block'});
  try{
    const page=await ctx.newPage(),errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    await page.addInitScript(test=>{
      let seed=820103;
      Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
      if(test.menu)localStorage.setItem('dumpling-riot-arena',test.map||test.id);
      const raf=requestAnimationFrame.bind(window);
      window.requestAnimationFrame=cb=>cb.name==='frame'?0:raf(cb);
    },test);
    await page.goto('http://127.0.0.1:'+base.server.address().port+'/',{waitUntil:'load'});
    await page.waitForFunction(()=>typeof state!=='undefined'&&state==='menu');
    const result=await page.evaluate(async({test,variant})=>{
      const portal=test.id==='heart'||!!test.wave,stagedMap=selectedMap;
      if(test.menu&&selectedMap!==(test.map||test.id))throw Error('map not preselected '+test.id);
      selectedChar='scar';selectedMap=test.map||(portal?'kitchen':test.id);
      selectedModifier='classic';selectedContract='normal';campaignMode=false;coop=false;onlineMode=false;horrorFx=true;
      let t0=performance.now(),preloaded=null;
      startGame();player.inv=999;
      if(portal){
        wave=test.wave||100;soloRun.cleared=wave;waveState='clear';
        if(!offerDimension())throw Error('portal unavailable');
        if(test.wave){
          // Leave time for the optional prefetch. Exclude wait and startGame
          // from this mode's transition time. No movement or extra physics.
          await new Promise(resolve=>setTimeout(resolve,350));
          if(variant){
            const slot=worksSlots.side;
            preloaded=slot?.id===test.id&&slot.image.complete&&slot.image.naturalWidth===1152;
          }
          t0=performance.now();
        }
        if(!enterDimension())throw Error('portal entry failed');
      }
      const terrain=()=>test.wave===10?nightChamberCache.get(dimension):portal?refinedWorldCache.get(dimension):terrainCache;
      const isReady=()=>{
        if(!terrain()?.canvas)return false;
        if(!variant)return true;
        const slot=worksSlots[portal?'side':'arena'];
        return slot?.id===test.id&&terrain().kit===slot.image&&slot.image.complete
          &&slot.image.naturalWidth===1152&&slot.image.naturalHeight===1536&&worksSlots.wings.image.naturalWidth===1024;
      };
      const submits=[],present=[],seen=new Set();
      let first=null,ready=null;
      for(let i=0;i<60;i++){
        if(i)await new Promise(requestAnimationFrame);
        const t=performance.now();render();const e=performance.now();
        first??=e;
        submits.push(+(e-t).toFixed(3));present.push(+(e-t0).toFixed(3));
        if(terrain()?.canvas)seen.add(terrain().canvas);
        if(isReady())ready??=e;
        if(ready&&i>=5)break;
      }
      if(!ready||!isReady())throw Error('expected painted terrain missing '+test.id);
      return {stagedMap,preloaded,firstMs:+(first-t0).toFixed(3),readyMs:+(ready-t0).toFixed(3),navigationToReadyMs:+ready.toFixed(3),
        delayMs:+(ready-first).toFixed(3),worstNextSubmitMs:Math.max(...submits.slice(1)),canvasCount:seen.size,
        camera:[camera.x,camera.y],enemies:enemies.length,grid:Array.from(mazeFloor).join(''),submits,present};
    },{test,variant});
    result.gridSha256=crypto.createHash('sha256').update(result.grid).digest('hex');delete result.grid;
    assert.deepEqual(errors,[]);
    return result;
  }finally{await ctx.close()}
}
async function main(){
  const repetitions=approach?1:3;
  const report={hashes:variants.map(v=>v.hash),repetitions,seed:820103,approachWaitMs:approach?350:0,rows:[]};
  const browser=await chromium.launch({args:['--enable-precise-memory-info']});
  report.browser=browser.version();
  try{
    for(const v of variants)await new Promise(resolve=>v.server.listen(0,'127.0.0.1',resolve));
    for(let trial=1;trial<=repetitions;trial++)for(const test of cases){
      const samples=[];
      for(const index of trial%2?[0,1]:[1,0])samples[index]=await run(browser,index,test);
      for(const key of ['stagedMap','camera','enemies','gridSha256'])assert.deepEqual(samples[0][key],samples[1][key],key);
      report.rows.push({...test,trial,samples});
      fs.writeFileSync(file,JSON.stringify(report,null,2)+'\n');
      if(approach&&process.argv.includes('--require-prefetch')){
        assert.ok(samples[1].preloaded,test.id+' not loaded at entry');
        assert.equal(samples[1].delayMs,0,test.id+' first render used fallback');
        assert.equal(samples[1].canvasCount,1,test.id+' created multiple terrain canvases');
      }
      console.log(trial,test.id,test.menu?'preselected':'direct',samples.map(s=>[s.firstMs,s.readyMs,s.canvasCount,s.worstNextSubmitMs]));
    }
  }finally{for(const v of variants)v.server.close();await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
