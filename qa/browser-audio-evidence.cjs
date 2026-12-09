'use strict';
// Controlled enemy renderer contact sheets. Not live timing, collision, or subjective art acceptance.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..'),out=path.join(root,'browser-results','audio-evidence');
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
const heroes=['scar','vesa','nyx','pelmage','assassin','golem','warden','revenant'];
async function main(){
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+server.address().port+'/',browser=await chromium.launch({headless:true,args:['--autoplay-policy=no-user-gesture-required']});
 const rows=[],errors=[];const report=()=>fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({realWebAudio:true,controlledFixture:true,subjectiveSoundReview:false,rows,errors},null,2));
 try{
  const page=await browser.newPage({viewport:{width:1366,height:768}});
  page.on('pageerror',e=>errors.push(String(e)));
  await page.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>cb.name==='frame'?0:raf(cb)});
  await page.goto(url,{waitUntil:'load'});await page.waitForFunction(()=>typeof state!=='undefined'&&state==='menu');
  await page.evaluate(async()=>{
   setLanguage('en');tutorialEnabled=false;campaignMode=false;coop=false;onlineMode=false;selectedChar='scar';selectedMap='kitchen';selectedModifier='classic';selectedContract='normal';
   startGame();if(state!=='game')throw Error('fixture failed');horrorFx=true;effectsVolume=80;musicVolume=0;
   const ac=initAudio();if(!ac)throw Error('no real AudioContext');await ac.resume();setMusicMode('off');applyEffectsVolume();
   if(!audioReady())throw Error('audio not ready');
   window.__audioAudit={created:0,started:0,stopped:0,ended:0,active:0,peak:0,events:[]};
   const q=window.__audioAudit;
   for(const method of ['createOscillator','createBufferSource']){
    const original=ac[method].bind(ac);
    ac[method]=function(...args){
     const n=original(...args),start=n.start.bind(n),stop=n.stop.bind(n);q.created++;
     n.start=function(...args){const result=start(...args);q.started++;q.active++;q.peak=Math.max(q.peak,q.active);q.events.push({method,type:n.type??null,hz:n.frequency?.value??null,at:args[0]??ac.currentTime});return result};
     n.stop=function(...args){const result=stop(...args);q.stopped++;return result};
     n.addEventListener('ended',()=>{q.ended++;q.active--},{once:true});return n;
    };
   }
  });
  const drain=()=>page.waitForFunction(()=>{
   const now=audioCtx.currentTime;
   return __audioAudit.active===0&&armoryAudioVoices===0&&spatialVoices===0&&now>=(armoryAudioGate.cast??-Infinity)+.065&&now>=(armoryAudioGate.hit??-Infinity)+.105;
  },null,{timeout:5000});
  await drain();
  for(const hero of heroes)for(let slot=0;slot<4;slot++){
   const row=await page.evaluate(({hero,slot})=>{
    const a=__audioAudit,start=a.started;
    // Dedicated weapon cue on cast and impact; real AudioContext, no fake audio clock.
    armoryAudioCue(hero,slot,false);armoryAudioCue(hero,slot,true);
    const accepted=a.started-start;
    for(let i=0;i<60;i++){armoryAudioCue(hero,slot,false);armoryAudioCue(hero,slot,true)}
    return {hero,slot,accepted,total:a.started-start,voices:armoryAudioVoices,counts:{...armoryVoiceCounts},events:a.events.slice(start)};
   },{hero,slot});
   assert.equal(row.accepted,2,'missing weapon cast/impact cue');assert.equal(row.total,2,'same-tick gate bypass');assert.ok(row.voices<=3&&row.counts.cast<=2&&row.counts.hit<=2,'armory budget');
   await drain();rows.push({kind:'weapon',...row});report();
   console.log(JSON.stringify({hero,slot,accepted:row.accepted,total:row.total}));
  }
  const spatial=await page.evaluate(()=>{
   const a=__audioAudit,before=a.started;
   const far=spatialTone(player.x+1000,player.y,130,.12);
   let accepted=0;for(let i=0;i<40;i++)accepted+=Number(spatialTone(player.x+(i%2?25:-25),player.y,120+i,.12));
   return {far,accepted,started:a.started-before,voices:spatialVoices};
  });
  assert.equal(spatial.far,false);assert.equal(spatial.accepted,5);assert.equal(spatial.started,5);assert.equal(spatial.voices,5);await drain();rows.push({kind:'spatial',...spatial});
  const muted=await page.evaluate(()=>{
   const a=__audioAudit,before=a.started;const el=document.getElementById('effectsVolume');
   el.value='0';el.dispatchEvent(new Event('input',{bubbles:true}));
   armoryAudioCue('scar',0);sfx('shoot');bossVoice(0);hostileFoley({type:'fork',x:player.x,y:player.y},'contact');
   const accepted=spatialTone(player.x,player.y,140,.12);
   return {volume:effectsVolume,ready:audioReady(),accepted,started:a.started-before};
  });
  assert.deepEqual(muted,{volume:0,ready:false,accepted:false,started:0});rows.push({kind:'muted',...muted});
  await page.reload();await page.waitForFunction(()=>typeof state!=='undefined'&&state==='menu');
  assert.equal(await page.evaluate(()=>effectsVolume),0,'mute preference not persisted');
  await page.evaluate(async()=>{
   const el=document.getElementById('effectsVolume');el.value='80';el.dispatchEvent(new Event('input',{bubbles:true}));
   setMusicMode('off');const ac=initAudio();await ac.resume();if(!audioReady())throw Error('resume failed');
   await ac.suspend();if(audioReady())throw Error('suspended context ready');
   await ac.resume();if(!audioReady())throw Error('running context not ready');
   await ac.close();
  });
  rows.push({kind:'persistence-suspend-resume',passed:true});
  assert.deepEqual(errors,[],'runtime errors');report();console.log(JSON.stringify({spatial,muted,weaponPairs:32,passed:true}));
 }finally{report();await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
