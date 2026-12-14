'use strict';
// Separate profile, outside the real-rAF benchmark. Counts main-canvas painting operations.
const fs = require('node:fs'), path = require('node:path');
const crypto = require('node:crypto'), assert = require('node:assert/strict');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const [rootArg, output] = process.argv.slice(2);
const root = path.resolve(rootArg);
const server = require('./environment-server.cjs')(root);
async function main(){
  const browser=await chromium.launch();
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const rows=[];
  try{
    for(const world of ['kitchen','basement','foodcourt','slaughter','cemetery','forest',25,50,75,100]){
      const context=await browser.newContext({viewport:{width:1280,height:720},deviceScaleFactor:1});
      try{
        const page=await context.newPage(),errors=[];
        page.on('pageerror',e=>errors.push(String(e)));
        await page.addInitScript(()=>{
          let seed=33897;
          Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
          const raf=requestAnimationFrame.bind(window);
          window.requestAnimationFrame=cb=>cb.name==='frame'?0:raf(cb);
        });
        await page.goto('http://127.0.0.1:'+server.address().port+'/');
        await page.evaluate(world=>{
          selectedChar='scar';selectedMap=typeof world==='string'?world:'kitchen';
          selectedModifier='classic';selectedContract='normal';campaignMode=false;coop=false;onlineMode=false;horrorFx=true;
          startGame();
          if(typeof world==='number'){
            wave=world;soloRun.cleared=world;waveState='clear';
            if(!offerDimension()||!enterDimension())throw Error('portal was not entered '+world);
          }
          render();
        },world);
        await page.waitForLoadState('networkidle');
        const row=await page.evaluate(()=>{
          // Warm terrain and cached lighting after optional image decoding.
          for(let i=0;i<5;i++)render();
          const grid=Array.from(mazeFloor).join('');
          const counts={}, methods=['drawImage','fill','stroke','fillRect','strokeRect','fillText','strokeText','putImageData','clearRect'];
          for(const method of methods){
            const original=ctx[method];counts[method]=0;
            ctx[method]=function(...args){counts[method]++;return original.apply(this,args)};
          }
          let floorCalls=0, floorTime=0;
          for(const name of ['paintBasementFullFX','paintKitchenFullFX','paintMallFullFX','nightMapFX','paintBasementMazeFX','paintKitchenMazeFX','paintFoodcourtMazeFX','paintFactoryMazeFX','paintCemeteryMazeFX','paintForestMazeFX','paintDimensionFloor','paintAshFX','paintCircuitFX','paintMirrorFX','paintHeartFX']){
            const original=window[name];
            window[name]=function(...args){
              const time=performance.now();
              try{return original.apply(this,args)}finally{floorCalls++;floorTime+=performance.now()-time}
            };
          }
          const poses=[{x:player.x,y:player.y},...([.25,.78].map(frac=>mazeCenter(mazeNodes[Math.floor(mazeNodes.length*frac)])))];
          const rings=120, staticSurfaces=new Set(), t=performance.now();
          for(let i=0;i<rings;i++){horrorTime+=1/60;Object.assign(camera,poses[Math.floor(i/40)]);render();if(terrainCache?.canvas)staticSurfaces.add(terrainCache.canvas)}
          const nativeBytes=[...staticSurfaces].reduce((sum,c)=>sum+c.width*c.height*4,0);
          const cost=performance.now()-t;
          return {grid,poses,passable:mazeNodes.length,draws:Object.fromEntries(Object.entries(counts).map(([m,n])=>[m,+(n/rings).toFixed(2)])),renderMeanMs:cost/rings,
            terrainDynamicMeanMs:floorTime/rings,terrainDynamicCallsPerFrame:floorCalls/rings,cacheRgbaBytes:nativeBytes,
            mainCanvas:[ctx.canvas.width,ctx.canvas.height],particles:particles.length};
        });
        assert.deepEqual(errors,[]);
        row.gridSha256=crypto.createHash('sha256').update(row.grid).digest('hex');delete row.grid;
        rows.push({world,...row});
      }finally{await context.close()}
    }
    fs.writeFileSync(output,JSON.stringify({browser:browser.version(),renderFramesPerScene:120,definition:'Synthetic still combat state, advancing only presentation time; three walkable camera positions. Main Canvas submitted paint operations and JS time; no GPU timestamps. RGBA estimate for observed main terrain cache only; excludes atlases, mipmaps, GPU backing copy and portal cache.',rows},null,2)+'\n');
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
