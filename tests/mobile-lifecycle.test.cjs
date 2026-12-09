// V76.6 — actual lifecycle and input helpers with deterministic DOM/audio doubles.
const fs=require('node:fs'),assert=require('node:assert/strict'),c=fs.readFileSync('index.html','utf8');
const section=(a,b)=>{const i=c.indexOf(a),j=c.indexOf(b,i+a.length);assert.ok(i>=0&&j>i);return c.slice(i,j)};
let n=0;const check=x=>{assert.ok(x);n++};
new Function('check',section('let lifecycleAway=false;','document.addEventListener(\'visibilitychange\'')+`
let last=99,acc=.9,hudElapsed=0,renderDeadline=400,clears=0,pauses=0,resumes=0,suspends=0,timers=0,storyReset=0,cancelled=0,state='game',onlineMode=false,musicTimer=12;
const document={hidden:true},window={speechSynthesis:{cancel(){cancelled++}}},audioCtx={suspend(){suspends++;return {catch(){}}}},clearTimeout=()=>timers++,clearLocalInput=()=>clears++,togglePause=()=>{pauses++;state='pause'},initAudio=()=>resumes++,storyCinemaInput=code=>{check(code==='LifecycleReset');storyReset++};
suspendMobileLifecycle();suspendMobileLifecycle();check(lifecycleAway&&clears===1&&pauses===1&&suspends===1&&timers===1&&cancelled===1&&musicTimer===null);check(last===0&&acc===0&&hudElapsed===1&&Number.isNaN(renderDeadline));resumeMobileLifecycle();check(lifecycleAway&&resumes===0);document.hidden=false;resumeMobileLifecycle();check(!lifecycleAway&&state==='pause'&&resumes===0&&clears===2);
state='story';document.hidden=true;suspendMobileLifecycle();document.hidden=false;resumeMobileLifecycle();check(state==='story'&&resumes===1&&pauses===1&&storyReset===4);
state='game';onlineMode=true;document.hidden=true;suspendMobileLifecycle();document.hidden=false;resumeMobileLifecycle();check(state==='game'&&pauses===1&&resumes===2);
`)(check);
new Function('check',section('function bindTouchStick(','let fireBtnHeld=false;')+`
let state='game',fireBtnHeld=false,touchAimMode=false,onlineMode=false,isOnlineGuest=false;const player={},player2={},touchInput={},touchPrefs={response:'normal'},events={};let captured=null,releases=0;
const el={getBoundingClientRect:()=>({left:0,top:0,width:100,height:100}),addEventListener:(k,fn)=>events[k]=fn,setPointerCapture:id=>captured=id,hasPointerCapture:id=>captured===id,releasePointerCapture:id=>{captured=null;releases++;events.lostpointercapture({pointerId:id,preventDefault(){}})}};
const document={getElementById:()=>el},setKnob=()=>{},resetKnob=()=>{},initAudio=()=>{},stickVector=()=>({x:1,y:0,active:true});
bindTouchStick('aimPad','aim');const e=id=>({pointerId:id,clientX:100,clientY:50,preventDefault(){}});
events.pointerdown(e(1));check(touchInput.attack&&captured===1);events.pointerdown(e(2));check(captured===1);events.pointercancel(e(2));check(touchInput.attack);events.inputreset();check(!touchInput.attack&&!touchInput.aimActive&&captured===null&&releases===1);events.pointermove(e(1));check(!touchInput.attack);events.pointerdown(e(3));fireBtnHeld=true;events.pointerup(e(3));check(touchInput.attack&&!touchInput.aimActive&&releases===2);fireBtnHeld=false;events.inputreset();check(!touchInput.attack);state='pause';events.pointerdown(e(4));check(captured===null);
`)(check);
new Function('check',section('function battleProjectionHeight(','let battleRasterLayout=')+section('function screenToGame(','c.addEventListener(\'mousemove\'')+`
const W=480,H=270,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));let rect={left:0,top:0,width:0,height:0};const c={getBoundingClientRect:()=>rect};
const camera={y:135},world={h:1440},getComputedStyle=()=>({getPropertyValue:()=>""});
const zero=screenToGame(20,20);check(zero.x===240&&zero.y===135);rect={left:10,top:20,width:390,height:844};const p=screenToGame(205,442);check(Math.abs(p.x-240)<1e-9&&Math.abs(p.y-135)<1e-9);
`)(check);
check(c.includes("addEventListener('pagehide',suspendMobileLifecycle)"));check(c.includes("if(code==='LifecycleReset'){lastTime=null;return true}"));check(c.includes("if(!audioCtx||musicMode==='off'||document.hidden)return;"));check(c.includes("if(!audioCtx||audioCtx.state==='closed')"));
console.log('Mobile lifecycle: '+n+' assertions passed; simulated hide/show, touch cancellation, zero viewport and story clocks. Not a real device.');
