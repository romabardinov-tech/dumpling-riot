import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createSite,profiles} from './site.js';
import {createMotion} from './motion.js';
import {accessible} from './space.js';
const $=s=>document.querySelector(s), params=new URLSearchParams(location.search);
const cv=$('#view'), menu=$('#menu'), hud=$('#hud'), keys=new Set(), hits=new Set();
let dx=0,dy=0,zoom=0,drag=null,stick=null,right=0,forward=0,playing=false,section='',aim=false,point,frame=0,lock=false,liftGoal=0;
const mobile=matchMedia('(pointer:coarse)').matches;
document.body.classList.toggle('touch',mobile);
const preset=params.get('quality');
const explicit=Object.hasOwn(profiles,preset);
const quality=explicit?preset:'low';
const start={x:54,y:5,z:0};
const progress={checkpoint:start,lift:0,open:new Set(),door:{},steam:-1}, telemetry={transitions:[]};
const qa=params.has('qa'); const picked=new Set();
function panel(title,body,button='Продолжить'){
  section=title; $('#settings').hidden=true; $('#heading').textContent=title;$('#body').textContent=body;
  $('#resume').textContent=button;$('#resume').hidden=false;menu.hidden=false;
  playing=false;keys.clear();hits.clear();right=forward=0;
  if(document.pointerLockElement)document.exitPointerLock();
}
function activate(){playing=true;menu.hidden=true;hud.hidden=false;hits.clear();}
$('#resume').onclick=activate;
$('#settings').hidden=true;$('#guide').hidden=true;
for(const id of ['sense','zoom','guideOn'])$('#'+id).closest('label').style.display='none';
const perfSelect=$('#quality');
perfSelect.insertAdjacentHTML('afterbegin','<option value="auto">Авто / производительность</option>');
perfSelect.value=explicit?quality:'auto';
perfSelect.addEventListener('change',()=>{
 const next=new URL(location.href);
 if(perfSelect.value==='auto')next.searchParams.delete('quality');
 else next.searchParams.set('quality',perfSelect.value);
 location.href=next.href;
});
$('#perf-button').addEventListener('click',()=>{
 panel('Графика','Авто отключает динамические тени и снижает разрешение при долгих кадрах. Сменить режим можно в любой момент.');
 $('#settings').hidden=false;
});
const closePerf=()=>{$('#settings').hidden=true;activate();};
$('#return').onclick=closePerf;
$('#resume').addEventListener('click',()=>{$('#settings').hidden=true;});
$('#touch [data-key=KeyV]').textContent='Камера';$('#touch [data-key=AltLeft]').textContent='Уклон';
$('#touch [data-key=KeyQ]').textContent='Цель';
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.target.matches('input,select'))return;
 if(['Space','Tab','ArrowUp','ArrowDown','ArrowRight','ArrowLeft','AltLeft'].includes(e.code))e.preventDefault();
 if(!e.repeat)hits.add(e.code);keys.add(e.code);
 if(e.code==='Escape'&&!e.repeat){
   if(playing)panel('Пауза','WASD — движение · Shift — бег · мышь — камера · ЛКМ — удар · пробел — прыжок · Alt — уклонение · E — взаимодействие.');
   else if(section!=='Загрузка'&&section!=='Ошибка')activate();
 }
});
document.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>{keys.clear();hits.clear();right=forward=0;});
for(const button of document.querySelectorAll('[data-key]')){
 const key=button.dataset.key;
 button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture(e.pointerId);if(key==='Escape'){panel('Пауза','Камера, движение и действия остаются на паузе.');return}if(key==='Aim')aim=!aim;hits.add(key);keys.add(key)});
 for(const name of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(name,()=>keys.delete(key));
}
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('pointerdown',e=>{
 if(!playing)return;
 if(e.pointerType==='touch'||e.button===1){drag=e.pointerId;cv.setPointerCapture(e.pointerId);return;}
 if(e.button===2){keys.add('Aim');cv.setPointerCapture(e.pointerId);return;}
 if(e.button===0){
   if(!mobile&&!document.pointerLockElement)cv.requestPointerLock?.()?.catch?.(()=>{});
   hits.add('Hit');
 }
});
for(const name of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(name,e=>{if(drag===e.pointerId)drag=null;keys.delete('Aim')});
document.addEventListener('pointermove',e=>{if(playing&&(document.pointerLockElement===cv||drag===e.pointerId)){dx+=e.movementX;dy+=e.movementY}});
cv.addEventListener('wheel',e=>{e.preventDefault();zoom+=Math.sign(e.deltaY)},{passive:false});
const pad=$('#pad');
function joystick(e){
 const b=pad.getBoundingClientRect();
 right=T.MathUtils.clamp((e.clientX-b.left-b.width/2)/40,-1,1);
 forward=T.MathUtils.clamp((b.top+b.height/2-e.clientY)/40,-1,1);
 pad.firstElementChild.style.transform='translate('+right*30+'px,'+(-forward*30)+'px)';
}
pad.onpointerdown=e=>{stick=e.pointerId;pad.setPointerCapture(stick);joystick(e)};
pad.onpointermove=e=>{if(stick===e.pointerId)joystick(e)};
for(const n of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(n,e=>{if(e.pointerId===stick){stick=null;forward=right=0;pad.firstElementChild.style.transform=''}});
const doorKeys={key:['staffGate','ledger'],seal:['stores'],water:['cooling'],frost:['workshop'],winch:['hatch','outer','loading'],token:['grille']};
function route(p,site){
 if(!p||(picked.has(p.id)&&p.id!=='lift'))return;
 picked.add(p.id);$('#notice').textContent=p.note||p.text;clearTimeout(route.timer);
 route.timer=setTimeout(()=>$('#notice').textContent='',4700);
 progress.open.add(p.id);
 for(const door of doorKeys[p.id]||[]){progress.open.add(door);progress.door[door]=0;}
 if(p.id==='plate')progress.steam=0;
 if(p.id==='lift')liftGoal=liftGoal>2?0:4.5;
 if(['rest','dispatch','yard'].includes(p.id))progress.checkpoint={x:p.x,y:p.y,z:p.z};
 site.rebuild();
}
try{
 $('#heading').textContent='Загрузка';$('#body').textContent='Загружаем кухонный район и Скара…';
 const renderer=new T.WebGLRenderer({canvas:cv,antialias:quality!=='low',powerPreference:'high-performance'});
 const context=renderer.getContext();
 const debug=context.getExtension('WEBGL_debug_renderer_info');
 const gpu=debug?context.getParameter(debug.UNMASKED_RENDERER_WEBGL):'';
 const software=/swiftshader|llvmpipe|software raster|microsoft basic render/i.test(gpu||'');
 const minRatio=software ? .43 : .55;
 let pixelRatio=Math.min(window.devicePixelRatio,profiles[quality].pixels,software && !explicit ? .50 : Infinity);
 renderer.setPixelRatio(pixelRatio);renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.shadowMap.enabled=quality!=='low';renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.localClippingEnabled=true;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(57,1,.08,570);
 const resize=()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight,false)};
 resize();window.addEventListener('resize',resize);
 const [gltf,site,scar]=await Promise.all([
   new GLTFLoader().loadAsync('../assets/scar-approved.glb'),
   createSite(scene,camera,quality,progress,telemetry),
   fetch('../assets/scar-motion.json').then(r=>{if(!r.ok)throw Error('Scar motion data '+r.status);return r.json();})
 ]);
 const combatClips=['Attack','ComboTwo','ComboThree','Ultimate','Heavy','Guard','DodgeLeft','DodgeRight','Dash','DodgeCut','Land'];
 const clips=Object.fromEntries(['Idle','Walk','Run','Sprint','Jump','Fall',...combatClips].map(n=>[n.toLowerCase(),n]));
 if(Object.values(clips).some(n=>!gltf.animations.some(c=>c.name===n)))throw Error('Missing required Scar animation clips');
 gltf.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
 const portrait=innerWidth<innerHeight;
 const portraitCamera=portrait?{
   explore:{fov:57,focus:1.45,zoom:1,offset:.10},
   combat:{fov:54,focus:1.56,zoom:.88,offset:.20}
 }:{};
 const motion=createMotion(camera,gltf,{...start,distance:portrait?5.60:4.45,config:{clips,height:2,gait:scar.gait,pathFps:scar.fps,paths:Object.fromEntries(Object.entries(scar.paths).map(([k,v])=>[k.toLowerCase(),v])),...portraitCamera}});
 scene.add(motion.hero);await site.stream(motion.state);site.rebuild();
 // A cheap contact shadow makes the feet readable when dynamic shadow passes are off.
 let contact;
 if(!renderer.shadowMap.enabled){
   const image=document.createElement('canvas');image.width=image.height=32;
   const ctx=image.getContext('2d'),g=ctx.createRadialGradient(16,16,2,16,16,16);
   g.addColorStop(0,'rgba(16,12,10,0.84)');g.addColorStop(.55,'rgba(16,12,10,0.38)');g.addColorStop(1,'rgba(16,12,10,0)');
   ctx.fillStyle=g;ctx.fillRect(0,0,32,32);
   contact=new T.Mesh(new T.PlaneGeometry(1.37,.91),new T.MeshBasicMaterial({map:new T.CanvasTexture(image),transparent:true,opacity:.57,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
   contact.rotation.x=-Math.PI/2;scene.add(contact);
 }
 motion.update(0,{},site.env);
 let prev=performance.now(), perfAfter=prev+1800, samples=[];
 const settle=(now,delta)=>{
   if(explicit||now<perfAfter||!playing||document.hidden||delta>650)return;
   samples.push(delta);
   if(samples.length<(software?25:75))return;
   const ordered=samples.slice().sort((a,b)=>a-b);
   const p75=ordered[Math.floor((ordered.length-1)*.75)];
   if(p75>25&&pixelRatio>minRatio){
     pixelRatio=Math.max(minRatio,pixelRatio-.075);
     renderer.setPixelRatio(pixelRatio);
     renderer.setSize(innerWidth,innerHeight,false);
     perfAfter=now+1200;
   }
   samples=[];
 };
 if(qa)window.__scarQA={state:motion.state,telemetry,clips:gltf.animations.map(x=>x.name),asset:'approved',draws:()=>renderer.info.render.calls,triangles:()=>renderer.info.render.triangles,resolution:()=>pixelRatio,software,frames:()=>frame};
 panel('Ночная смена','Исследуй тестовый район за Скара. WASD — движение, Shift — бег, мышь — камера, ЛКМ — удар, пробел — прыжок, Alt — уклонение, E — взаимодействие. На телефоне доступны экранные кнопки.','Войти в район');
 if(software&&!explicit)$('#body').textContent+=' Браузер сообщает, что рисует 3D на процессоре. Если игра тормозит, проверь аппаратное ускорение в браузере.';
 renderer.setAnimationLoop(time=>{
   const delta=time-prev;
   const dt=Math.max(0,Math.min(.10,delta/1000));prev=time;
   settle(time,delta);
   const s=motion.state;
   if(playing){
    const oldLift=progress.lift;
    progress.lift += T.MathUtils.clamp(liftGoal-progress.lift,-dt*1.35,dt*1.35);
    if(Math.abs(s.x-54)<1.49&&s.y>37.01&&s.y<39.99&&Math.abs(s.z-oldLift)<.12&&s.grounded)s.z+=progress.lift-oldLift;
    for(const k of Object.keys(progress.door))progress.door[k]=Math.min(1,progress.door[k]+dt*1.8);
    const was=(...c)=>c.some(x=>keys.has(x)), tap=(...c)=>c.some(x=>hits.has(x));
    const a=site.refresh(s,dt);
    if(tap('KeyQ'))lock=!lock;
    const target=lock&&a?.id==='repair'?a.points.find(p=>p.id==='target'&&Math.hypot(p.x-s.x,p.y-s.y)<12):null;
    motion.update(dt,{target,dx,dy,zoom,right:right+Number(was('KeyD','ArrowRight'))-Number(was('KeyA','ArrowLeft')),
     forward:forward+Number(was('KeyW','ArrowUp'))-Number(was('KeyS','ArrowDown')),
     sprint:was('ShiftLeft','ShiftRight'),run:was('KeyR'),jump:tap('Space'),dodge:tap('AltLeft','AltRight'),
     attack:tap('Digit4')?'ultimate':tap('Digit3')?'combothree':tap('Digit2')?'combotwo':tap('KeyG')?'heavy':tap('KeyC')?'dodgecut':tap('Hit','KeyF','Digit1')?'attack':null,
     aim:was('Aim')||aim,switchSide:tap('KeyV')},site.env);
    point=a?.points.find(p=>accessible(p,s.x,s.y,s.z,progress.open)&&(!picked.has(p.id)||p.id==='lift'));
    if(tap('KeyE'))route(point,site);
    if(tap('KeyM'))panel('Район',site.zones.map(z=>z.title).join(' · '));
    if(tap('Tab'))panel('Сумка',picked.size?'Найдено: '+[...picked].join(', '):'Пока пусто');
    $('#area').textContent=a?.title||'Кухонный район';
    $('#goal').textContent='Исследование · пробный контроллер Скара';
    $('#near').hidden=!point;if(point)$('#near').textContent=point.text+' · E';
    $('#reticle').hidden=!(aim||was('Aim'));
   }
   dx=dy=zoom=0;hits.clear();
   site.animate(s,time/1000,dt);
   if(contact){
     const y=site.env.floor(s.x,s.y,s.z);
     contact.position.set(s.x,y+.009,-s.y);
     contact.material.opacity=.57*Math.max(.14,1-Math.max(0,s.z-y)*.77);
     contact.visible=motion.hero.visible;
   }
   renderer.render(scene,camera);frame++;
 });
}catch(e){
 console.error(e);telemetry.error=String(e);panel('Ошибка','Не удалось загрузить тестовую сборку: '+e.message);$('#resume').hidden=true;
}
