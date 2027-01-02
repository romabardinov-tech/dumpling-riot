// Exercise the real interface and input handlers. The drawing sink only checks
// geometry. Verify font metrics, colours and animation in a browser as well.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');

async function app(touch,open=false){
  class Button{constructor(){this.style={};this.dataset={}}}
  const keys=[],events={},on=(name,cb)=>events[name]=cb,noop=()=>{};
  const gfx=new Proxy({
    globalAlpha:1,measureText:t=>({width:t.length*10}),
    createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop}),
    getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})
  },{get:(o,k)=>o[k]??noop});
  const canvas=()=>({clientWidth:1190,clientHeight:706,getContext:()=>gfx,addEventListener:on});
  const elements={battle:canvas(),keys:{appendChild:b=>keys.push(b),replaceChildren:()=>keys.splice(0)},progress:{},safe:{},status:{}};
  const page={getElementById:id=>elements[id],addEventListener:on,createElement:n=>n==='canvas'?canvas():new Button()};
  let next,now=0;
  const realm=vm.createContext({
    performance,document:page,location:{search:open?'':'?side=1'},navigator:{maxTouchPoints:touch?1:0},URLSearchParams,
    localStorage:{getItem:k=>k.endsWith('audio')?'off':null,setItem:noop},matchMedia:()=>({matches:false}),
    window:{devicePixelRatio:1,addEventListener:on},requestAnimationFrame:cb=>next=cb,getComputedStyle:x=>x,
    Audio:class{pause(){}},Image:class{set src(s){this.onload()}},HTMLButtonElement:Button
  });
  const run=code=>vm.runInContext(code,realm);
  for(const [,name] of read('index.html').matchAll(/<script src="([^"]+)">/g))run(read(name));
  await new Promise(resolve=>setImmediate(resolve));
  const frame=()=>next(now+=19);
  frame();
  assert.equal(run('A.page'),open?'roam':'cross');
  const resize=(w,h,top=0,bottom=0,side=0)=>{
    Object.assign(elements.safe,{paddingTop:top,paddingBottom:bottom,paddingLeft:side,paddingRight:side});
    Object.assign(elements.battle,{clientWidth:w,clientHeight:h});
    events.resize();frame()
  };
  const key=code=>{events.keydown({code,preventDefault:noop});frame();events.keyup({code})};
  const btn=id=>keys.find(b=>b.dataset.cmd===id);
  return {run,btn,key,frame,events,resize}
}

test('Touch areas stay in the safe viewport and do not overlap on phone, tablet and desktop',async()=>{
  const {run,resize}=await app(true);
  const screens=[[320,568],[375,667],[375,812,44,34],[393,852,59,34],[430,932,59,34],[414,736],
    [568,320],[667,375],[812,375,0,21,44],[852,393,0,21,59],[932,430,0,21,59],
    [768,1024,24,21],[1024,768,24,21],[820,900],[980,850],[1280,720],[1920,1080]];
  const errors=[];
  run('A.roam=Hollows.create(81)');
  for(const [w,h,t,b,side] of screens){
    resize(w,h,t,b,side);
    const {W,H,safe}=run('({W,H,safe:A.safe})');
    for(const [level,page,mode] of [[0,'cross','play'],[2,'cross','play'],[1,'cross','hearing'],[2,'crossPause','play'],[1,'cross','won'],[3,'cross','won'],[0,'roam','play'],[0,'roamPause','play'],[0,'workshop','play'],[0,'worldMap','play']]){
      const buttons=run("A.page='"+page+"';A.cross=Crossing.create("+level+");A.cross.mode='"+mode+"';render();A.buttons");
      const base=w+'x'+h+' '+page+' '+mode+' ';
      for(const [i,a] of buttons.entries()){
        if(!(a.w>0&&a.h>0&&a.x>=safe.l-.5&&a.y>=safe.t-.5&&a.x+a.w<=W-safe.r+.5&&a.y+a.h<=H-safe.b+.5))
          errors.push(base+a.id+' outside');
        for(const z of buttons.slice(i+1)){
          const dx=Math.min(a.x+a.w,z.x+z.w)-Math.max(a.x,z.x);
          const dy=Math.min(a.y+a.h,z.y+z.h)-Math.max(a.y,z.y);
          if(dx>.5&&dy>.5)errors.push(base+a.id+' overlaps '+z.id+' '+dx.toFixed(1)+'x'+dy.toFixed(1))
        }
      }
    }
  }
  assert.deepEqual(errors,[])
});

test('Dragging between arrows reverses direction, and a moving prompt keeps its target',async()=>{
  const {run,resize,btn,frame,events}=await app(true);
  resize(375,812,44,34);
  const down={pointerId:6,pointerType:'touch',button:0,preventDefault(){}};
  const x=parseFloat(btn('hear').style.left);
  btn('goR').onpointerdown(down);
  for(let i=0;i<30;i++)frame();
  assert.ok(run('A.cross.hero.vx')>0);
  assert.ok(parseFloat(btn('hear').style.left)<x);
  events.pointermove({...down,clientX:27});
  for(let i=0;i<16;i++)frame();
  assert.ok(run('A.cross.hero.vx')<0);
  events.pointerup(down);frame();
  assert.equal(run('A.crossHeld.size'),0)
});

test('Keyboard selection respects a locked choice and the route order',async()=>{
  const {run,key,btn}=await app(false);
  run('A.cross.hp=1');key('KeyF');assert.equal(btn('free'),undefined);
  key('ArrowDown');assert.equal(run('A.cursor'),'blood');
  key('ArrowDown');key('Enter');assert.equal(run('A.cross.verdict'),'');
  assert.equal(run('A.cross.mode'),'play');
  key('Escape');key('ArrowDown');key('ArrowRight');key('ArrowRight');key('Enter');
  assert.equal(run('A.cross.level'),1);
  key('KeyF');key('ArrowDown');key('Enter');
  assert.equal(run('A.cross.verdict'),'free')
});

test('The default world accepts taps, camp, rest, map travel and safe returns from the campaign',async()=>{
  const {run,btn,key,frame,events,resize}=await app(true,true);
  resize(393,852,59,34);
  const click=id=>{
    assert.ok(btn(id),id);btn(id).onpointerdown({button:0,pointerType:'touch',pointerId:6,preventDefault(){}});
    events.pointerup({pointerId:6});frame()
  };
  click('workshop');click('forge4');assert.ok(run('A.roam.camp'));assert.equal(run('A.page'),'roam');
  click('workshop');click('forge4');assert.ok(run('A.roam.waypoint'));
  click('worldMap');click('prevBell');click('travel');assert.equal(run('A.roam.checkpoint'),0);
  key('KeyM');click('nextBell');click('travel');assert.equal(run('A.roam.checkpoint'),-1);
  click('ring');assert.ok(run('A.roam.echo'));
  key('Escape');click('chapters');click('crossPause');click('openRoam');
  assert.equal(run('A.page'),'roam');assert.equal(run('A.roam.camp.x'),1024);
  key('Digit3');assert.equal(run('A.roam.tool'),2);
  key('KeyB');assert.equal(run('A.page'),'workshop');key('KeyB');assert.equal(run('A.page'),'roam')
});
