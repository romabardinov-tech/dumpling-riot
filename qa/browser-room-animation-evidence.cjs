'use strict';
// Controlled enemy renderer contact sheets. Not live timing, collision, or subjective art acceptance.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..'),out=path.join(root,'browser-results','room-animation-evidence');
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
const maps=['kitchen','basement','foodcourt','slaughter','cemetery','forest'],heroes=['scar','vesa','nyx','pelmage','assassin','golem','warden','revenant'];
const fixtures=[...maps.map(map=>({kind:'chamber',map,round:10,hero:'scar'})),...[25,50,75,100].map(round=>({kind:'portal',map:'kitchen',round,hero:'scar'})),...heroes.flatMap(hero=>[1,2,3].map(chapter=>({kind:'memory',map:'kitchen',round:[3,8,13][chapter-1],hero,chapter})))];
const rows=[];
const report=()=>fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({scope:'34 side spaces',realEntry:true,syntheticWaveAndCampaign:true,liveDamageTest:false,artReviewRequired:true,rows},null,2));
async function main(){
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+server.address().port+'/',browser=await chromium.launch({headless:true});
 try{
  for(const f of fixtures){
   const context=await browser.newContext({viewport:{width:1366,height:768},deviceScaleFactor:1,reducedMotion:'no-preference'});
   const page=await context.newPage(),errors=[],assetErrors=[];
   const key=f.kind==='memory'?f.hero+'-chapter-'+f.chapter:f.kind==='portal'?'rift-'+f.round:'room-'+f.map;
   page.on('pageerror',e=>errors.push(String(e)));
   page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(url))assetErrors.push(r.url().slice(url.length)+': '+r.status())});
   page.on('requestfailed',r=>{if(r.url().startsWith(url))assetErrors.push(r.url().slice(url.length)+': '+r.failure()?.errorText)});
   try{
    await page.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>cb.name==='frame'?0:raf(cb)});
    await page.goto(url,{waitUntil:'load'});await page.waitForFunction(()=>typeof state!=='undefined'&&state==='menu');
    const spec=await page.evaluate(f=>{
     setLanguage('en');tutorialEnabled=false;campaignMode=false;coop=false;onlineMode=false;selectedChar=f.hero;selectedMap=f.map;selectedModifier='classic';selectedContract='normal';
     if(f.hero==='warden')meta.campaignWins=Math.max(1,meta.campaignWins);
     if(f.hero==='revenant'&&!journal.includes('boss:13'))journal.push('boss:13');
     let campaign=null;
     if(f.kind==='memory'){
      campaign=newCampaign(f.map);
      if(!campaign)throw Error('invalid campaign start');
      while(campaign.chapter<f.chapter){
       const round=campaign.chapter*5,options=routeOptions(campaign,round,()=>.42,f.hero);
       if(!options.length||!chooseCampaignRoute(campaign,round,options[0].map))throw Error('failed synthetic campaign route');
      }
      selectedMap=campaign.visited.at(-1);
     }
     startGame();if(state!=='game')throw Error('fixture did not start game');horrorFx=true;livingQuality='high';
     if(campaign)soloRun.campaign=campaign;
     wave=f.round;soloRun.cleared=f.round;waveState='clear';
     if(!offerDimension()||!enterDimension())throw Error('real room entry failed');
     if(dimension.spec.kind!==f.kind)throw Error('wrong room kind');
     updateHud();render();
     return {kind:dimension.spec.kind,hero:dimension.spec.hero??null,chapter:dimension.spec.chapter??null,mark:dimension.spec.mark,round:wave};
    },f);
    await page.waitForLoadState('networkidle',{timeout:30000});
    if(await page.evaluate(()=>state==='pause'))await page.locator('#resumeBtn').click();
    await page.waitForFunction(()=>state==='game');
    if(f.kind==='memory'){assert.equal(spec.hero,f.hero);assert.equal(spec.chapter,f.chapter)}
    const result=await page.evaluate(()=>{
     const d=dimension,cellW=560,cellH=350,cols=4,sheet=document.createElement('canvas');sheet.width=cellW*cols;sheet.height=cellH*2;
     const g=sheet.getContext('2d');g.fillStyle='#242027';g.fillRect(0,0,sheet.width,sheet.height);
     const scratch=document.createElement('canvas');scratch.width=cellW;scratch.height=cellH;const c=scratch.getContext('2d',{alpha:false});
     const v={x:arena.l-100,y:arena.t-100,w:arena.r-arena.l+200,h:arena.b-arena.t+200};
     const scale=Math.min((cellW-20)/v.w,(cellH-32)/v.h);
     const facts=()=>JSON.stringify({hp:player.hp,position:[player.x,player.y],arena,spawned:d.spawned,done:d.done,enemyHP:enemies.map(e=>e.hp),hazards:hazards.map(h=>[h.x,h.y,h.radius,h.remaining,h.damage])});
     const before=facts(),frames=[];
     for(let i=0;i<8;i++){
      const quiet=i>=6,t=quiet?(i===6?10:14):10+i*.63;
      horrorTime=t;livingQuality=quiet?'off':'high';
      c.save();try{
       c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.fillStyle='#242027';c.fillRect(0,0,cellW,cellH);
       c.translate((cellW-v.w*scale)/2,(cellH-20-v.h*scale)/2);c.scale(scale,scale);c.translate(-v.x,-v.y);
       if(d.spec.kind==='chamber'){
        const set=nightChamberSet(d.spec);if(!set)throw Error('missing chamber renderer');livingRoomFixtures(c,d,v,set);
       }else livingPaintWorld(c,d,v,t,quiet,!quiet);
      }finally{c.restore()}
      const data=c.getImageData(0,0,cellW,cellH).data;let pixels=0,hash=2166136261;
      for(let j=0;j<data.length;j+=4){
       if(data[j]!==36||data[j+1]!==32||data[j+2]!==39)pixels++;
       for(let k=0;k<4;k++)hash=Math.imul(hash^data[j+k],16777619)>>>0;
      }
      const ox=i%cols*cellW,oy=Math.floor(i/cols)*cellH;g.drawImage(scratch,ox,oy);g.fillStyle='#ded7d1';g.font='12px monospace';g.fillText((quiet?'off ':'active ')+t.toFixed(2),ox+5,oy+cellH-5);
      frames.push({quiet,t,pixels,hash});
     }
     if(facts()!==before)throw Error('room renderer changed gameplay state');
     livingQuality='high';
     return {png:sheet.toDataURL('image/png').split(',')[1],frames,activeUnique:new Set(frames.slice(0,6).map(f=>f.hash)).size,offStable:frames[6].hash===frames[7].hash};
    });
    fs.writeFileSync(path.join(out,key+'.png'),Buffer.from(result.png,'base64'));
    assert.deepEqual(errors,[],'runtime errors');assert.deepEqual(assetErrors,[],'asset errors');
    const row={...f,key,spec,frames:result.frames,activeUnique:result.activeUnique,offStable:result.offStable,blank:result.frames.filter(x=>x.pixels<5).length};rows.push(row);report();
    console.log(JSON.stringify({key,frames:row.frames.length,activeUnique:row.activeUnique,offStable:row.offStable,blank:row.blank}));
   }catch(e){rows.push({key,error:String(e),errors,assetErrors});report();throw e}
   finally{await context.close()}
  }
  assert.equal(rows.length,34);
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
