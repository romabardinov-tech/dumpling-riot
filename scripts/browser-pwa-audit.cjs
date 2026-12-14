'use strict';
// Actual service-worker lifecycle at the GitHub Pages-style subdirectory.
// Chromium only: the WebKit runner is not an iOS installed-PWA environment.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
module.exports=async function pwaAudit(browser,url,out){
 const context=await browser.newContext({viewport:{width:844,height:390},isMobile:true,hasTouch:true,serviceWorkers:'allow'});
 const page=await context.newPage(),rows=[],errors=[];
 page.setDefaultTimeout(20000);
 page.on('pageerror',e=>errors.push(String(e)));
 const report=()=>fs.writeFileSync(path.join(out,'pwa-audit.json'),JSON.stringify({kind:'chromium-scoped-pwa',rows,errors},null,2));
 const scope=new URL('dumpling-riot/',url).href;
 const menu=async()=>{await page.waitForFunction(()=>typeof state!=='undefined'&&state==='menu');assert.equal(await page.locator('#fatalError').isVisible(),false)};
 try{
  await page.goto(scope,{waitUntil:'load'});await menu();
  // Production auto-registration intentionally requires HTTPS. Loopback HTTP is
  // a secure context for Chromium, so register the unmodified worker explicitly.
  const registration=await page.evaluate(async()=>{
   if(!isSecureContext||!navigator.serviceWorker)throw Error('secure loopback service workers unavailable');
   const r=await navigator.serviceWorker.register('./sw.js');return {scope:r.scope};
  });
  assert.equal(registration.scope,scope);
  await page.waitForFunction(()=>!!navigator.serviceWorker?.controller,{},{timeout:30000});
  const installed=await page.evaluate(async()=>{
   const reg=await navigator.serviceWorker.ready,base=reg.scope;
   const assets=['index.html','manifest.webmanifest','privacy.html','icon-v38-180.png','icon-v38-192.png','icon-v38-512.png','assets/side-architecture.webp'];
   return {scope:base,controller:navigator.serviceWorker.controller.scriptURL,cache:await caches.keys(),assets:await Promise.all(assets.map(async a=>({asset:a,present:!!(await caches.match(new URL(a,base).href))})))};
  });
  assert.equal(installed.scope,scope);
  assert.equal(installed.controller,new URL('sw.js',scope).href);
  const expectedCache=fs.readFileSync(path.resolve(__dirname,'../sw.js'),'utf8').match(/^const CACHE='([^']+)'/m)?.[1];
  assert.ok(expectedCache&&installed.cache.includes(expectedCache), 'Expected build cache: '+expectedCache);
  assert.ok(installed.assets.every(a=>a.present),JSON.stringify(installed.assets));
  rows.push({scenario:'online-install',...installed});report();
  await page.locator('#languageSelect').selectOption('ru');
  await context.setOffline(true);
  const atlas=await page.evaluate(async()=>{
   const response=await fetch('./assets/side-architecture.webp',{cache:'reload'});
   if(!response.ok)throw Error('Offline atlas HTTP '+response.status);
   const image=await createImageBitmap(await response.blob());
   const size=[image.width,image.height];
   image.close();
   return size;
  });
  assert.deepEqual(atlas,[960,576]);
  rows.push({scenario:'offline-environment-atlas',atlas});report();
  for(const target of ['?offline=1','index.html?offline=2']){
   const response=await page.goto(new URL(target,scope).href,{waitUntil:'domcontentloaded'});
   assert.ok(response&&response.ok(),'offline game navigation '+target);
   await menu();
   assert.equal(await page.locator('html').getAttribute('lang'),'ru');
   assert.ok(await page.evaluate(()=>!!navigator.serviceWorker.controller));
   rows.push({scenario:'offline-navigation',target,status:response.status(),locale:'ru'});report();
  }
  await page.locator('#startBtn').tap();
  await page.waitForFunction(()=>state==='game'&&wave===1);
  assert.equal(await page.locator('#fatalError').isVisible(),false);
  await page.locator('#pauseBtn').tap();await page.waitForFunction(()=>state==='pause');
  await page.locator('#resumeBtn').tap();await page.waitForFunction(()=>state==='game');
  rows.push({scenario:'offline-solo-start-pause-resume',wave:1});report();
  await page.screenshot({path:path.join(out,'pwa-offline-combat.png')});
  const privacy=await page.goto(new URL('privacy.html?offline=1',scope).href,{waitUntil:'domcontentloaded'});
  assert.ok(privacy&&privacy.ok(),'offline privacy navigation');
  assert.ok((await page.locator('body').innerText()).trim().length>50,'empty privacy page');
  rows.push({scenario:'offline-privacy',status:privacy.status()});report();
  await context.setOffline(false);
  await page.goto(scope,{waitUntil:'domcontentloaded'});await menu();
  rows.push({scenario:'online-reconnect'});report();
  assert.equal(errors.length,0,errors.join('\n'));
  console.log('PWA audit: '+JSON.stringify(rows));
 }catch(e){errors.push(String(e));report();await page.screenshot({path:path.join(out,'pwa-audit-failure.png')}).catch(()=>{});throw e}
 finally{await context.close()}
};
