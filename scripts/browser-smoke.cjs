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
async function main(){
 assert(['chromium','webkit'].includes(engine));fs.mkdirSync(out,{recursive:true});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+server.address().port+'/',browser=await ({chromium,webkit}[engine]).launch({headless:true});
 let checks=0;
 const check=(v,m)=>{assert.ok(v,m);checks++};
 try{
  for(const profile of [{name:'desktop',width:1366,height:768,mobile:false},{name:'phone',width:390,height:844,mobile:true}]){
   const context=await browser.newContext({viewport:{width:profile.width,height:profile.height},isMobile:profile.mobile,hasTouch:profile.mobile,deviceScaleFactor:1,reducedMotion:'reduce'});
   const page=await context.newPage(),errors=[];page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(String(e)));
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
   }catch(error){await shot('failure').catch(()=>{});console.error('Runtime errors:',errors);throw error}finally{await context.close()}
  }
  await require('./browser-rift-landscape-audit.cjs')(browser,url,out);
  await require('./browser-progression.cjs')(browser,url,out);
  await require('./browser-combat-audit.cjs')(browser,url,out);
  await require('./browser-performance-audit.cjs')(browser,url,out);
  await require('./browser-save-audit.cjs')(browser,url,out);
  await require('./browser-lifecycle-audit.cjs')(browser,url,out);
  if(engine==='chromium')await require('./browser-pwa-audit.cjs')(browser,url,out);
  console.log('Browser smoke: '+checks+' assertions passed on '+engine+' (desktop + emulated phone, including landscape cinema).');
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
