'use strict';
// Controlled enemy renderer contact sheets. Not live timing, collision, or subjective art acceptance.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..'),out=path.join(root,'browser-results','environment-animation-evidence');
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
const report=()=>fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({scope:'registered arena objects and hazard overlay poses',fixtureRenderer:true,liveDamageTest:false,artReviewRequired:true,rows},null,2));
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
     horrorFx=true;livingQuality='high';updateHud();render();
     if(mazeGeometryId!==map)throw Error('wrong geometry');
     return (livingRegistry[map]||[]).map(o=>({id:o.id,type:o.type,mount:o.mount,fits:livingFits(o)}));
    },map);
    assert.ok(roster.length>0,'empty fixture registry');
    assert.equal(new Set(roster.map(o=>o.id)).size,roster.length,'duplicate ID');
    // Warm every registered drawer, including off-screen fixtures.
    await page.evaluate(map=>{
     const g=document.createElement('canvas').getContext('2d');
     for(const o of livingRegistry[map]){
      if(!livingDrawers[o.type])throw Error('missing drawer '+o.type);
      const s=livingTiming(o,1,player,null,11,false,true,false);
      g.save();try{nrLiveContact(g,o);livingDrawers[o.type](g,o,s);livingFittedMotion(g,o,s);livingAnchoredAmbience(g,o,s,5);livingVeins(g,o,s)}finally{g.restore()}
     }
    },map);
    await page.waitForLoadState('networkidle',{timeout:30000});
    const result=await page.evaluate(map=>{
     const cell=160,cols=8,fixtures=livingRegistry[map],sheet=document.createElement('canvas');sheet.width=cell*cols;sheet.height=(fixtures.length+1)*(cell+20);
     const g=sheet.getContext('2d');g.fillStyle='#242027';g.fillRect(0,0,sheet.width,sheet.height);
     const scratch=document.createElement('canvas');scratch.width=scratch.height=cell;const c=scratch.getContext('2d',{alpha:false});
     const rows=[];
     function sample(draw,row,col,label){
      c.save();try{c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.fillStyle='#242027';c.fillRect(0,0,cell,cell);draw(c)}finally{c.restore()}
      const data=c.getImageData(0,0,cell,cell).data;let pixels=0,border=0,hash=2166136261;
      for(let y=0;y<cell;y++)for(let x=0;x<cell;x++){
       const i=(y*cell+x)*4;if(data[i]!==36||data[i+1]!==32||data[i+2]!==39){pixels++;if(x===0||y===0||x===cell-1||y===cell-1)border++}
       for(let k=0;k<4;k++)hash=Math.imul(hash^data[i+k],16777619)>>>0;
      }
      const ox=col*cell,oy=row*(cell+20);g.drawImage(scratch,ox,oy);g.fillStyle='#ded7d1';g.font='10px monospace';g.fillText(label,ox+3,oy+cell+13,cell-6);
      return {pixels,border,hash};
     }
     fixtures.forEach((o,row)=>{
      const [l,t,r,b]=o.box,scale=Math.min(1.5,120/Math.max(1,r-l,b-t)),frames=[];
      const p={x:o.x+12,y:o.y,dead:false};
      const snapshot=JSON.stringify(o);
      for(let col=0;col<cols;col++){
       const less=col>=6,seconds=less?(col===6?0:3.71):col*.73;
       frames.push(sample(c=>{
        c.translate(cell/2-(l+r)*scale/2,cell/2-(t+b)*scale/2);c.scale(scale,scale);
        const s=livingTiming(o,seconds,p,null,11,less,true,false);
        nrLiveContact(c,o);livingDrawers[o.type](c,o,s);livingFittedMotion(c,o,s);
        if(!less)livingAnchoredAmbience(c,o,s,5);livingVeins(c,o,s);
       },row,col,o.id+' '+(less?'reduced':seconds.toFixed(2))));
      }
      if(JSON.stringify(o)!==snapshot)throw Error('fixture metadata mutated '+o.id);
      rows.push({id:o.id,type:o.type,mount:o.mount,fits:livingFits(o),frames:frames.length,blank:frames.filter(f=>f.pixels<5).length,borders:frames.filter(f=>f.border>0).length,activeUnique:new Set(frames.slice(0,6).map(f=>f.hash)).size,reducedStable:frames[6].hash===frames[7].hash});
     });
     const hazardFrames=[];
     for(let col=0;col<8;col++){
      const active=col>=4,t=(col%4)/3;
      hazardFrames.push(sample(c=>livingHazardPose(c,map,cell/2,cell/2,40,t,active,false),fixtures.length,col,(active?'impact ':'warning ')+t.toFixed(2)));
     }
     return {png:sheet.toDataURL('image/png').split(',')[1],rows,hazardFrames};
    },map);
    assert.equal(result.rows.length,roster.length);
    assert.deepEqual(errors,[],'runtime errors');assert.deepEqual(assetErrors,[],'asset errors');
    fs.writeFileSync(path.join(out,map+'.png'),Buffer.from(result.png,'base64'));
    rows.push({map,fixtures:result.rows,hazardFrames:result.hazardFrames});report();
    console.log(JSON.stringify({map,fixtures:result.rows.length,frames:result.rows.length*8+8,invalidMounts:result.rows.filter(x=>!x.fits).map(x=>x.id),blank:result.rows.filter(x=>x.blank),border:result.rows.filter(x=>x.borders),static:result.rows.filter(x=>x.activeUnique<=1).map(x=>x.id),reducedUnstable:result.rows.filter(x=>!x.reducedStable).map(x=>x.id)}));
   }catch(e){rows.push({map,error:String(e),errors,assetErrors});report();throw e}
   finally{await context.close()}
  }
  assert.equal(rows.length,6);
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
