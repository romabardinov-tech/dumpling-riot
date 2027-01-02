/* Input, audio, saves and live presentation. */
(()=>{
'use strict';
const canvas=document.getElementById('battle'),layer=document.getElementById('keys');
const status=document.getElementById('status'),progress=document.getElementById('progress');
const runKey='cursed-blade.v1.run',bookKey='cursed-blade.v1.endings',audioKey='cursed-blade.v1.audio';
const held=new Set(),attacks=new Set();
const crossKey='cursed-blade.v1.cross',taps=new Set(),fingers=new Map();
const crossKeys={ArrowLeft:'goL',KeyA:'goL',ArrowRight:'goR',KeyD:'goR',
  ArrowUp:'leap',KeyW:'leap',Space:'leap',KeyJ:'chop',KeyX:'chop',
  ShiftLeft:'rush',ShiftRight:'rush',KeyE:'bind'};
const crossPads=new Set(Object.values(crossKeys));
let awaiting=false,dirty='',acc=0,last=0,uiScale=1,ctx,bus,fade,period=0,stamp=0;
// Hint to browsers that support a low-latency canvas. The simulation still runs at 60 Hz.
g=canvas.getContext('2d',{alpha:false,desynchronized:true})||canvas.getContext('2d',{alpha:false});
let lastTouch=0;
A.selected=0;
A.touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
function read(key){try{return localStorage.getItem(key)}catch{return null}}
function write(key,value){
  try{if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,value);return true}catch{return false}
}
A.book=Crossing.read(read(crossKey));
A.blood=read('cursed-blade.v1.blood')!=='off';
A.pixel=read('cursed-blade.v1.pixel')!=='off';
A.slot=Blade.restore(read(runKey));A.sound=read(audioKey)!=='off';
try{const book=JSON.parse(read(bookKey));if(Array.isArray(book))A.records=[...new Set(book.filter(i=>[0,1,2].includes(i)))]}catch{}
function save(){
  if(!A.s||A.s.visit)return;
  const data=Blade.save(A.s);
  if(data){A.slot=Blade.restore(data);A.saved=write(runKey,data)}
}
const music=new Audio('media/curse.mp3');music.loop=true;music.preload='none';
// Four custom 10-second atmosphere loops. Fetch once after the first gesture.
// Gain ramps overlap on a change of scene. Movement and loading never wait on audio.
let ambience=null,loadingBed=false,playing=null;
// Short swish and armor contact share a small audio sprite. If decoding is
// unavailable the synthesized effects below continue working on their own.
let steel=null,loadingSteel=false,links=null;
let fireside=null,hunter=null,fireSound=null,requested=false;
function prepareCamp(){
  if(!ctx||A.page!=='roam'||!A.sound||requested)return;
  requested=true;
  const clip=path=>fetch(path).then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b));
  clip('media/hunter.mp3').then(b=>hunter=b).catch(()=>{});
  clip('media/camp.mp3').then(b=>{fireside=b;campSound()}).catch(()=>{})
}
function campSound(){
  if(!ctx||!fireside)return;
  const live=A.sound&&A.page==='roam'&&!document.hidden&&Hollows.atCamp(A.roam,8);
  if(!live){
    if(fireSound){
      fireSound.gain.gain.setTargetAtTime(.0001,ctx.currentTime,.075);
      fireSound.source.stop(ctx.currentTime+.4);fireSound=null
    }
    return
  }
  if(!fireSound){
    const source=ctx.createBufferSource(),gain=ctx.createGain();
    source.buffer=fireside;source.loop=true;source.connect(gain);gain.connect(ctx.destination);
    gain.gain.value=0;source.start();fireSound={source,gain}
  }
  const h=A.roam.hero,a=A.roam.camp,d=Math.hypot(h.x/18-a.x-.5,h.y/18-a.y);
  fireSound.gain.gain.setTargetAtTime(.42*Math.max(0,1-d/9),ctx.currentTime,.11)
}
function prepareSteel(){
  if(!ctx||loadingSteel||steel||!['cross','roam'].includes(A.page)||!A.sound)return;
  loadingSteel=true;
  fetch('media/shackle.mp3').then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b))
    .then(b=>links=b).catch(()=>{});
  fetch('media/steel.mp3').then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b))
    .then(b=>steel=b).catch(()=>{})
}
function bladeSound(impact,cut){
  if(!steel)return false;
  const src=ctx.createBufferSource(),gain=ctx.createGain();
  src.buffer=steel;
  src.playbackRate.value=(impact?[.84,1,.65,.76]:[.86,1.04,.74,.92])[cut];
  gain.gain.value=(impact?1.18:.82)*(cut===2?1.19:1);
  src.connect(gain);gain.connect(bus);
  src.start(ctx.currentTime,impact?.55:0,impact?.79:.5);
  return true
}
function bed(){
  if(!ctx)return;
  const live=A.sound&&!document.hidden&&(A.page==='run'&&A.s||A.page==='cross'&&A.cross||A.page==='roam'&&A.roam);
  const z=live?(A.page==='roam'?Hollows.skyType(A.roam.lastArea):A.page==='cross'?A.cross.level:A.s.zone):-1,now=ctx.currentTime;
  if(playing&&playing.z!==z){
    playing.gain.gain.setTargetAtTime(.0001,now,.095);
    playing.source.stop(now+.55);playing=null
  }
  if(!live||playing)return;
  if(!ambience){
    if(loadingBed)return;
    loadingBed=true;
    fetch('media/night.mp3').then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b))
      .then(data=>{ambience=data;bed()}).catch(()=>{});
    return
  }
  const source=ctx.createBufferSource(),gain=ctx.createGain();
  source.buffer=ambience;source.loop=true;source.loopStart=z*10;source.loopEnd=z*10+10;
  gain.gain.value=0;gain.gain.setTargetAtTime([.33,.44,.28,.54][z],now,.22);
  source.connect(gain);gain.connect(ctx.destination);
  source.start(now,source.loopStart);playing={source,gain,z}
}
function volume(){
  prepareSteel();prepareCamp();campSound();bed();
  music.volume=A.page==='cross'&&A.cross?.mode==='hearing'?.12:A.page==='run'?(A.s?.side ? .14 : .29):.29;
  if(!A.sound||document.hidden){music.pause();return}
  if(music.paused){try{const v=music.play();v?.catch(()=>{})}catch{}}
}
function unlock(){
  if(!A.sound)return;
  try{
    if(!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)();bus=ctx.createGain();bus.gain.value=.29;bus.connect(ctx.destination)}
    if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  }catch{ctx=null}
  volume()
}
function sound(id){
  if(!ctx||!A.sound||document.hidden)return;
  function tone(a,b,life,gain,type='sine',delay=0){
    const t=ctx.currentTime+delay,env=ctx.createGain(),v=ctx.createOscillator();
    v.type=type;v.frequency.setValueAtTime(a,t);v.frequency.exponentialRampToValueAtTime(b,t+life);
    env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(gain,t+.007);
    env.gain.exponentialRampToValueAtTime(.0001,t+life);v.connect(env);env.connect(bus);
    v.start(t);v.stop(t+life+.01)
  }
  function noise(time,hz,vol){
    const frames=Math.ceil(time*ctx.sampleRate),b=ctx.createBuffer(1,frames,ctx.sampleRate),d=b.getChannelData(0);
    for(let i=0;i<frames;i++)d[i]=(Math.random()*2-1)*(1-i/frames)**2;
    const node=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),v=ctx.createGain();
    v.gain.value=vol;node.buffer=b;filter.type='bandpass';filter.frequency.value=hz;
    filter.frequency.exponentialRampToValueAtTime(190,ctx.currentTime+time);
    node.connect(filter);filter.connect(v);v.connect(bus);node.start()
  }
  const actor=A.page==='roam'?A.roam?.hero:A.cross?.hero;
  switch(id){
    case 'hunter':{
      if(hunter){const source=ctx.createBufferSource();source.buffer=hunter;source.connect(bus);source.start()}
      tone(96,40,1.31,.53,'triangle');noise(.67,1330,.29);break
    }
    case 'dig':noise(.17,1720,.49);tone(215,67,.12,.43,'triangle');break;
    case 'place':noise(.11,935,.26);tone(145,76,.14,.53);break;
    case 'unchain':case 'hear':case 'counter':case 'ward':{
      if(links){
        const src=ctx.createBufferSource(),gain=ctx.createGain();
        src.buffer=links;src.connect(gain);gain.connect(bus);
        src.playbackRate.value={unchain:.81,hear:.67,counter:1.04,ward:1.35}[id];
        gain.gain.value=id==='hear'?.63:id==='ward'?.76:1.27;
        src.start(ctx.currentTime,id==='hear'?.19:0)
      }else tone(1780,622,.61,.23,'triangle');
      if(id==='counter')tone(155,35,.58,.77,'triangle');
      break
    }
    case 'omen':tone(105,43,.66,.42,'triangle');noise(.57,710,.31);break;
    case 'consume':tone(212,36,1.33,.79,'triangle');tone(87,44,1.28,.6);noise(.81,550,.5);break;
    case 'wave':tone(330,50,.44,.47,'triangle');noise(.4,1800,.41);break;
    case 'step':{
      const side=A.page==='cross'||A.page==='roam';
      const k=A.page==='roam'?Hollows.skyType(A.roam.lastArea):side?A.cross.level:A.s.zone,loud=(side?actor.dash:A.s.dash) ? .19 : .088;
      noise(k===0?.12:.082,[1950,3600,1240,1680][k],loud);
      tone(141,k===2?95:72,.083,.045,'triangle');break
    }
    case 'jump':noise(.12,2100,.17);tone(110,265,.17,.13,'triangle');break;
    case 'land':noise(.14,860,.29);tone(93,52,.104,.18);break;
    case 'cut':noise(.25,1830,.4);break;
    case 'down':noise(.31,720,.44);tone(218,67,.23,.22);break;
    case 'heal':tone(717,910,.54,.11);break;
    case 'gem':tone(1120,1370,.19,.15,'sine');break;
    case 'smash':noise(.31,1705,.88);tone(215,60,.205,.44,'triangle');noise(.13,4470,.39);break;
    case 'stairs':noise(.53,530,.41);tone(156,63,.57,.23,'triangle');break;
    case 'ignite':tone(800,774,.53,.18);tone(1332,1332,.4,.05,'sine',.04);break;
    case 'treasure':tone(660,661,1.3,.27);tone(1318,1317,1.4,.15,'sine',.071);noise(.41,4100,.15);break;
    case 'reveal':tone(146,143,1.5,.4);tone(318,313,1.32,.2);tone(547,545,.86,.08);break;
    case 'slice':if(!bladeSound(false,actor.cut))noise(.19,2860,.51);break;
    case 'steel':{
      const strong=actor.cut===2;
      if(!bladeSound(true,actor.cut))noise(.16,2570,.68);
      tone(strong?133:174,48,strong?.29:.17,strong?.84:.54,'triangle');
      noise(.115,635,strong?.66:.43);break
    }
    case 'swing':noise(.21,3850,.56);break;
    case 'hurt':tone(1050,400,.11,.14,'triangle');noise(.12,735,.79);break;
    case 'damage':tone(126,35,.49,.79);noise(.22,960,.81);break;
    case 'skill':noise(.34,1580,.65);tone(123,433,.49,.35,'triangle');break;
    case 'dash':noise(.27,2440,.74);break;
    case 'claim':case 'win':case 'seal':tone(100,48,.82,.62);tone(932,890,1.3,.19,'sine',.04);tone(1456,1400,.83,.09,'sine',.07);break;
    case 'drop':case 'lost':tone(220,38,.96,.58,'triangle');noise(.66,460,.8);break;
    case 'click':tone(540,370,.118,.24,'triangle');break
  }
}
function resize(){
  const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
  portrait=w/h<.94;short=!portrait&&h<553;
  const square=!portrait&&w/h<1.38;
  uiScale=portrait?Math.min(w/396,h/753):short?Math.min(w/810,h/451):square?Math.min(w/950,h/680):Math.min(w/1190,h/706);
  uiScale=clamp(uiScale,.51,1.75);
  W=w/uiScale;H=h/uiScale;
  const safe=getComputedStyle(document.getElementById('safe'));
  A.safe={t:parseFloat(safe.paddingTop)/uiScale||0,r:parseFloat(safe.paddingRight)/uiScale||0,
    b:parseFloat(safe.paddingBottom)/uiScale||0,l:parseFloat(safe.paddingLeft)/uiScale||0};
  pad=Math.max(A.safe.l,A.safe.r)+(portrait?15:short?17:28);
  const ratio=Math.min(2,window.devicePixelRatio||1,Math.sqrt(2950000/(w*h)));
  canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  g.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
  dirty='';A.stick=null
}
function clear(){
  pointer=null;digTap=null;if(A.roam)A.roam.aim=null;
  taps.clear();fingers.clear();held.clear();A.stick=null;attacks.clear();A.hot='';A.cursor='';A.press='';A.crossHeld=null;awaiting=false
}
function page(next){
  clear();A.page=next;dirty='';acc=0;last=0;volume();
  status.textContent=({roam:'Край Немоты',worldMap:'Карта мира',roamPause:'Пауза',workshop:'Мастерская',cross:Crossing.names[A.cross?.level],crossPause:'Пауза. Выбор уровня',home:'Главное меню',reel:'Флипбуки',atlas:'Вся карта',local:'Текущая локация',run:A.s?.visit?'Прогулка. '+Blade.zones[A.s.zone].name:A.s?Blade.objective(A.s):'',pause:'Пауза',cast:'Носители',help:'Правила',map:'Карта',result:'Итог',confirm:'Новый забег'})[next]||''
}
function launch(fresh){
  A.s=!fresh&&A.slot?Blade.restore(Blade.save(A.slot)):Blade.create((Date.now()^Math.floor(Math.random()*2147483647))>>>0);
  A.effects=[];period=0;page('run');save()
}
function tour(zone=0){
  A.s=Blade.walkabout(zone,A.s);A.effects=[];page(A.page==='atlas'?'atlas':'run')
}
function pause(){
  if(A.page==='run'&&!A.s.visit){save();page('pause')}
}
function crossSave(){
  if(A.cross?.started)A.crossSaved=write(crossKey,Crossing.save(A.cross))
}
function crossStart(i=A.book.level){
  if(A.cross?.level!==i||A.cross.mode==='won')A.cross=Crossing.create(i,A.book);
  page('cross')
}
function crossPause(){
  if(A.cross.mode!=='won'){crossSave();page('crossPause')}
}
function crossTick(){
  const s=A.cross,active=new Set(fingers.values());
  for(const key of held)active.add(crossKeys[key]);
  A.crossHeld=active;
  Crossing.tick(s,{
    x:Number(active.has('goR')||taps.has('goR'))-Number(active.has('goL')||taps.has('goL')),
    jump:taps.has('leap'),hold:active.has('leap'),attack:active.has('chop'),hit:taps.has('chop'),
    dash:taps.has('rush'),swap:taps.has('bind')
  });
  taps.clear();
  crossEvents(s)
}
function crossEvents(s){
  if(s.events.includes('save'))crossSave();
  for(const id of s.events){
    if(id==='save'||id==='swing')continue;
    sound(id==='treasure'?'gem':id);
    if(id==='win'){status.textContent=s.level===3?Crossing.ending(s).join('. '):Crossing.names[s.level]+'. Путь пройден';clear();dirty=''}
  }
  s.events.length=0
}
const worldKey='cursed-blade.v1.hollows';
const worldKeys={...crossKeys,ArrowDown:'sink',KeyS:'sink',KeyQ:'ring',KeyH:'heal'};
const inWorld=()=>['roam','roamPause','worldMap','workshop'].includes(A.page);
let pointer=null,digTap=null,autoSave=0;
function worldSave(){
  if(!A.roam)return;
  autoSave=5;
  A.roamSaved=write(worldKey,Hollows.save(A.roam))
}
function explore(){
  if(!A.roam){
    const data=read(worldKey);
    A.roam=Hollows.read(data,Math.floor(Math.random()*4294967296));
    if(!data)worldSave()
  }
  page('roam')
}
function worldEvents(s){
  for(const id of s.events){
    if(id==='edit')autoSave=Math.min(autoSave,.45);
    else if(id==='save')worldSave();
    else if(id==='area')bed();
    else sound(id)
  }
  if(s.textT>0&&status.textContent!==s.notes)status.textContent=s.notes;
  s.events.length=0
}
function worldAction(id,e){
  const s=A.roam;
  if(id==='chapters'){worldSave();crossStart(A.cross?.level);return}
  if(id==='roam'||id==='resumeWorld'||id===A.page){page('roam');return}
  if(['worldMap','workshop','roamPause'].includes(id)){
    s.travel=s.checkpoint;s.focus=null;s.workText='';s.redraw=true;worldSave();page(id);return
  }
  if(A.page==='worldMap'){
    const list=Hollows.routes(s);
    if(id==='prevBell'||id==='nextBell'){
      const step=id==='prevBell'?-1:1;
      s.travel=list[(list.indexOf(s.travel)+step+list.length)%list.length];
      s.focus=Hollows.markAt(s,s.travel)
    }
    if(id==='center')s.focus=null;
    if(id==='globe'||id==='survey')RoamUI.mapClick(s,id,e?.clientX/uiScale,e?.clientY/uiScale);
    if(id==='clearMark')s.waypoint=null;
    if(id==='survey'||id==='clearMark')worldSave();
    if(id==='travel'&&Hollows.safeBell(s,s.travel)){worldEvents(s);page('roam')}
    return
  }
  if(A.page==='workshop'&&/^forge[0-4]$/.test(id)){
    const i=+id.slice(-1),r=Hollows.recipes[i],made=Hollows.craft(s,i);
    const reason=i===4&&(s.hero.stand<0?'Сначала встань на землю':Hollows.campSite(s));
    s.workText=made?'Готово · '+r[0]:s.upgrades[i]?'Улучшение уже действует':reason||'Нужно больше материалов';
    worldEvents(s);if(i===4&&made)page('roam');return
  }
  if(A.page!=='roam')return;
  if(/^kit[0-4]$/.test(id)){
    s.tool=+id.slice(-1);Hollows.tell(s,Hollows.tools[s.tool],1.3);return
  }
  if(id==='heal'&&(!s.herbs||s.hp>=Hollows.hpMax(s)))Hollows.tell(s,s.herbs?'Все сердца целы':'Нужна сердечная трава');
  taps.add(id)
}
function worldAim(){
  const s=A.roam,c=s.cam;
  if(!c||!pointer)return null;
  return {x:Math.floor((Math.round(c.x)+c.width*pointer.x/W)/Hollows.T),
    y:Math.floor((Math.round(c.y)+c.height*pointer.y/H)/Hollows.T),tool:pointer.brick?1:s.tool}
}
function worldTick(){
  const s=A.roam,active=new Set(fingers.values());
  for(const key of held)active.add(worldKeys[key]);
  const down=id=>active.has(id)||taps.has(id);
  A.crossHeld=active;
  s.aim=worldAim();
  const dig=digTap||(pointer?.down?s.aim:null);
  Hollows.tick(s,{x:Number(down('goR'))-Number(down('goL')),jump:taps.has('leap'),hold:active.has('leap'),
    down:down('sink'),dash:taps.has('rush'),attack:down('chop'),shift:taps.has('ring'),heal:taps.has('heal'),dig});
  if(!s.lock){taps.clear();digTap=null}
  worldEvents(s);
  if(s.camp&&s.tip%9===0)campSound();
  if(s.first&&(autoSave-=Hollows.dt)<=0)worldSave()
}
function worldKeydown(k){
  if(k==='KeyB'||k==='KeyM'){
    worldAction(k==='KeyB'?'workshop':'worldMap');return
  }
  if(A.page!=='roam'){
    if(k==='Enter')worldAction('roam');
    if(/^Digit[1-5]$/.test(k))worldAction('forge'+(+k.slice(-1)-1));
    if(k==='ArrowLeft'||k==='ArrowRight')worldAction(k==='ArrowLeft'?'prevBell':'nextBell');
    return
  }
  if(/^Digit[1-5]$/.test(k)){worldAction('kit'+(+k.slice(-1)-1));return}
  if(k==='KeyH')worldAction('heal');
  else if(worldKeys[k]&&k!=='KeyE'){held.add(k);taps.add(worldKeys[k])}
}
function back(){
  if(inWorld()){worldAction(A.page==='roam'?'roamPause':'roam');return}
  if(A.page==='cross'&&A.cross.mode==='hearing'){actionInput('leave');return}
  if(A.page==='cross'){if(A.cross.mode==='won')page('home');else crossPause();return}
  if(A.page==='crossPause'){page('cross');return}
  if(A.page==='atlas')page('run');
  else if(A.page==='run'&&A.s.visit){A.s=null;A.effects=[];page('home')}
  else if(A.page==='run')pause();
  else if(A.page==='pause')page('run');
  else if(A.page==='local')page('map');
  else if(A.page==='map')page('run');
  else if(A.page==='help')page(A.back);
  else if(A.page==='reel')page(Reel.v.origin);
  else page('home')
}
function axis(){
  return {
    x:(A.stick?.dx||0)+(held.has('KeyD')||held.has('ArrowRight')?1:0)-(held.has('KeyA')||held.has('ArrowLeft')?1:0),
    y:(A.stick?.dy||0)+(held.has('KeyS')||held.has('ArrowDown')?1:0)-(held.has('KeyW')||held.has('ArrowUp')?1:0)
  }
}
function actionInput(id,e){
  const s=A.s;
  if(id==='sound'){
    A.sound=!A.sound;write(audioKey,A.sound?'on':'off');if(A.sound)unlock();else volume();return
  }
  if(id==='gore'){
    A.blood=!A.blood;write('cursed-blade.v1.blood',A.blood?'on':'off');return
  }
  if(id==='openRoam'){crossSave();explore();return}
  if(inWorld()){worldAction(id,e);return}
  if(A.page==='cross'&&id==='hear'){
    if(Crossing.hear(A.cross)){
      clear();volume();sound('hear');
      const w=Crossing.witnesses[A.cross.level];
      status.textContent=w.name+'. '+w.words+' 1. Освободить. 2. Отдать мечу. Escape. Уйти.'
    }
    return
  }
  if(A.page==='cross'&&A.cross.mode==='hearing'){
    if(Crossing.choose(A.cross,id)){
      clear();volume();crossEvents(A.cross);
      status.textContent=id==='leave'?Crossing.names[A.cross.level]:A.cross.notes
    }
    return
  }
  if(id==='crossGo'){crossStart(A.cross?.level);return}
  if(id==='crossPause'){crossPause();return}
  if(id==='crossResume'){page('cross');return}
  if(id==='classic'){crossSave();page('home');return}
  if(id==='crossNext'){crossStart((A.cross.level+1)%4);return}
  if(/^route[0-3]$/.test(id)){crossSave();crossStart(Number(id.slice(-1)));return}
  if(A.page==='cross'&&crossPads.has(id)){taps.add(id);return}
  if(id==='back'||id==='backBottom'){back();return}
  if(id==='pixel'){
    A.pixel=!A.pixel;write('cursed-blade.v1.pixel',A.pixel?'on':'off');dirty='';return
  }
  if(id==='tour'){tour();return}
  if(s?.side&&A.page==='run'&&(id==='shortcut'||id==='take')){
    if(Blade.shortcut(s))clear();
    return
  }
  if(s?.visit&&(A.page==='run'||A.page==='atlas')){
    if(id==='nextMap'||id==='prevMap'){tour((s.zone+(id==='nextMap'?1:3))%4);return}
    if(id==='map'||id==='view'||id==='walk'){page(A.page==='run'?'atlas':'run');return}
    if(id!=='dash'&&id!=='attack')return
  }
  if(id==='reel'){Reel.open(A.page);page('reel');return}
  if(A.page==='reel'){Reel.handle(id);return}
  if(id==='help'){A.back=A.page;page('help');return}
  if(id==='local'||id==='inspect'){page('local');return}
  if(id==='resume'||id==='resumeBottom'){page('run');return}
  if(id==='home'){if(A.page==='pause')save();page('home');return}
  if(id==='start'||id==='reset'){launch(id==='reset');return}
  if(id==='fresh'){page('confirm');return}
  if(id==='cast'){A.selected=0;page('cast');return}
  if(id.startsWith('role')){A.selected=Number(id.slice(4));return}
  if(A.page!=='run'||!s)return;
  if(id==='pause'){pause();return}
  if(id==='map'){save();page('map');return}
  if(id.startsWith('gift')){if(Blade.choose(s,Number(id.slice(4)))){clear();dirty='';save()}return}
  if(s.state!=='play')return;
  if(id==='skill'&&!s.side)Blade.special(s);
  if(id==='attack')awaiting=true;
  if(id==='take')Blade.take(s);
  if(id==='dash'){const v=axis();Blade.evade(s,v.x,v.y)}
}
let tether;
function locate(b,item){
  b.style.left=item.x*uiScale+'px';b.style.top=item.y*uiScale+'px';
  b.style.width=item.w*uiScale+'px';b.style.height=item.h*uiScale+'px'
}
function buttons(){
  const key=A.page+':'+A.buttons.map(t=>t.id+'/'+t.title).join(',');
  if(key===dirty){
    if(tether){
      const item=A.buttons.find(b=>b.id==='hear');
      if(item.x!==tether.x||item.y!==tether.y){
        locate(tether.b,item);tether.x=item.x;tether.y=item.y
      }
    }
    return
  }
  tether=null;layer.replaceChildren();dirty=key;
  for(const item of A.buttons){
    const b=document.createElement('button');
    b.type='button';b.dataset.cmd=item.id;b.ariaLabel=item.title;b.textContent=item.title;
    locate(b,item);
    if(item.id==='hear')tether={b,x:item.x,y:item.y};
    b.onpointerenter=e=>{if(e.pointerType==='mouse'){A.hot=item.id;A.cursor=''}};
    b.onpointerleave=()=>{if(A.hot===item.id)A.hot=''};
    b.onpointerdown=e=>{
      if(e.button!==0)return;
      e.preventDefault();onTouch(e);unlock();
      A.press=item.id;
      if(A.page==='cross'&&crossPads.has(item.id)||A.page==='roam'&&(crossPads.has(item.id)||item.id==='sink')){
        fingers.set(e.pointerId,item.id);
        try{b.setPointerCapture(e.pointerId)}catch{}
      }else if(item.id==='attack')attacks.add(e.pointerId);
      else if(!['take','dash','skill'].includes(item.id))sound('click');
      actionInput(item.id,e)
    };
    b.onclick=e=>{if(e.detail===0){unlock();actionInput(item.id)}};
    layer.appendChild(b)
  }
}
function onTouch(e){
  if(e.pointerType==='touch'||e.pointerType==='pen'){lastTouch=performance.now();if(!A.touch){A.touch=true;dirty=''}}
}
function joystick(e){
  if(A.page==='roam'&&(!pointer?.down||pointer.id===e.pointerId)){
    if(pointer?.down||e.pointerType==='mouse'&&e.target===canvas){
      pointer={...pointer,x:e.clientX/uiScale,y:e.clientY/uiScale};
    }else pointer=null
  }
  const press=fingers.get(e.pointerId);
  if(press==='goL'||press==='goR'){
    const left=A.buttons.find(b=>b.id==='goL');
    if(left){
      const x=e.clientX/uiScale;
      const next=x<left.x+left.w?'goL':'goR';
      if(next!==press){
        fingers.set(e.pointerId,next);taps.delete(press);
        if(A.press===press)A.press=next
      }
    }
    return
  }
  const stick=A.stick;if(stick?.id!==e.pointerId)return;
  const dx=e.clientX/uiScale-stick.x,dy=e.clientY/uiScale-stick.y;
  const d=Math.hypot(dx,dy),n=Math.max(42,d);
  stick.dx=d<5?0:dx/n;stick.dy=d<5?0:dy/n
}
canvas.addEventListener('pointerdown',e=>{
  if(A.page==='roam'&&(e.button===0||e.button===2)){
    e.preventDefault();unlock();onTouch(e);
    pointer={x:e.clientX/uiScale,y:e.clientY/uiScale,brick:e.button===2,id:e.pointerId,down:true};
    digTap=worldAim();
    try{canvas.setPointerCapture(e.pointerId)}catch{}
    return
  }
  if(A.page==='cross'&&A.cross.mode==='play'&&e.button===0){
    e.preventDefault();unlock();onTouch(e);
    if(e.pointerType==='mouse'){fingers.set(e.pointerId,'chop');taps.add('chop')}
    return
  }
  if(e.button!==0||A.page!=='run'||A.s.state!=='play')return;
  e.preventDefault();unlock();onTouch(e);
  const x=e.clientX/uiScale,y=e.clientY/uiScale;
  if(A.touch&&e.pointerType!=='mouse'){
    if(x>W*.56||A.stick)return;
    const base={x:A.safe.l+(portrait?75:short?86:111),y:H-A.safe.b-(short?78:94)};
    const near=dist({x,y},base)<69;
    A.stick={id:e.pointerId,x:near?base.x:x,y:near?base.y:y,dx:0,dy:0};
    joystick(e)
  }else{attacks.add(e.pointerId);awaiting=true}
  try{canvas.setPointerCapture(e.pointerId)}catch{}
});
window.addEventListener('pointermove',joystick);
function up(e){
  if(pointer?.id===e.pointerId)pointer=null;
  if(A.stick?.id===e.pointerId)A.stick=null;
  fingers.delete(e.pointerId);attacks.delete(e.pointerId);A.press=''
}
window.addEventListener('pointerup',up);
window.addEventListener('pointercancel',up);
window.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  const k=e.code;
  if(e.target instanceof HTMLButtonElement&&['Space','Enter'].includes(k)&&A.page!=='run'&&A.page!=='roam'&&!(A.page==='cross'&&A.cross.mode==='play'))return;
  if(['Space','Enter','ArrowLeft','ArrowUp','ArrowDown','ArrowRight','Escape'].includes(k))e.preventDefault();
  if(e.repeat)return;
  unlock();
  if(k==='Escape'||k==='KeyP'){back();return}
  if(inWorld()){worldKeydown(k);return}
  if(A.page==='cross'||A.page==='crossPause'){
    if(A.page==='crossPause'||A.cross.mode==='won'||A.cross.mode==='hearing'){
      const valid=id=>A.buttons.some(b=>b.id===id);
      if(k.startsWith('Arrow')){
        const options=(A.cross.mode==='hearing'?['free','blood','leave']:
          ['crossResume','crossNext','route0','route1','route2','route3','openRoam','gore','classic']).filter(valid);
        if(!options.length)return;
        const pos=options.indexOf(A.cursor),sign=k==='ArrowUp'||k==='ArrowLeft'?-1:1;
        A.cursor=options[pos<0?(sign<0?options.length-1:0):(pos+sign+options.length)%options.length];
        A.hot='';status.textContent=A.buttons.find(b=>b.id===A.cursor).title;
        return
      }
      if(k==='Enter'&&A.cursor&&valid(A.cursor)){actionInput(A.cursor);return}
    }
    if(A.page==='crossPause'||A.cross.mode==='won'){
      if(k==='Enter')actionInput(A.cross.mode==='won'?'crossNext':'crossResume');
      if(/^Digit[1-4]$/.test(k))actionInput('route'+(Number(k.slice(-1))-1))
    }else if(A.cross.mode==='hearing'){
      if(k==='Digit1'||k==='Digit2')actionInput(k==='Digit1'?'free':'blood')
    }else if(k==='KeyF')actionInput('hear');
    else if(crossKeys[k]){held.add(k);taps.add(crossKeys[k])}
    return
  }
  if(A.page==='reel'){Reel.key(k);return}
  if(A.s?.visit&&(A.page==='run'||A.page==='atlas')){
    if(/^Digit[1-4]$/.test(k)){tour(Number(k.slice(-1))-1);return}
    if(k==='KeyM'){actionInput('view');return}
    if(k==='BracketLeft'||k==='BracketRight'){actionInput(k==='BracketLeft'?'prevMap':'nextMap');return}
  }
  if(k==='KeyM'&&['map','local'].includes(A.page)){page('run');return}
  if(k==='Enter'&&A.page==='home'){launch(false);return}
  if(k==='Enter'&&A.page==='pause'){back();return}
  if(k==='Enter'&&A.page==='result'){launch(true);return}
  if(A.page!=='run')return;
  if(A.s.state==='gift'&&/^Digit[123]$/.test(k)){
    const btn=A.buttons[Number(k.slice(-1))-1];if(btn)actionInput(btn.id);return
  }
  held.add(k);
  if(k==='KeyM')actionInput('map');
  if(k==='KeyQ')actionInput('skill');
  if(k==='KeyE')actionInput('take');
  if(k.startsWith('Shift'))actionInput('dash');
  if(k==='Space'||k==='KeyJ')awaiting=true
});
window.addEventListener('keyup',e=>held.delete(e.code));
function suspend(){
  if(A.page==='roam'&&A.roam?.first)worldAction('roamPause');
  clear();if(A.page==='run')pause();
  if(A.page==='cross'&&A.cross.started)crossPause();
  music.pause();
  if(ctx?.state==='running')ctx.suspend().catch(()=>{})
}
window.addEventListener('blur',suspend);
window.addEventListener('pagehide',suspend);
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()});
window.addEventListener('resize',resize);
function simulate(){
  const s=A.s;
  const v=axis();
  Blade.tick(s,{...v,attack:awaiting||attacks.size>0||held.has('Space')||held.has('KeyJ')});
  awaiting=false;
  const before=A.effects.length;
  Lands.track(s,A.effects);
  if(A.effects.length>before&&A.effects[before].hero)sound('step');
  for(const e of s.events){
    fxEvents(A.effects,e);sound(e.id);
    if(e.id==='save')save();
    if(e.id==='seal'){save();clear();dirty=''}
    if(e.id==='zone'){A.effects=[];volume();status.textContent=Trails.mapName(s)||zones[s.zone].name}
    if(e.id==='treasure')status.textContent=s.notice;
    if(e.id==='claim')status.textContent=roles[e.k].name
  }
  s.events.length=0;
  if(s.state==='won'||s.state==='lost'){
    if(s.state==='won'&&!A.records.includes(s.ending)){
      A.records.push(s.ending);write(bookKey,JSON.stringify(A.records))
    }
    write(runKey,null);A.slot=null;page('result');return
  }
  if(!s.visit&&s.state==='play'&&(period+=Blade.STEP)>6){period=0;save()}
}
function frame(now){
  const dt=last?Math.min(.10,(now-last)/1000):0;last=now;
  if(!document.hidden){
    if(!reduced)clock+=dt;
    if(A.page==='reel')Reel.update(dt);
    if(A.page==='roam'){
      acc+=dt;
      while(acc>=Hollows.dt){acc-=Hollows.dt;worldTick()}
    }
    if(A.page==='cross'){
      acc+=dt;
      while(acc>=Crossing.dt){acc-=Crossing.dt;crossTick()}
    }
    if(A.page==='run'){
      acc+=dt;
      while(acc>=Blade.STEP&&A.page==='run'){
        acc-=Blade.STEP;simulate()
      }
      for(const e of A.effects)e.age+=dt;
      A.effects=A.effects.filter(e=>e.age<e.life)
    }
    if(A.page==='roam'||A.page==='cross'||A.page==='run'||A.page==='reel'||dirty===''||now-stamp>=1000/30){
      render();buttons();stamp=now
    }
  }
  requestAnimationFrame(frame)
}
function load(src){
  return new Promise((ok,fail)=>{const img=new Image();img.onload=()=>ok(img);img.onerror=fail;img.src=src})
}
async function boot(){
  const [cover,lands,cast,backs,capes,paths,distance,witnesses]=await Promise.all([load('media/cover.webp'),load('media/lands.webp'),load('media/cast.webp'),
    load('media/backs.webp'),load('media/capes.webp'),load('media/paths.webp'),load('media/distance.webp'),load('media/witnesses.webp'),
    document.fonts?.load('700 36px BladeTitle').catch(()=>{}),document.fonts?.load('16px Cabin').catch(()=>{})]);
  Object.assign(art,{cover,lands,cast,backs,capes,paths,distance,witnesses});resize();progress.hidden=true;
  const search=new URLSearchParams(location.search);
  if(search.has('maps'))tour(clamp((Number(search.get('maps'))|0)-1,0,3));
  else if(search.has('flipbook')){Reel.open('home');page('reel')}
  else if(!search.has('classic')&&!search.has('side'))explore();
  else if(!search.has('classic')){
    const next=A.book.maps[A.book.level]?.won?(A.book.level+1)%4:A.book.level;
    crossStart(search.has('side')?clamp((Number(search.get('side'))|0)-1,0,3):next)
  }
  requestAnimationFrame(frame)
}
boot().catch(()=>{progress.textContent='Не удалось открыть иллюстрации. Перезагрузи игру.'})
})();
