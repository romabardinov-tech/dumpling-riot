const {test}=require('node:test');
const assert=require('node:assert/strict');
const B=require('./hollows.js');
const {T,MID:X,HOME:Y}=B;
const ticks=(s,n,input={})=>{for(let i=0;i<n;i++)B.tick(s,typeof input==='function'?input(i):input)};
const visit=(s,{x,y})=>{s.hero.x=(x+.5)*T;s.hero.y=y*T;s.hero.vx=s.hero.vy=0;s.first=true};
const dig=(s,x,y,tool=0)=>{s.editCD=0;assert.equal(B.edit(s,x,y,tool),true,x+' '+y+' tool '+tool)};
test('Seed fixes the geology. Bells, vaults and the first passage are usable across seeds',()=>{
  const base=B.create(49);
  assert.deepEqual(B.create(49).land,base.land);
  assert.ok(base.land.length===2048*288);
  for(const seed of [0,1,39,719,1234567,4294967295]){
    const s=B.create(seed);
    assert.ok(!Buffer.from(s.land).equals(Buffer.from(base.land)));
    assert.equal(s.isles.length,14);assert.equal(s.shafts.length,42);
    assert.equal(s.marks.length,27);
    for(const a of s.marks.concat(s.vaults)){
      assert.ok(B.isFree(s,(a.x+.5)*T,a.y*T));
      assert.ok(B.ground(s,a.x,a.y))
    }
    assert.equal(B.cell(s,X+16,77),B.VEIL);
    assert.equal(B.cell(s,X+5,Y),B.ECHO);
    assert.ok(!B.safeBell(s,1))
  }
});
test('Walk through the first mine, fight, ring, and reach the feather without warping',()=>{
  for(const seed of [0,82,1145,125178,4294967295]){
    const s=B.create(seed);
    ticks(s,320,i=>({x:i<40||i>161&&i<286?1:0,down:i>=33&&i<161,shift:i===172,attack:i>158}));
    assert.ok(s.found[0]);assert.equal(s.dead,0);assert.ok(s.echo);
    assert.ok(s.seen.size>9);assert.ok(s.events.includes('steel'));
    const y=s.hero.y;
    ticks(s,26,i=>({jump:i===0,hold:true}));
    B.tick(s,{jump:true,hold:true});assert.ok(s.hero.y<y-60&&s.hero.vy<-300)
  }
});
test('A phantom bridge holds in the echo, drops in the waking world, rope lets the hero climb out',()=>{
  const s=B.create(0);
  ticks(s,32,i=>({x:1,shift:i===0}));ticks(s,20);
  assert.equal(s.hero.y,Y*T);assert.ok(s.hero.x>(X+5)*T);
  assert.ok(B.toggle(s));ticks(s,22);assert.ok(s.hero.y>Y*T);
  visit(s,{x:X+5,y:79});ticks(s,178,i=>({hold:true,x:i>=147&&i<161?-1:0}));
  assert.equal(s.hero.y,Y*T);assert.ok(s.hero.x<(X+5)*T);
  visit(s,{x:X+16,y:79});assert.ok(B.toggle(s));
  ticks(s,35);assert.ok(!B.toggle(s));assert.equal(s.echo,true)
});
test('Mining, cutting and a complete building kit survive a reload with exact inventory and terrain',()=>{
  const s=B.create(51);
  assert.ok(!B.edit(s,X-3,Y));assert.ok(!B.edit(s,X,Y-1,1));
  assert.ok(!B.edit(s,X+8,Y+1,0));assert.ok(!B.edit(s,X,Y-5,1));
  dig(s,X+3,Y);
  assert.equal(s.inv[2],2);
  dig(s,X+3,Y,1);dig(s,X+3,Y-1,2);dig(s,X+2,Y-1,3);dig(s,X+3,Y-2,4);
  assert.deepEqual(s.inv,[9,3,2,2]);
  visit(s,{x:X-6,y:Y});dig(s,X-8,Y-3);
  assert.equal(s.inv[1],9);assert.equal(s.chopped.size,1);
  s.waypoint={x:X+6,y:Y+55};
  const u=B.read(B.save(s),89);
  assert.equal(u.seed,51);assert.deepEqual(u.waypoint,s.waypoint);
  assert.deepEqual(u.land,s.land);assert.deepEqual(u.chopped,s.chopped);
  assert.deepEqual(u.inv,s.inv);assert.deepEqual(u.changes,s.changes);
  assert.ok(B.save(s).length<1200);assert.equal(B.read('oops',31).seed,31)
});
test('Materials are spent once, upgrades persist, lamps and herbs restore hearts',()=>{
  const s=B.create(42);assert.ok(!B.craft(s,2));
  s.inv=[23,10,12,1];
  for(let i=0;i<4;i++)assert.ok(B.craft(s,i));
  assert.ok(!B.craft(s,2));assert.ok(!B.craft(s,1));
  assert.deepEqual(s.inv,[1,2,0,4]);assert.equal(s.herbs,4);
  assert.ok(!B.drink(s));s.hp=1;assert.ok(B.drink(s));assert.equal(s.hp,4);
  dig(s,X+1,Y-1,3);ticks(s,190);
  assert.equal(s.hp,5);const u=B.read(B.save(s));assert.deepEqual(u.upgrades,s.upgrades)
});
test('Visited bells and buried voices persist. An awakened voice clears hostile shots',()=>{
  const s=B.create(528);visit(s,s.marks[1]);B.tick(s);assert.ok(s.lit.has(1));
  visit(s,s.marks[B.ways]);B.tick(s);assert.ok(!B.tuned(s,0));
  B.tick(s,{shift:true});assert.ok(B.tuned(s,0));
  const u=B.read(B.save(s));assert.ok(B.tuned(u,0));
  u.projectiles=[{ally:true},{ally:false}];B.toggle(u);
  assert.deepEqual(u.projectiles,[{ally:true}]);assert.ok(B.safeBell(u,0));
  assert.ok(B.safeBell(u,B.ways));assert.equal(u.checkpoint,B.ways);
  assert.equal(u.hero.x,(u.marks[B.ways].x+.5)*T);assert.equal(u.hp,5)
});
test('All six altars give their corresponding gifts and the same fast travel destinations on reload',()=>{
  const s=B.create(83);s.echo=true;
  for(let i=0;i<6;i++){
    visit(s,s.marks[B.ways+i]);B.tick(s);
    assert.ok(B.tuned(s,i));assert.ok(s.notes.includes(B.voices[i][2]))
  }
  const u=B.read(B.save(s));assert.deepEqual(u.lit,s.lit);
  assert.ok(B.safeBell(u,0));assert.equal(B.target(u,X+5,Y-1,1),'');
  u.first=true;ticks(u,11,{x:1});assert.equal(u.hero.vx,225)
});
test('The guardian requires four different relics, then three changes of layer. Victory unlocks flight',()=>{
  const s=B.create(1145),v=s.vaults[4];
  visit(s,v);ticks(s,13);assert.ok(!s.enemies.some(m=>m.boss));
  for(let i=0;i<4;i++){
    visit(s,s.vaults[i]);B.tick(s);assert.ok(s.found[i])
  }
  assert.ok(B.bossReady(s));assert.equal(B.hpMax(s),7);
  const a=B.read(B.save(s));visit(a,{x:v.x-6,y:v.y});
  function approach(i,swap){
    const m=a.enemies.find(v=>v.boss);
    const x=m?Math.abs(m.x-a.hero.x)>52?Math.sign(m.x-a.hero.x):0:1;
    return {x,attack:true,shift:swap&&m&&m.echo!==a.echo&&i%20===0}
  }
  ticks(a,158,i=>approach(i,false));
  assert.equal(a.enemies.find(m=>m.boss).life,21);
  for(let i=0;i<560&&!a.found[4];i++)B.tick(a,approach(i,true));
  assert.ok(a.found[4]);assert.equal(a.events.filter(e=>e==='reveal').length,3);
  assert.ok(a.events.includes('wave'));assert.equal(a.dead,0);
  const u=B.read(B.save(a));assert.ok(u.found[4]);ticks(u,18,{hold:true,x:-1});
  assert.ok(u.hero.y<v.y*T-44);assert.ok(!u.enemies.some(m=>m.boss))
});
test('A fallen explorer returns with their pack and their changes intact',()=>{
  const s=B.create(88);dig(s,X+3,Y);s.hp=1;
  s.projectiles.push({x:s.hero.x,y:s.hero.y-18,vx:0,vy:0,t:.2});
  B.tick(s);assert.equal(s.hp,0);ticks(s,92);assert.equal(s.hp,5);assert.equal(s.dead,1);
  assert.equal(s.inv[2],2);assert.equal(B.cell(s,X+3,Y),B.AIR);
  assert.equal(s.hero.x,(s.marks[0].x+.5)*T)
});

