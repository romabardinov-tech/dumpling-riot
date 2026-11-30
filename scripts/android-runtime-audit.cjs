'use strict';
// Run the compiled APK, not the web site. ADB for OS lifecycle, CDP for WebView checks.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{execFileSync,spawn}=require('node:child_process');
const out='native-runtime-results',pkg='com.dumplingriot.game',activity=pkg+'/.MainActivity',rows=[];
fs.mkdirSync(out,{recursive:true});
const adb=(...args)=>execFileSync('adb',args,{encoding:'utf8',timeout:30000,maxBuffer:8*1024*1024}).trim();
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const mark=(stage,detail={})=>{rows.push({stage,...detail});console.log('Native QA '+stage,JSON.stringify(detail));report()};
const health=()=>{try{return adb('get-state')==='device'}catch(_){return false}};
const report=(error=null)=>fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({kind:'android-emulator-native-apk',profile:JSON.parse(fs.readFileSync('native-apk/build-profile.json','utf8')),rows,error},null,2));
const shot=name=>fs.writeFileSync(path.join(out,name+'.png'),execFileSync('adb',['exec-out','screencap','-p'],{timeout:30000,maxBuffer:16*1024*1024}));
async function until(fn,label,ms=30000){const end=Date.now()+ms;let detail;while(Date.now()<end){try{const value=await fn();if(value)return value}catch(e){detail=String(e)}await delay(350)}throw Error(label+' timeout '+(detail||''))}
async function connect(){
 const target=await until(async()=>{
  if(!health())return;
  const pid=adb('shell','pidof',pkg).split(/\s+/)[0];
  if(!pid)return;
  const socket='webview_devtools_remote_'+pid;
  if(!adb('shell','cat','/proc/net/unix').includes(socket))return;
  adb('forward','tcp:9222','localabstract:'+socket);
  const pages=await (await fetch('http://127.0.0.1:9222/json/list')).json();
  return pages.find(t=>t.type==='page'&&t.webSocketDebuggerUrl&&t.url.startsWith('https://localhost'));
 },'Capacitor WebView',60000);
 const ws=new WebSocket(target.webSocketDebuggerUrl);
 await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',reject,{once:true})});
 let id=0;const pending=new Map();
 ws.addEventListener('message',event=>{const m=JSON.parse(event.data);const p=pending.get(m.id);if(!p)return;pending.delete(m.id);clearTimeout(p.timer);if(m.error)p.reject(Error(JSON.stringify(m.error)));else p.resolve(m.result)});
 const send=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;const timer=setTimeout(()=>{pending.delete(n);reject(Error(method+' timeout'))},10000);pending.set(n,{resolve,reject,timer});ws.send(JSON.stringify({id:n,method,params}))});
 const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 return {send,evaluate,close:()=>ws.close()};
}
async function main(){
 let c,logStream,logFd;
 const capture=(name,...args)=>{try{const value=adb(...args);fs.writeFileSync(path.join(out,name+'.txt'),value||'(no output)')}catch(e){fs.writeFileSync(path.join(out,name+'.txt'),String(e))}};
 const foreground=()=>adb('shell','dumpsys','activity','activities').split('\n').filter(l=>/topResumedActivity|mResumedActivity/.test(l)).join('\n');
 try{
  assert.ok(health(),'ADB unavailable before install');
  mark('device-ready',{sdk:adb('shell','getprop','ro.build.version.sdk'),display:adb('shell','wm','size')});
  logFd=fs.openSync(path.join(out,'continuous-logcat.txt'),'w');
  logStream=spawn('adb',['logcat','-b','all','-v','threadtime'],{stdio:['ignore',logFd,logFd]});
  logStream.on('error',e=>console.error('Logcat stream failed',e));
  capture('device-info','shell','getprop');
  assert.match(adb('install','-r','native-apk/dumpling-riot-debug.apk'),/Success/);
  mark('apk-installed');
  assert.match(adb('shell','pm','clear',pkg),/Success/);
  adb('shell','cmd','connectivity','airplane-mode','enable');
  adb('shell','svc','wifi','disable');adb('shell','svc','data','disable');
  assert.equal(adb('shell','settings','get','global','airplane_mode_on'),'1');
  const start=adb('shell','am','start','-S','-W','-n',activity);
  mark('activity-started',{start});
  try{shot('activity-start')}catch(_){}
  capture('startup-logcat','logcat','-b','all','-d','-t','600');
  capture('startup-exit-info','shell','dumpsys','activity','exit-info',pkg);
  await until(()=>foreground().includes(pkg),'native Activity did not reach foreground',15000);
  mark('activity-foreground-confirmed');
  c=await connect();
  mark('webview-connected');
  const ev=c.evaluate;
  const stateIs=s=>until(async()=>{if(!health())throw Error('emulator ADB disconnected');return ev('typeof state!=="undefined"&&state==='+JSON.stringify(s))},'game state '+s,60000);
  const fatal=()=>ev('getComputedStyle(document.getElementById("fatalError")).display!=="none"&&!document.getElementById("fatalError").hidden&&document.getElementById("fatalError").getClientRects().length>0');
  const tap=async selector=>{
   const p=await ev('(()=>{const e=document.querySelector('+JSON.stringify(selector)+');if(!e)throw Error("missing target");const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height}})()');
   assert.ok(p.w>0&&p.h>0,selector);
   if(immersiveExpected){
    const dpr=await ev('devicePixelRatio');
    adb('shell','input','tap',String(Math.round(p.x*dpr)),String(Math.round(p.y*dpr)));
   }else{
    await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:p.x,y:p.y}]});
    await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   }
  };
  await stateIs('menu');
  const menu=await ev('({url:location.href,native:nativeMobile(),online:ONLINE_COOP_ENABLED,width:innerWidth,height:innerHeight,hero:document.querySelector("#homeHeroName").textContent,map:document.querySelector("#homeMapName").textContent})');
  assert.ok(menu.native&&!menu.online&&menu.hero&&menu.map,JSON.stringify(menu));
  assert.ok(menu.width>menu.height,'expected landscape phone viewport');
  const profile=JSON.parse(fs.readFileSync('native-apk/build-profile.json','utf8'));
  const versionParts=profile.version.split('.').map(Number);
  const immersiveExpected=versionParts[0]>0||versionParts[1]>80||(versionParts[1]===80&&versionParts[2]>=9);
  const verifyImmersive=async phase=>{
    if(!immersiveExpected){mark('legacy-apk-no-immersive-assertion',{phase,version:profile.version});return;}
    const metrics=await until(async()=>{
      const m=await ev('({width:innerWidth,height:innerHeight,dpr:devicePixelRatio,screenWidth:screen.width,screenHeight:screen.height})');
      const match=adb('shell','wm','size').match(/(?:Override|Physical) size: (\d+)x(\d+)/g);
      if(!match||!match.length)throw Error('missing emulator display size');
      const dimensions=match.at(-1).match(/(\d+)x(\d+)/).slice(1).map(Number).sort((a,b)=>b-a);
      const fillW=m.width*m.dpr/dimensions[0],fillH=m.height*m.dpr/dimensions[1];
      return fillW>=.95&&fillH>=.95?{...m,fillW,fillH}:false;
    },'immersive display coverage '+phase,15000);
    mark('immersive-viewport',{phase,...metrics});
  };
  await verifyImmersive('menu');
  if(immersiveExpected){
   // A first-run SystemUI coach mark covers real pixels but CDP can bypass it.
   // Confirm it via Android input, not a WebView click or a secure-setting override.
   const setting=()=>adb('shell','settings','get','secure','immersive_mode_confirmations');
   if(setting()!=='confirmed'){
    shot('system-immersive-hint');
    const button=await until(()=>{
     adb('shell','uiautomator','dump','/sdcard/dr-immersive-ui.xml');
     const xml=adb('shell','cat','/sdcard/dr-immersive-ui.xml');
     fs.writeFileSync(path.join(out,'immersive-ui.xml'),xml);
     const node=(xml.match(/<node\b[^>]*>/g)||[]).find(n=>/package="com\.android\.systemui"/.test(n)&&/text="Got it"/i.test(n));
     const b=node?.match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/);
     return b?b.slice(1).map(Number):false;
    },'Android fullscreen system confirmation button',20000);
    adb('shell','input','tap',String(Math.round((button[0]+button[2])/2)),String(Math.round((button[1]+button[3])/2)));
    await until(()=>setting()==='confirmed','Android fullscreen hint dismissed',10000);
    mark('system-immersive-hint-dismissed');
   }else mark('system-immersive-hint-already-confirmed');
   await delay(500);
   await verifyImmersive('after-system-hint');
  }
  assert.equal(await fatal(),false);
  rows.push({scenario:'fresh-install-airplane-mode',...menu});report();shot('menu');
  await tap('#startBtn');await stateIs('game');
  const controls=await ev('(()=>{const ids=["movePad","aimPad","dashBtn","bombBtn","pauseBtn","mobileWeapons"];return ids.map(id=>{const r=document.getElementById(id).getBoundingClientRect();return {id,x:r.x,y:r.y,w:r.width,h:r.height,fit:r.width>0&&r.height>0&&r.x>=-2&&r.y>=-2&&r.right<=innerWidth+2&&r.bottom<=innerHeight+2}})})()');
  assert.ok(controls.every(x=>x.fit),JSON.stringify(controls));
  assert.equal(await fatal(),false);
  if(await ev('!document.getElementById("tutorialHud").hidden')){
   await tap('#tutorialSkip');
   await until(()=>ev('document.getElementById("tutorialHud").hidden'),'tutorial dismissal');
  }
  await delay(1000);
  shot('combat');
  await tap('.mw[data-weapon="1"]');await until(()=>ev('weapon===1'),'touch weapon switch');
  await tap('#pauseBtn');await stateIs('pause');
  const tick=await ev('waveTime');await delay(500);assert.equal(await ev('waveTime'),tick);
  await tap('#resumeBtn');await stateIs('game');
  rows.push({scenario:'combat-touch-pause-resume',controls});report();
  const beforeHome=await ev('({state,hp:player.hp,waveTime,hidden:document.hidden,lifecycleAway})');
  assert.equal(beforeHome.state,'game');
  mark('before-os-home',beforeHome);
  adb('shell','input','keyevent','KEYCODE_HOME');
  const resumed=foreground;
  await until(()=>{const r=resumed();return r&&!r.includes(pkg)},'Android HOME foreground changed',12000);
  mark('os-home-confirmed');
  await delay(1200);
  adb('shell','am','start','-W','-n',activity);
  await until(()=>resumed().includes(pkg),'Android app foreground changed',12000);
  const afterHome=await ev('({state,hp:player.hp,waveTime,hidden:document.hidden,lifecycleAway})');
  mark('after-os-home',afterHome);shot('after-os-home');
  await verifyImmersive('foreground');
  // A foreground session must not silently restart or resume combat.
  await stateIs('pause');
  const foregroundTick=await ev('waveTime');await delay(500);assert.equal(await ev('waveTime'),foregroundTick);
  assert.equal(await ev('keys.size===0&&!touchInput.attack&&touchInput.moveX===0'),true);
  shot('foreground-pause');await tap('#resumeBtn');await stateIs('game');
  assert.equal(await fatal(),false);
  rows.push({scenario:'os-home-foreground-explicit-resume'});report();
  console.log('Native Android emulator smoke passed: '+JSON.stringify(rows));
 }catch(e){const alive=health();if(alive){try{shot('failure')}catch(_){}capture('exit-info','shell','dumpsys','activity','exit-info',pkg);capture('crash-buffer','logcat','-b','crash','-d');capture('foreground','shell','dumpsys','activity','activities');capture('processes','shell','ps','-A');capture('memory','shell','dumpsys','meminfo',pkg)}report(String(e)+'; adbHealthy='+alive);throw e}
 finally{if(c)c.close();if(health())capture('logcat','logcat','-b','all','-d','-t','1000');if(logStream)logStream.kill();if(logFd!==undefined)fs.closeSync(logFd);try{adb('forward','--remove','tcp:9222')}catch(_){}try{adb('shell','cmd','connectivity','airplane-mode','disable');adb('shell','svc','wifi','enable');adb('shell','svc','data','enable')}catch(_){}}
}
main().catch(e=>{console.error(e);process.exitCode=1});
