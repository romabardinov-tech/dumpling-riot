'use strict';
// Run against the actual game in Chromium or WebKit, without injecting game state.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..'),engine=process.argv[2]||'chromium',out=path.join(root,'browser-results',engine);
const server=http.createServer((req,res)=>{
 const requested=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 const pathname=requested.startsWith('/dumpling-riot/')?requested.slice('/dumpling-riot'.length):requested;
 const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end()}
 const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.png':'image/png','.webmanifest':'application/manifest+json'};
 res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);
});
// Targeted layout fixture: enters real portals at selected waves without a full playthrough.
async function riftHudAudit(browser,url,out){
 const rows=[];
 const overlap=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;
 for(const language of ['en','ru']){
  for(const round of [75,100]){
   const context=await browser.newContext({viewport:{width:568,height:320},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce'});
   const page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(String(e)));
   const name=language+'-'+round;
   page.on('crash',()=>console.error('Page crash: rift '+name));
   try{
    await page.addInitScript(()=>{
     const raf=window.requestAnimationFrame.bind(window);
     window.requestAnimationFrame=cb=>cb.name==='frame'?0:raf(cb);
    });
    await page.goto(url,{waitUntil:'load'});
    await page.waitForFunction(()=>typeof state!=='undefined'&&state==='menu');
    const before=await page.evaluate(({language,round})=>{
     setLanguage(language);tutorialEnabled=false;campaignMode=false;coop=false;onlineMode=false;
     selectedChar='scar';selectedMap='kitchen';selectedContract='normal';selectedModifier='classic';
     startGame();if(state!=='game')throw Error('fixture did not start game');
     const c=document.getElementById('game'),before=c.getBoundingClientRect().height;
     wave=round;soloRun.cleared=round;waveState='clear';
     if(!offerDimension()||!enterDimension())throw Error('production portal entry failed');
     score=9876543;soloRun.coins=98765;soloRun.earned=12345;player.inv=999;
     dimensionAttack(dimension);updateHud();render();
     return {height:before,portal:dimension.spec.kind,round:wave,hazards:hazards.length};
    },{language,round});
    assert.equal(before.portal,'portal');assert.equal(before.round,round);assert.ok(before.hazards>0,'actual portal warning fixture');
    for(const [width,height] of [[568,320],[390,844],[640,360],[844,390],[568,320]]){
     await page.setViewportSize({width,height});
     const settle=()=>page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));updateHud();render()});
     await settle();
     // Browser viewport changes can emit blur; the game intentionally pauses solo runs on blur.
     // Exercise the real Resume button instead of mistaking a paused control deck for a broken HUD.
     const autoPaused=await page.evaluate(()=>state==='pause');
     if(autoPaused){
      assert.ok(await page.locator('#pauseOverlay').isVisible(),'automatic pause overlay missing');
      await page.locator('#resumeBtn').click();
      await page.waitForFunction(()=>state==='game');
      await settle();
     }
     assert.equal(await page.evaluate(()=>state),'game','rift fixture not in active combat after resize');
     const m=await page.evaluate(()=>{
      const rect=e=>{const r=e.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height}};
      const byId=id=>document.getElementById(id),game=byId('game'),hud=byId('rightHud'),r=rect(game),side=byId('dimensionSide');
      const narrow=matchMedia('(max-width:640px) and (orientation:landscape) and (pointer:coarse)').matches;
      const view=battleProjection(game.getBoundingClientRect()),scale=Math.min(r.width/W,r.height/view.h);
      const contentWidth=W*scale,contentHeight=view.h*scale;
      const lane=getComputedStyle(game).getPropertyValue('--dr-rift-lane').trim();
      const p=screenToGame(r.left+r.width/2,r.top+r.height/2);
      const visible=e=>!e.hidden&&getComputedStyle(e).display!=='none'&&getComputedStyle(e).visibility!=='hidden'&&e.getBoundingClientRect().width>0;
      const overflow=Array.from(hud.children).filter(visible).filter(e=>e.scrollWidth>e.clientWidth+2||e.scrollHeight>e.clientHeight+2).map(e=>e.id||e.tagName);
      return {narrow,lane,viewHeight:view.h,logicalHeight:H,contentWidth,contentHeight,arena:r,score:rect(hud),hp:rect(document.querySelector('#hud .panel.hud')),pause:rect(byId('pauseBtn')),sideVisible:visible(side),title:side.querySelector('b').textContent,scoreVisible:visible(hud),scoreText:byId('scoreTxt').textContent,overflow,centerX:p.x,expectedX:W/2,centerY:p.y,expectedY:view.y-camera.y+H/2,active:byId('mobileControls').classList.contains('game-active'),hazards:hazards.length};
     });
     const tag=name+' '+width+'x'+height;
     rows.push({language,round,width,height,autoPaused,...m});
     assert.ok(m.active&&m.sideVisible&&m.scoreVisible&&m.title,tag+' hidden HUD');
     assert.equal(m.scoreText,'9876543',tag+' lost score');
     assert.ok(m.score.left>=-1&&m.score.top>=-1&&m.score.right<=width+1&&m.score.bottom<=height+1,tag+' HUD outside viewport');
     assert.ok(Math.abs(m.centerX-m.expectedX)<1&&Math.abs(m.centerY-m.expectedY)<1,tag+' pointer projection shifted');
     assert.equal(m.narrow,width<=640&&width>height,tag+' touch media mismatch');
     if(m.narrow||height>width){
      assert.ok(m.score.bottom<=m.arena.top+1,tag+' scoreboard overlaps arena');
      assert.ok(!overlap(m.score,m.hp)&&!overlap(m.score,m.pause),tag+' scoreboard overlaps health or pause');
      assert.deepEqual(m.overflow,[],tag+' clipped HUD fields');
     }
     if(m.narrow){
      assert.ok(m.lane,tag+' missing lane');
      assert.equal(m.viewHeight,m.logicalHeight,tag+' changed landscape projection');
      assert.ok(m.contentWidth>=width*.60,tag+' arena became too narrow');
      const phase=await page.evaluate(()=>{
       const game=document.getElementById('game'),score=document.getElementById('rightHud');
       const snapshot=()=>{const r=game.getBoundingClientRect(),s=score.getBoundingClientRect();return {state,active:document.getElementById('mobileControls').classList.contains('game-active'),lane:getComputedStyle(game).getPropertyValue('--dr-rift-lane').trim(),geometry:[r.x,r.y,r.width,r.height,s.x,s.y,s.width,s.height]}};
       const before=snapshot();togglePause();const paused=snapshot();togglePause();return {before,paused,resumed:snapshot()};
      });
      assert.equal(phase.paused.state,'pause',tag+' pause failed');
      assert.equal(phase.paused.active,false,tag+' controls still active during pause');
      assert.equal(phase.paused.lane,phase.before.lane,tag+' lane collapsed during pause');
      assert.deepEqual(phase.paused.geometry,phase.before.geometry,tag+' arena moved during pause');
      assert.equal(phase.resumed.state,'game',tag+' resume failed');
      assert.equal(phase.resumed.active,true,tag+' controls not restored after resume');
      assert.deepEqual(phase.resumed.geometry,phase.before.geometry,tag+' arena moved after resume');
     }else assert.equal(m.lane,'',tag+' narrow lane leaked into other layout');
     if(width===568&&height===320)await page.screenshot({path:path.join(out,'rift-'+name+'.png')});
     assert.deepEqual(errors,[],tag+' runtime errors');
    }
    const after=await page.evaluate(()=>{
     dimension.spawned=dimension.spec.count;
     if(!completeDimension()||!leaveDimension())throw Error('production portal exit failed');
     updateHud();render();
     const c=document.getElementById('game');
     return {height:c.getBoundingClientRect().height,lane:getComputedStyle(c).getPropertyValue('--dr-rift-lane').trim(),hidden:document.getElementById('dimensionSide').hidden};
    });
    assert.equal(after.lane,'',name+' lane retained on exit');assert.ok(after.hidden,name+' portal HUD retained');
    assert.ok(Math.abs(after.height-before.height)<1,name+' canvas height not restored');
    assert.deepEqual(errors,[],name+' exit runtime errors');
   }catch(e){rows.push({language,round,error:String(e),errors});await page.screenshot({path:path.join(out,'rift-'+name+'-failure.png')}).catch(()=>{});throw e}
   finally{fs.writeFileSync(path.join(out,'rift-hud-audit.json'),JSON.stringify({kind:'layout-fixture',fairPlay:false,rows},null,2));await context.close()}
  }
 }
 console.log('Rift HUD: '+rows.length+' viewport/locale/portal snapshots passed; real entry and exit, synthetic wave fixture.');
}
// Exercise the real responsive control deck, including the saved touch preferences.
async function mobileControlAudit(browser,url,out){
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce'});
 const page=await context.newPage(),errors=[],rows=[];
 page.on('pageerror',e=>errors.push(String(e)));page.on('crash',()=>console.error('Page crash: mobile controls'));
 try{
  await page.addInitScript(()=>{const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>cb.name==='frame'?0:raf(cb)});
  await page.goto(url,{waitUntil:'load'});
  await page.waitForFunction(()=>typeof state!=='undefined'&&state==='menu');
  await page.evaluate(()=>{
   tutorialEnabled=false;campaignMode=false;coop=false;onlineMode=false;
   selectedChar='scar';selectedMap='kitchen';selectedContract='normal';selectedModifier='classic';
   startGame();if(state!=='game')throw Error('control fixture did not start game');updateHud();render();
  });
  const settle=()=>page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
  for(const [width,height] of [[320,568],[390,844],[568,320],[640,360],[844,390]]){
   await page.setViewportSize({width,height});await settle();
   if(await page.evaluate(()=>state==='pause')){await page.locator('#resumeBtn').click();await page.waitForFunction(()=>state==='game');await settle()}
   for(const language of ['en','ru']){
    for(const hand of ['right','left'])for(const size of ['compact','standard','large']){
     const tag=[width+'x'+height,language,hand,size].join(' ');
     const m=await page.evaluate(({language,hand,size})=>{
      setLanguage(language);
      for(const [id,value] of [['touchHand',hand],['touchSize',size]]){const el=document.getElementById(id);el.value=value;el.dispatchEvent(new Event('change',{bubbles:true}))}
      updateHud();
      const deck=document.getElementById('mobileControls');
      const nodes=[...deck.querySelectorAll('#movePad,#aimPad,#dashBtn,#bombBtn,#pauseBtn,#mobileWeapons .mw')];
      const rect=e=>{const r=e.getBoundingClientRect();return {id:e.id||'weapon-'+e.dataset.weapon,x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom}};
      return {state,active:deck.classList.contains('game-active'),hand:deck.dataset.hand,size:deck.dataset.size,controls:nodes.map(rect)};
     },{language,hand,size});
     rows.push({width,height,language,hand,size,...m});
     assert.equal(m.state,'game',tag);assert.ok(m.active,tag+' controls hidden');assert.equal(m.hand,hand,tag);assert.equal(m.size,size,tag);assert.equal(m.controls.length,9,tag);
     for(const a of m.controls){
      assert.ok(a.w>=44-.5&&a.h>=44-.5,tag+' small target '+a.id);
      assert.ok(a.x>=-1&&a.y>=-1&&a.right<=width+1&&a.bottom<=height+1,tag+' clipped '+a.id);
     }
     for(let i=0;i<m.controls.length;i++)for(let j=i+1;j<m.controls.length;j++){
      const a=m.controls[i],b=m.controls[j];const ox=Math.min(a.right,b.right)-Math.max(a.x,b.x),oy=Math.min(a.bottom,b.bottom)-Math.max(a.y,b.y);
      assert.ok(ox<=1||oy<=1,tag+' overlap '+a.id+' / '+b.id+' '+ox+'x'+oy);
     }
     const move=m.controls.find(c=>c.id==='movePad'),aim=m.controls.find(c=>c.id==='aimPad');
     assert.equal(move.x<aim.x,hand==='right',tag+' incorrect handedness');
     assert.deepEqual(errors,[],tag+' runtime errors');
     if(language==='ru'&&hand==='left'&&size==='large')await page.screenshot({path:path.join(out,'rift-mobile-'+width+'x'+height+'.png')});
    }
   }
  }
  console.log('Mobile control layout: '+rows.length+' real viewport / language / hand / size profiles passed.');
 }finally{fs.writeFileSync(path.join(out,'rift-mobile-layout.json'),JSON.stringify(rows,null,2));await context.close()}
}