test('Pitch a camp, rest until light, receive a cache waypoint, return and restore',()=>{
  const s=B.create(1145);
  assert.ok(B.dark(s));assert.ok(B.craft(s,4));
  assert.deepEqual(s.inv,[5,2,0,3]);assert.equal(s.checkpoint,-1);
  assert.ok(B.target(s,X,Y,0));assert.ok(B.target(s,X+1,Y-2,1));
  s.hp=2;assert.ok(B.craft(s,4));assert.equal(s.hp,5);
  assert.ok(!B.dark(s));assert.ok(s.waypoint);assert.equal(B.destination(s).name,'Тайник');
  assert.deepEqual(s.inv,[5,2,0,3]);
  const u=B.read(B.save(s));assert.equal(u.checkpoint,-1);assert.ok(u.camp);
  assert.deepEqual(B.routes(u),[0,-1]);assert.ok(B.safeBell(u,0));assert.ok(B.safeBell(u,-1));
  assert.equal(u.hero.x,(X+.5)*T);assert.equal(B.hour(s),B.hour(u));
  u.waypoint={x:5,y:23};assert.ok(B.rest(u));assert.deepEqual(u.waypoint,{x:5,y:23})
});
test('Invalid shelter sites never charge materials. A new shelter replaces the old destination',()=>{
  const s=B.create(900);
  visit(s,s.marks[0]);assert.ok(!B.craft(s,4));assert.equal(s.inv[1],5);
  visit(s,{x:X+5,y:Y});assert.ok(!B.craft(s,4));assert.equal(s.inv[1],5);
  visit(s,{x:X,y:Y});assert.ok(B.craft(s,4));s.inv=[20,12,4,0];
  visit(s,{x:X-13,y:Y});assert.ok(B.craft(s,4));
  assert.equal(s.camp.x,X-13);assert.ok(B.target(s,X-13,Y,0));
  assert.equal(B.routes(s).filter(a=>a===-1).length,1)
});
test('Paired night patrols across seeds: darkness attracts a hunter. Lamps and daylight prevent its arrival',()=>{
  for(const seed of [0,471,1145,94153]){
    for(const mode of ['unlit','lamp','day']){
      const s=B.create(seed);visit(s,{x:X-14,y:Y});s.t=mode==='day'?100:216;
      if(mode==='lamp')dig(s,X-12,Y-1,3);
      ticks(s,13);
      assert.equal(s.enemies.some(m=>m.stalker),mode==='unlit');
      assert.equal(s.events.includes('hunter'),mode==='unlit');
      if(mode==='unlit'){
        s.t=300;ticks(s,3);assert.ok(!s.enemies.some(m=>m.stalker));
        assert.equal(s.trophies,0)
      }
    }
  }
});
test('A well-timed slash cancels a lantern attack and a kill leaves recoverable loot',()=>{
  const s=B.create(1145);visit(s,{x:X-14,y:Y});s.t=216;B.tick(s);
  const hunter=s.enemies.find(a=>a.stalker);
  hunter.x=s.hero.x+38;hunter.y=s.hero.y-15;hunter.wind=.41;
  ticks(s,12,{attack:true});assert.ok(s.events.includes('counter'));
  assert.ok(hunter.life<hunter.max);assert.ok(!hunter.wind);
  ticks(s,175,{attack:true});assert.equal(s.trophies,1);
  assert.ok(s.inv[2]>=5&&s.inv[3]>=6);
  assert.equal(B.read(B.save(s)).trophies,1)
});
