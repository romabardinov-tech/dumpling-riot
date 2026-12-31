'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const C=require('./crossing.js');

// Uses only the actions available to a player. Upper ledges require their
// own takeoff decision after a stomp, even if the street below continues.
function pad(s,cut=23,take=false){
 const h=s.hero,ground=s.map.ground;
 const p=ground.find(a=>h.x>=a.x-8&&h.x<a.x+a.w+9);
 const b=s.map.foes.find(m=>m.k===4&&m.life);
 const dx=b?b.x-h.x:9999;
 const dir=dx>34?1:dx<-34?-1:0;
 const edge=s.map.all[h.stand];
 const jump=!!(p&&edge&&p.i<ground.length-1&&(p.x+p.w-h.x<=cut||(!edge.ground&&edge.x+edge.w-h.x<=8&&p.x+p.w-h.x<71)));
 const attack=s.map.foes.some(m=>m.life&&Math.abs(m.x-h.x)<75);
 const swap=!!(take&&C.target(s)&&!h.swap);
 return {x:dir,jump,hold:true,attack,swap};
}
for(const [i,name] of C.names.entries()){
  test(name+' can be cleared with and without transferring the blade',()=>{
    for(const capture of [false,true])for(const margin of [13,20,24,30,35]){
      const s=C.create(i),events=new Set();
      for(let n=0;n<2100&&s.mode!=='won';n++){
        C.tick(s,pad(s,margin,capture));
        for(const e of s.events)events.add(e);
        s.events.length=0;
        assert.ok(s.hp>0&&s.hp<=5);
        assert.equal(s.mode==='fall',false,'fall at '+s.hero.x+' with margin '+margin);
      }
      assert.equal(s.mode,'won');
      assert.ok(C.gatesOpen(s));
      assert.ok(C.count(s)>0);
      assert.equal(s.mark,s.map.markers.length);
      assert.equal(events.has('claim'),capture);
      assert.ok(events.has('jump')&&events.has('ignite')&&events.has('win'));
      if(i===3&&!capture)assert.ok(events.has('burst')&&events.has('damage'));
      const book=C.read(C.save(s));
      assert.ok(book.maps[i].won);
      const replay=C.create(i,book);
      assert.equal(replay.mark,0);
      assert.equal(C.count(replay),0);
      assert.equal(C.gatesOpen(replay),i!==3)
    }
  })
}
function advance(s,n,input={}){for(let i=0;i<n;i++)C.tick(s,input)}
test('Jump height depends on hold duration, with no second jump in the air',()=>{
  const arc=hold=>{
    const s=C.create();
    C.tick(s,{jump:true,hold});advance(s,8,{hold});
    C.tick(s,{jump:true,hold});
    advance(s,15,{hold});
    assert.equal(s.events.filter(e=>e==='jump').length,1);
    return -s.hero.y
  };
  assert.ok(arc(false)<30);assert.ok(arc(true)>67)
});
test('Late jump, early landing input and one aerial dash',()=>{
  const s=C.create();
  s.hero.x=s.map.ground[0].w+5;
  advance(s,4,{x:1});
  assert.equal(s.hero.stand,-1);
  C.tick(s,{jump:true,hold:true});assert.ok(s.hero.vy<-300);
  C.tick(s,{dash:true,hold:true});assert.ok(s.hero.dash>0&&!s.hero.airDash);
  C.tick(s,{dash:true});assert.equal(s.events.filter(e=>e==='dash').length,1);
  const a=C.create();C.tick(a,{jump:true,hold:true});advance(a,47,{hold:true});
  C.tick(a,{jump:true,hold:true});advance(a,6,{hold:true});
  assert.equal(a.events.filter(e=>e==='jump').length,2)
});
test('Falling returns to the last lamp. Inventory, body and defeated enemies survive reload',()=>{
  const s=C.create();
  for(let n=0;n<600&&s.mark===0;n++)C.tick(s,pad(s,24,true));
  assert.equal(s.mark,1);assert.equal(s.k,1);
  const lamp=s.map.markers[0];
  const book=C.read(C.save(s));
  const resumed=C.create(0,book);
  assert.equal(resumed.hero.x,lamp.x);
  assert.equal(resumed.k,s.k);assert.equal(C.count(resumed),C.count(s));
  assert.ok(!resumed.map.foes[0].life);
  for(let n=0;n<190&&resumed.mode==='play';n++)C.tick(resumed,{x:1});
  assert.equal(resumed.mode,'fall');advance(resumed,33);
  assert.equal(resumed.mode,'play');assert.equal(resumed.hero.x,lamp.x);
  assert.equal(resumed.hero.stand,lamp.i);assert.ok(resumed.hero.shield>0);
  const other=C.create(1,book);C.save(other);
  assert.equal(C.create(0,book).hero.x,lamp.x)
});
test('Moving ledges carry the hero and collectibles in both directions',()=>{
  const s=C.create(1),p=s.map.ledges.find(a=>a.bob);
  s.started=true;s.hero.x=p.x+3;s.hero.y=p.y;s.hero.stand=p.i;
  for(let n=0;n<205;n++){
    C.tick(s);
    assert.ok(Math.abs(s.hero.y-p.y)<.01);
    assert.equal(s.hero.stand,p.i);
    assert.ok(s.map.shards.filter(a=>a.p===p.i).every(a=>a.y===p.y-15))
  }
});
test('Boss cannot be taken and guards the exit. Invalid data resets to a safe start',()=>{
  const s=C.create(3),m=s.map.foes.at(-1);
  s.hero.x=m.x;C.tick(s,{swap:true});assert.ok(m.life);assert.equal(s.k,0);
  s.hero.x=s.map.gate;C.tick(s);assert.equal(s.mode,'play');
  for(const payload of ['{','null','[]',C.save(s).replace('"hp":5','"hp":-3')]){
    assert.deepEqual(C.read(payload),C.fresh())
  }
});
test('Three grounded cuts keep one impact each on frame 7, with a longer stop on thrust',()=>{
  const s=C.create(3),boss=s.map.foes.at(-1),hits=[],sounds=[];
  s.hero.x=boss.x-48;
  for(let n=0;n<68;n++){
    C.tick(s,{attack:true,hit:n===0});
    if(s.events.includes('slice'))sounds.push(C.attackFrame(s.hero));
    if(s.events.includes('steel')){
      hits.push([s.hero.cut,C.attackFrame(s.hero),boss.life,s.freeze]);
      const fx=s.fx.find(e=>e.id==='clash');
      assert.equal(fx.dir,1);assert.equal(fx.cut,s.hero.cut);
      assert.ok(Math.abs(fx.x-boss.x)<=8)
    }
    s.events.length=0
  }
  assert.deepEqual(sounds,[3,3,3]);
  assert.deepEqual(hits,[[0,7,7,.043],[1,7,6,.043],[2,7,5,.067]])
});
test('Whiffs have no contact spark or clang. A delayed input starts a new sequence',()=>{
  const s=C.create();
  advance(s,56,{attack:true});
  assert.equal(s.hero.cut,2);
  assert.equal(s.events.filter(e=>e==='swing').length,3);
  assert.ok(!s.events.includes('steel')&&!s.fx.some(e=>e.id==='clash'));
  advance(s,48);C.tick(s,{hit:true});
  assert.equal(s.hero.cut,0)
});
test('Aerial cut, reversal and dash interruption',()=>{
  const s=C.create();
  C.tick(s,{x:-1,hit:true,jump:true,hold:true});assert.equal(s.hero.cut,3);
  assert.equal(s.hero.dir,-1);
  advance(s,3,{hold:true});
  C.tick(s,{dash:true,hold:true});advance(s,13,{hold:true});
  assert.equal(s.hero.attack,0);assert.equal(s.hero.combo,0);
  assert.ok(!s.events.includes('swing')&&!s.events.includes('steel'))
});
test('A single wide cut hitting two enemies plays just one contact sound',()=>{
  const s=C.create();
  s.map.foes=s.map.foes.slice(0,2);
  for(const [i,m] of s.map.foes.entries()){
    m.x=s.hero.x+30+12*i;m.y=0;m.life=2;m.left=m.right=m.x
  }
  C.tick(s,{hit:true});advance(s,7);
  assert.ok(s.map.foes.every(m=>m.life===1));
  assert.equal(s.events.filter(e=>e==='steel').length,1);
  assert.equal(s.fx.filter(e=>e.id==='clash').length,2)
});
