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

function verdict(v,level=0,book){
  const s=C.create(level,book);
  assert.ok(C.hear(s));assert.ok(C.choose(s,v));
  return s
}
test('Testimony suspends combat. Leaving is reversible, a verdict lasts for the run',()=>{
  const s=C.create();
  assert.ok(!C.choose(s,'free'));
  assert.ok(C.hear(s));assert.equal(s.mode,'hearing');
  const frozen=JSON.stringify(s);
  advance(s,100,{attack:true,x:1,swap:true});
  assert.equal(JSON.stringify(s),frozen);
  assert.equal(C.choose(s,'bad'),false);
  assert.ok(C.choose(s,'leave'));assert.equal(s.hp,5);
  s.hp=1;C.hear(s);assert.ok(!C.choose(s,'free'));assert.equal(s.hp,1);
  assert.ok(C.choose(s,'blood'));assert.ok(!C.hear(s));assert.ok(!C.choose(s,'free'));
  assert.ok(s.events.includes('save'));
  const r=C.create(0,C.read(C.save(s)));
  assert.equal(r.verdict,'blood');assert.equal(r.hp,1);assert.ok(!C.nearWitness(r));
  const other=C.create(1,r.book);
  assert.ok(C.nearWitness(other));other.hero.x=500;assert.ok(!C.hear(other))
});
test('Saves before the fire have neutral choices and keep the lantern and bearer',()=>{
  const s=C.create();s.mark=1;s.k=3;s.map.foes[0].life=0;
  const data=JSON.parse(C.save(s)),m=data.maps[0];
  delete m.ward;delete m.verdict;
  const r=C.create(0,C.read(JSON.stringify(data)));
  assert.deepEqual([r.ward,r.verdict,r.mark,r.k,r.map.foes[0].life],[0,'',1,3,0]);
  m.verdict='blood';m.ward=900;
  const t=C.create(0,C.read(JSON.stringify(data)));
  assert.equal(t.hp,4);assert.equal(t.ward,0)
});
test('Protection survives a save and is consumed only by distinct hits',()=>{
  let s=verdict('free');
  const incoming=()=>{
    s.hero.shield=0;
    for(let i=0;i<2;i++)s.map.pulses.push({x:s.hero.x,y:0,dir:1,life:.01});
    C.tick(s)
  };
  assert.deepEqual([s.hp,s.ward],[4,2]);
  incoming();assert.deepEqual([s.hp,s.ward],[4,1]);
  s=C.create(0,C.read(C.save(s)));s.started=true;
  incoming();assert.deepEqual([s.hp,s.ward],[4,0]);
  incoming();assert.equal(s.hp,3)
});
test('The third attack projects a piercing wave, only once per enemy and never twice on contact',()=>{
  const s=verdict('blood');
  const [a,b]=s.map.foes;
  for(const [m,d] of [[a,37],[b,118]]){
    m.x=m.left=m.right=s.hero.x+d;m.y=0;m.life=m.max=9;m.cool=10
  }
  advance(s,60,{attack:true});advance(s,32);
  assert.equal(s.events.filter(v=>v==='swing').length,3);
  assert.equal(s.events.filter(v=>v==='wave').length,1);
  assert.equal(a.life,6);assert.equal(b.life,7);
  const r=verdict('free');advance(r,87,{attack:true});assert.equal(r.map.waves.length,0);
  assert.ok(!r.events.includes('wave'))
});
test('Blood costs one max heart even on a transfer, a beacon and a respawn',()=>{
  const s=verdict('blood'),h=s.hero,m=s.map.foes[0];
  h.x=m.x-25;h.stand=m.i;
  assert.ok(!C.target(s));C.tick(s,{swap:true});assert.equal(s.k,0);
  m.life--;C.tick(s,{swap:true});assert.equal(s.k,1);assert.equal(s.hp,4);
  const p=s.map.markers[0];h.x=p.x;h.y=p.y;h.stand=p.i;
  s.hp=2;C.tick(s);assert.equal(s.hp,4);
  h.y=80;C.tick(s);advance(s,34);
  assert.equal(s.mode,'play');assert.equal(s.hp,4);assert.equal(s.verdict,'blood')
});
test('Warden tell stays actionable while running. A late counter kills and crosses to solid ground',()=>{
  function approach(delay){
    const s=C.create(),m=s.map.foes[0];let seen=0;
    for(let j=0;j<175;j++){
      const input=pad(s);input.attack=false;
      if(C.exposed(s,m)){if(seen===delay)input.dash=true;seen++}
      C.tick(s,input)
    }
    return {s,m,seen}
  }
  assert.ok(approach(999).seen>=18);
  const {s,m}=approach(16);
  assert.equal(m.life,0);assert.equal(s.hp,5);assert.equal(s.mode,'play');
  assert.equal(s.events.filter(e=>e==='counter').length,1);
  assert.ok(s.hero.x>m.x&&s.hero.stand===m.i);
  const r=C.create();C.tick(r,{dash:true});assert.ok(!r.events.includes('counter'))
});
test('A hungry shade can be lost, hit, or dodged. A direct hit returns one heart',()=>{
  const a=verdict('blood');a.hp=2;
  for(let n=0;n<280&&!a.shade?.wind;n++)C.tick(a);
  assert.ok(a.shade.wind);C.tick(a,{hit:true});advance(a,10);
  assert.equal(a.shade,null);assert.equal(a.hp,3);assert.ok(a.events.includes('unchain'));
  const b=verdict('blood');advance(b,270);
  assert.equal(b.hp,3);assert.ok(b.events.includes('damage'));
  const c=verdict('blood');
  for(let n=0;n<280&&!c.shade?.wind;n++)C.tick(c);
  advance(c,24);C.tick(c,{dash:true});advance(c,12);assert.equal(c.hp,4);assert.ok(!c.shade);
  const d=verdict('free');advance(d,320);assert.ok(!d.shade)
});
test('Half health marks three delayed thorns. Taking the crown clears all hazards',()=>{
  const s=C.create(3),m=s.map.foes.at(-1),h=s.hero;
  h.x=m.x-33;h.stand=m.i;m.cool=10;m.life=5;
  advance(s,9,{attack:true});assert.equal(s.map.thorns.length,3);assert.equal(m.life,4);
  advance(s,34);assert.equal(s.hp,5);
  advance(s,18);assert.equal(s.hp,4);
  h.hit=0;h.y=0;h.x=m.x-33;h.stand=m.i;h.vy=h.vx=0;m.life=1;m.cool=10;
  advance(s,12,{attack:true});
  assert.equal(s.map.thorns.length,0);assert.equal(s.map.pulses.length,0);
  assert.ok(C.gatesOpen(s))
});
test('All 81 combinations across four districts resolve to five distinct endings',()=>{
  const ends=new Set();
  for(let n=0;n<81;n++){
    let book=C.fresh(),s;
    for(let i=0;i<4;i++){
      s=verdict(['leave','free','blood'][Math.floor(n/3**i)%3],i,book);
      s.mode='won';book=C.read(C.save(s))
    }
    const e=C.ending(s);ends.add(e[0]);
    if(n===40)assert.equal(e[0],'Суд на рассвете');
    if(n===80)assert.equal(e[0],'Новый король');
    if(n===0)assert.equal(e[0],'Тихий город')
  }
  assert.equal(ends.size,5)
});
test('All four districts remain traversable on either verdict, including possession',()=>{
  for(const v of ['blood','free'])for(let i=0;i<4;i++)for(const take of [false,true])for(const margin of [13,20,24,30,35]){
    const s=verdict(v,i);
    for(let n=0;n<2150&&s.mode!=='won';n++){
      C.tick(s,pad(s,margin,take));
      assert.ok(s.hp<=C.limit(s)&&s.hp>=1);
      assert.notEqual(s.mode,'fall',[v,i,take,margin,s.hero.x].join('/'));
      s.events.length=0
    }
    assert.equal(s.mode,'won');assert.equal(s.verdict,v);
    C.save(s);assert.equal(C.create(i,s.book).verdict,'')
  }
});
