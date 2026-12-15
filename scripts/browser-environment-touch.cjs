'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]);
const server=require('./environment-server.cjs')(root);
async function main(){
 fs.mkdirSync(out,{recursive:true});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await webkit.launch();
 const report={browser:browser.version(),sha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'index.html'))).digest('hex'),rows:[]};
 try{
   const context=await browser.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:1,reducedMotion:'no-preference'});
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(String(e)));
   page.on('response',r=>{if(r.status()>=400&&r.url().includes('/assets/'))errors.push(r.status()+' '+r.url())});
   page.setDefaultTimeout(15000);
   await page.goto('http://127.0.0.1:'+server.address().port+'/');
   for(let i=0;i<6;i++){
   try{
    if(i>0)await page.evaluate(()=>goMenu());
    await page.waitForFunction(()=>state==='menu');
    await page.locator('[data-open-menu="map"]').tap();
    await page.locator('#mapChoices .choice').nth(i).tap();
    await page.locator('#menuBack').tap();
    await page.locator('#startBtn').tap();
    await page.waitForFunction(()=>state==='game'&&wave===1&&horrorTime>1.5&&terrainCache?.kit?.complete&&terrainCache.kit.naturalWidth===1152&&terrainCache.kit.naturalHeight===1536&&terrainCache.kit.src.endsWith('/'+selectedMap+'.webp'));
    const meta=await page.evaluate(()=>{
     const controls=['#movePad','#aimPad','#dashBtn','#bombBtn','#pauseBtn','#mobileWeapons'].map(s=>{
      const {x,y,width,height}=document.querySelector(s).getBoundingClientRect();
      return {id:s,x,y,width,height,fit:x>=-2&&y>=-2&&x+width<=innerWidth+2&&y+height<=innerHeight+2&&width>0&&height>0};
     });
     return {atlas:terrainCache.kit.src.split("/").pop(),slot:worksSlots.arena.id,id:selectedMap,arena:terrainCache?.id,hero:player.charId,alive:!player.dead,controls,viewport:[innerWidth,innerHeight],wave,enemyCount:enemies.length,elapsed:horrorTime};
    });
    assert.equal(meta.id,['kitchen','basement','foodcourt','slaughter','cemetery','forest'][i]);
    assert.deepEqual(meta.viewport,[844,390]);assert.equal(meta.atlas,meta.id+'.webp');assert.equal(meta.slot,meta.id);assert.equal(meta.id,meta.arena);assert.ok(meta.alive&&meta.enemyCount);assert.ok(meta.controls.every(c=>c.fit),JSON.stringify(meta));
    await page.screenshot({path:path.join(out,meta.id+'.png')});
    await page.locator('#pauseBtn').tap();
    await page.waitForFunction(()=>state==='pause');
    await page.locator('#resumeBtn').tap();
    await page.waitForFunction(()=>state==='game');
    assert.deepEqual(errors,[]);
    report.rows.push(meta);
    console.log(meta.id,meta.arena,meta.elapsed,meta.enemyCount);
   }catch(e){await page.screenshot({path:path.join(out,'failure-'+i+'.png')});console.error(errors);throw e}
  }
  await context.close();
 }finally{fs.writeFileSync(path.join(out,'mobile.json'),JSON.stringify(report,null,2)+'\n');await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