async function main(){
 assert(['chromium','webkit'].includes(engine));fs.mkdirSync(out,{recursive:true});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+server.address().port+'/',browserType=({chromium,webkit}[engine]);
 // Separate process lifetime from scenario lifetime on WebKit. Preserve every assertion;
 // do not retry failed assertions or crashes inside a scenario.
 let browser=null;
 const launch=async label=>{
  console.log('Browser phase: '+engine+' '+label);
  const b=await browserType.launch({headless:true});
  b.on('disconnected',()=>console.log('Browser disconnected: '+engine+' '+label));
  return b;
 };
 const isolated=async(label,fn)=>{
  if(engine==='chromium')return fn(browser);
  const b=await launch(label);
  try{return await fn(b)}finally{await b.close()}
 };
 let checks=0;
 const check=(v,m)=>{assert.ok(v,m);checks++};
 try{
  if(engine==='chromium')browser=await launch('all suites');
  if(process.argv.includes('--rift-hud-only')){
   await isolated('rift HUD',b=>riftHudAudit(b,url,out));
   await isolated('mobile controls',b=>mobileControlAudit(b,url,out));return
  }
  for(const profile of [{name:'desktop',width:1366,height:768,mobile:false},{name:'phone',width:390,height:844,mobile:true}]){
   const profileBrowser=engine==='webkit'?await launch('smoke '+profile.name):browser;
   const context=await profileBrowser.newContext({viewport:{width:profile.width,height:profile.height},isMobile:profile.mobile,hasTouch:profile.mobile,deviceScaleFactor:1,reducedMotion:'reduce'});
   const page=await context.newPage(),errors=[];page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(String(e)));page.on('crash',()=>console.error('Page crash: smoke '+profile.name));
   const click=async selector=>{const l=page.locator(selector);if(profile.mobile)await l.tap();else await l.click()};
   const ready=async expected=>{await page.waitForFunction(s=>typeof state!=='undefined'&&state===s,expected);check(!(await page.locator('#fatalError').isVisible()),'Fatal overlay '+expected);check(!errors.length,errors.join('\n'))};
   const fit=async selector=>{const box=await page.locator(selector).boundingBox(),size=page.viewportSize();check(box&&box.width>0&&box.height>0&&box.x>=-2&&box.y>=-2&&box.x+box.width<=size.width+2&&box.y+box.height<=size.height+2,selector+' outside viewport: '+JSON.stringify(box))};
   const shot=label=>page.screenshot({path:path.join(out,profile.name+'-'+label+'.png')});
   try{
    await page.goto(url,{waitUntil:'load'});await ready('menu');
    await page.waitForFunction(()=>document.querySelectorAll('#charChoices .choice').length===8&&document.querySelectorAll('#mapChoices .choice').length===6);
    check(await page.locator('#homeHeroName').innerText()!=='','hero name');check(await page.locator('#homeMapName').innerText()!=='','map name');
    const english=await page.locator('#startBtn').innerText();
    await page.locator('#languageSelect').selectOption('ru');check(await page.locator('html').getAttribute('lang')==='ru','Russian locale');check(await page.locator('#startBtn').innerText()!==english,'localized start');
    await page.locator('#languageSelect').selectOption('en');check(await page.locator('#startBtn').innerText()===english,'English restored');await page.reload();await ready('menu');check(await page.locator('html').getAttribute('lang')==='en','persist language');
    await fit('#languageSelect');await fit('#startBtn');await shot('menu');
    await click('[data-open-menu="hero"]');check(await page.locator('#heroStageName').innerText()!=='','hero detail');await click('#menuBack');
    await click('[data-open-menu="map"]');check(await page.locator('#mapStageName').innerText()!=='','map detail');await click('#menuBack');
    await click('#homeCampaignShortcut');check(await page.locator('#campaignModeBtn').getAttribute('aria-pressed')==='true','campaign selected');await click('#campaignPlayBtn');await ready('story');
    check(await page.locator('#wrap').evaluate(e=>e.classList.contains('storyFullscreen')),'cinema full screen');await fit('.storyFilm');await fit('.storyControls');await fit('.storyDialogue');await shot('cinema');
    if(profile.mobile){await page.setViewportSize({width:844,height:390});await ready('story');await fit('.storyControls');await fit('.storyDialogue');await shot('cinema-landscape')}
    await click('.storyControls button:nth-child(1)');check(await page.locator('.storyScreen').getAttribute('data-paused')==='true','cinema pause');
    await click('.storyControls button:nth-child(2)');await ready('story');await click('.storyControls button:nth-child(3)');await ready('game');
    check(!(await page.locator('#wrap').evaluate(e=>e.classList.contains('storyFullscreen'))),'cinema cleanup');
    check(await page.evaluate(()=>wave===1&&!!soloRun?.campaign),'campaign wave 1');
    if(profile.mobile){
     for(const id of ['#movePad','#aimPad','#dashBtn','#bombBtn','#pauseBtn','#mobileWeapons'])await fit(id);
     await page.locator('.mw[data-weapon="1"]').tap();check(await page.evaluate(()=>weapon===1),'mobile weapon change');
     const box=await page.locator('#movePad').boundingBox();await page.touchscreen.tap(box.x+box.width*.8,box.y+box.height*.5);check(await page.evaluate(()=>touchInput.moveX===0&&touchInput.moveY===0),'touch release');
     await shot('combat');await click('#pauseBtn');
    }else{
     await page.keyboard.press('Digit2');check(await page.evaluate(()=>weapon===1),'keyboard weapon change');await page.keyboard.down('KeyD');await page.waitForTimeout(100);await page.keyboard.up('KeyD');await shot('combat');await page.keyboard.press('Escape');
    }
    await ready('pause');check(await page.locator('#pauseOverlay').isVisible(),'pause overlay');const tick=await page.evaluate(()=>waveTime);await page.waitForTimeout(200);check(await page.evaluate(()=>waveTime)===tick,'paused simulation');await fit('#resumeBtn');await click('#resumeBtn');await ready('game');
    if(profile.mobile)await click('#pauseBtn');else await page.keyboard.press('Escape');await ready('pause');await click('#pauseMenuBtn');await ready('menu');
    check(!errors.length,errors.join('\n'));console.log(engine+' '+profile.name+' passed');
   }catch(error){await shot('failure').catch(()=>{});console.error('Runtime errors:',errors);throw error}finally{try{await context.close()}finally{if(engine==='webkit')await profileBrowser.close()}}
  }
  await isolated('rift HUD',b=>riftHudAudit(b,url,out));
  await isolated('mobile controls',b=>mobileControlAudit(b,url,out));
  for(const name of ['progression','combat-audit','performance-audit','save-audit','lifecycle-audit']){
   await isolated(name,b=>require('./browser-'+name+'.cjs')(b,url,out));
  }
  if(engine==='chromium')await require('./browser-pwa-audit.cjs')(browser,url,out);
  console.log('Browser smoke: '+checks+' assertions passed on '+engine+' (desktop + emulated phone, including landscape cinema).');
 }finally{if(browser)await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
