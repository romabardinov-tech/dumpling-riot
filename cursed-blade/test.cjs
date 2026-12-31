// Run from this directory with node --test test.cjs. Use gameplay inputs, no save edits.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const B=require('./blade.js');
const P=require('./poses.js');
function run(s,frames,get=()=>({})){
  for(let i=0;i<frames;i++){B.tick(s,get(i));s.events.length=0}
}
function move(s,pt,attack=false){
  const p=s.hero,d=B.dist(p,pt);
  return {x:(pt.x-p.x)/Math.max(d,2),y:(pt.y-p.y)/Math.max(d,2),attack}
}
test('All carrier frames have finite coordinates and valid exposure indices',()=>{
  let cells=0;
  for(const [k] of B.roles.entries())for(const back of [false,true])for(const name of P.names){
    const [,count,seconds,contact]=P.clips[name];
    assert.ok(seconds>0);assert.ok(contact==null||contact>=0&&contact<count);
    assert.equal(P.exposure(name,1),count-1);
    for(let i=0;i<count;i++){
      const p=P.pose(k,name,i,back,back);
      assert.equal(P.exposure(name,i/count),i);
      assert.ok(Object.values(p).flat().every(v=>typeof v==='boolean'||Number.isFinite(v)));
      cells++
    }
  }
  assert.equal(cells,2016)
});
test('A supporting foot stays planted and a wall stops the stride clock',()=>{
  for(const mode of ['walk','run'])for(let i=1;i<=4;i++){
    const dx=P.pose(0,mode,i).near[0]-P.pose(0,mode,i-1).near[0];
    assert.ok(Math.abs(dx+P.stride[mode]/P.clips[mode][1])<1e-6);
  }
  const s=B.create(77);
  run(s,190,()=>({x:-1}));const {x,stride}=s.hero;
  assert.ok(stride>0);
  run(s,5,()=>({x:-1}));
  assert.equal(s.hero.x,x);assert.equal(s.hero.stride,stride);assert.equal(s.hero.walk,0)
});
test('Restoring mid-swing lands one hit on the marked frame',()=>{
  let s=B.create(77);run(s,28,()=>({x:1}));const initial=B.enemies(s)[0].hp;
  B.tick(s,{attack:true});assert.equal(B.enemies(s)[0].hp,initial);
  s=B.restore(B.save(s));let hits=0;
  for(let i=0;i<24;i++){
    B.tick(s);
    const h=s.hero,b=h.blow;
    if(s.events.some(e=>e.id==='swing')){
      hits++;assert.equal(P.exposure(b.name,1-h.swipe/b.duration),P.clips[b.name][3]);
      assert.equal(B.enemies(s)[0].hp,initial-B.roles[h.k].power)
    }
    if(!hits)assert.equal(B.enemies(s)[0].hp,initial);
    s.events.length=0
  }
  assert.equal(hits,1)
});
test('Dodging out of a wind-up cancels the queued hit',()=>{
  const s=B.create(77);run(s,28,()=>({x:1}));const initial=B.enemies(s)[0].hp;
  B.tick(s,{attack:true});assert.ok(s.hero.blow);assert.ok(B.evade(s,-1,0));
  assert.equal(s.hero.blow,null);run(s,15);assert.equal(B.enemies(s)[0].hp,initial)
});
test('All entrances, opponents and the throne remain on the painted floor',()=>{
  B.zones.forEach((zone,id)=>{
    const spots=[zone.spawn,...zone.gates.map(g=>g.slice(1)),...zone.enemies.map(a=>a.slice(1))];
    if(id===3)spots.push([B.throne.x,B.throne.y],...[[277,360],[925,363],[816,420],[338,487]].map(a=>a.map(v=>v*B.SIZE/1200)));
    for(const [x,y] of spots){
      const [top,bottom]=B.limits(x,id);
      assert.ok(x>=94&&x<=B.SIZE-94&&top<=y&&y<=bottom,zone.name+' '+x+','+y)
    }
    for(let x=94;x<=B.SIZE-94;x++){
      const [top,bottom]=B.limits(x,id);
      assert.ok(top>0&&top<=582*B.SIZE/1200&&bottom>=605*B.SIZE/1200&&bottom<=B.SIZE)
    }
  })
});
test('Free walking, attacking and dashing cannot commit campaign progress',()=>{
  const existing=B.create(77);run(existing,27,()=>({x:1}));const keep=B.save(existing);
  for(const [id,z] of B.zones.entries()){
    const s=B.walkabout(id);assert.equal(s.zone,id);assert.equal(s.hero.k,0);
    assert.deepEqual(B.gates(s),[]);assert.deepEqual(B.enemies(s),[]);
    for(const [x,y] of [[1,-1],[0,1],[-1,1],[0,-1],[1,-1]]){
      assert.ok(B.evade(s,x,y));
      run(s,185,()=>({x,y,attack:true}));
      const [top,bottom]=B.limits(s.hero.x,id);
      assert.ok(s.hero.y>=top&&s.hero.y<=bottom);
      assert.equal(s.zone,id);assert.equal(s.state,'play');
      assert.equal(B.save(s),null);assert.equal(B.restore(JSON.stringify(s)),null)
    }
    assert.equal(B.save(existing),keep)
  }
});
test('Every exit can be reached in walk mode without changing the map',()=>{
  for(let id=0;id<4;id++)for(const [,x,y] of B.zones[id].gates){
    const s=B.walkabout(id);
    run(s,510,()=>move(s,{x,y}));
    assert.ok(B.dist(s.hero,{x,y})<4);assert.equal(s.zone,id)
  }
});
test('An offered sword goes to its chosen carrier, once',()=>{
  const s=B.create(77);assert.equal(B.take(s),false);assert.equal(s.spirits,3);
  run(s,28,()=>({x:1}));assert.equal(B.take(s),true);assert.equal(B.take(s),false);
  run(s,69);assert.deepEqual(s.owners,[0,1]);assert.equal(s.spirits,2);
  assert.equal(B.enemies(s).length,2);assert.equal(B.special(s),true);
  assert.equal(B.special(s),false);assert.ok(s.hero.shield>2);
  assert.equal(B.evade(s,0,1),true);assert.equal(B.evade(s,0,1),false)
});
test('Lethal blows initiate automatic pickup until no one is left',()=>{
  const s=B.create(47);run(s,60,()=>({x:1}));
  for(let i=0;i<3000&&!s.transfers;i++)B.tick(s);
  assert.equal(s.state,'taking');run(s,66);
  assert.equal(s.state,'play');assert.equal(s.transfers,1);assert.equal(s.hero.hp,s.hero.maxHp);
});
test('Saving and restoring does not duplicate mobs or consume souls',()=>{
  const s=B.create(12);run(s,44,()=>({x:1}));
  const v=B.restore(B.save(s));assert.equal(v.hero.x,s.hero.x);assert.deepEqual(v.rooms,s.rooms);
  for(const json of [null,'','{',JSON.stringify({v:1,state:'play'})])assert.equal(B.restore(json),null);
  assert.equal(B.take(s),true);run(s,26);
  const next=B.restore(B.save(s));
  assert.equal(s.state,'taking');assert.equal(next.state,'play');
  run(s,39);
  assert.deepEqual(next.owners,s.owners);assert.equal(next.spirits,s.spirits);
  assert.deepEqual(next.rooms,s.rooms);assert.equal(next.hero.k,s.hero.k)
});
test('One input route can claim all nine roles across multiple runs',()=>{
  const seen=new Set();
  for(let k=0;k<B.roles.length;k++){
    const s=B.create(42);
    // Choose the zone containing a given enemy. Move and trigger the transfer through game inputs.
    if(k){
      for(let f=0;f<12000&&s.state==='play';f++){
        const foes=B.enemies(s),goal=foes.find(m=>m.k===k);
        if(goal&&B.target(s)===goal&&B.take(s))break;
        const room=k===7?3:[2,5].includes(k)?1:2;
        const desired=room===3&&s.seals.length<2?(s.zone!==0&&s.seals.includes(s.zone)?0:s.seals.length?2:1):room;
        const near=B.nearest(foes,s.hero);
        const gate=B.gates(s).find(t=>t.id===desired);
        const target=goal||near||gate;
        if(!target)break;
        const d=B.dist(target,s.hero);
        const attack=target!==gate&&d<121&&(!goal||!B.eligible(goal))&&!s.comboLock;
        if(!goal&&near&&d<115)B.special(s);
        B.tick(s,d>74||target===gate?move(s,target,attack):{attack});
        if(s.state==='gift')B.choose(s,s.gifts.length?1:0)
      }
      if(s.state==='taking')run(s,65);
      if(s.state==='gift')B.choose(s,0)
    }
    assert.equal(s.hero.k,k,B.roles[k].name);
    assert.ok(B.special(s));assert.equal(s.skillCD,B.roles[k].cool*B.energy(s));
    assert.equal(B.special(s),false);seen.add(s.hero.k)
  }
  assert.equal(seen.size,9)
});
test('Three automatic transfers exhaust all souls and a new run resets them',()=>{
  const s=B.create(48);
  for(let i=0;i<12000&&s.state!=='lost';i++){
    const pt=B.nearest(B.enemies(s),s.hero)||B.gates(s)[0];
    B.tick(s,B.dist(pt,s.hero)>58?move(s,pt):{})
  }
  assert.equal(s.spirits,0);assert.equal(s.transfers,3);
  assert.equal(s.state,'lost');assert.equal(B.save(s),null);
  assert.equal(B.create(48).spirits,3)
});
test('The throne cannot be entered with zero seals',()=>{
  const s=B.create(6);
  for(let f=0;f<450&&s.zone===0;f++)B.tick(s,move(s,B.gates(s)[0]));
  assert.equal(s.zone,1);const door=B.gates(s).find(t=>t.id===3);
  assert.ok(door.locked);
  for(let i=0;i<370;i++)B.tick(s,move(s,door));
  assert.equal(s.zone,1);assert.equal(s.state,'play')
});
function journey(seed,order,plan,explore=false){
  let s=B.create(seed);
  const route=[order[0],0,order[1],3];
  let step=0,previous=0,used=false;
  for(let f=0;f<60*200;f++){
    if(s.zone!==previous){previous=s.zone;step++}
    if(s.state==='won'||s.state==='lost')return s;
    if(s.state==='gift'){assert.ok(B.choose(s,s.gifts.length?1:0));continue}
    if(s.state==='taking'){B.tick(s);continue}
    if(explore&&!T.state(s).claimed&&(s.zone===3||!B.enemies(s).length)){
      enterSide(s);solve(s);
      s=B.restore(B.save(s));assert.ok(s.side&&T.state(s).claimed);
      assert.ok(B.shortcut(s));
      continue
    }
    const h=s.hero,foes=B.enemies(s),goal=B.nearest(foes,h);
    let controls={};
    if(goal){
      const d=B.dist(h,goal);
      if(!used&&plan>0&&goal.k===1&&s.zone===0&&d<160){
        assert.ok(B.take(s));used=true;continue
      }
      if(plan===2&&goal.rank===2&&B.eligible(goal)&&d<=176&&s.spirits){
        assert.ok(B.take(s));continue
      }
      if(d<115&&!goal.shield&&(!goal.rank||goal.hp>goal.maxHp*B.limit(goal)+8||plan!==2))B.special(s);
      controls=d>82?move(s,goal):{};
      controls.attack=d<121&&!s.comboLock;
    }else if(s.kingTaken)controls=move(s,B.throne);
    else{
      const gate=B.gates(s).find(t=>t.id===route[step]);
      assert.ok(gate&&!gate.locked,'Missing route '+s.zone+' => '+route[step]);
      controls=move(s,gate)
    }
    B.tick(s,controls);s.events.length=0
  }
  return s
}
for(const [id,title] of B.endings.map(([t],i)=>[i,t])){
  test('Full campaign with ending '+title,()=>{
    const s=journey(9,id===1?[2,1]:[1,2],id);
    assert.deepEqual(s.seals.slice().sort(),[1,2]);
    assert.equal(s.ending,id,JSON.stringify([s.state,s.zone,s.owners,s.kills,s.hero.hp]));
    assert.equal(s.state,'won');
    if(id===2)assert.equal(s.hero.k,7)
  })
}
if(process.argv.includes('--balance'))for(let i=0;i<3;i++){
  const stats={};for(let k=1;k<=32;k++){
    const s=journey(k,k%2?[1,2]:[2,1],i);const key=s.state+'/'+s.ending;
    stats[key]=(stats[key]||0)+1;
  }
  console.log(i,stats)
}
const T=B.paths;
function enterSide(s){
  const door=T.route(s).door;
  for(let f=0;f<650&&!s.side;f++){
    const d=B.dist(door,s.hero);
    B.tick(s,d>125?move(s,door):!T.opened(s)?{attack:true}:d>32?move(s,door):{});
    s.events.length=0
  }
  assert.ok(s.side,'Entrance '+s.zone);assert.equal(B.gates(s).length,0);
  assert.equal(B.target(s),null);assert.equal(B.enemies(s).length,0)
}
function trailControl(s){
  const a=T.aim(s),d=B.dist(s.hero,a);
  if(['gold','cage'].includes(a.kind)&&d<130)return {attack:true};
  if(a.title==='Светляк'&&d<42)return {};
  return move(s,a)
}
function solve(s){
  for(let i=0;i<2000&&!T.state(s).claimed;i++){
    B.tick(s,trailControl(s));s.events.length=0;
    const b=T.bounds(s.hero.y,s.zone);
    assert.ok(s.hero.x>=b.l-.001&&s.hero.x<=b.r+.001)
  }
  assert.ok(T.state(s).claimed,T.route(s).name+' '+JSON.stringify([s.hero.x,s.hero.y,T.aim(s)]))
}
test('A sword hits the barricade on contact only, dodging cancels the hit',()=>{
  const s=B.walkabout(0);
  B.tick(s,{attack:true});assert.equal(T.opened(s),false);
  assert.ok(B.evade(s,0,-1));run(s,48);assert.equal(T.opened(s),false);
  assert.ok(B.dist(T.route(s).door,s.hero)>=57.9);
  B.tick(s,{attack:true});run(s,15);assert.ok(T.opened(s));
  assert.equal(B.shortcut(s),false)
});
test('Walk all four paths in one tour and return without re-earning relics',()=>{
  let s;
  for(const z of [0,1,2,3]){
    s=B.walkabout(z,s);enterSide(s);
    assert.equal(B.shortcut(s),false);
    solve(s);assert.equal(T.count(s),z+1);
    const {maxHp}=s.hero;
    if(z===2){
      run(s,590,()=>move(s,T.exit));
      assert.ok(!s.side)
    }else assert.ok(B.shortcut(s));
    assert.equal(B.save(s),null);
    enterSide(s);run(s,85);assert.equal(T.count(s),z+1);
    assert.equal(s.hero.maxHp,maxHp);assert.equal(B.shortcut(s),true)
  }
  assert.equal(s.hero.maxHp,100);assert.equal(s.spirits,4);assert.equal(T.capacity(s),4);
  assert.equal(B.energy(s),.9);assert.ok(s.ward)
});
test('A lost firefly waits for its escort on the trail',()=>{
  const s=B.walkabout(1);enterSide(s);run(s,275,()=>({attack:true}));
  const p=T.state(s);
  assert.ok(p.lit);assert.ok(!T.ready(s));const at=p.flight;
  run(s,240);assert.equal(T.state(s).flight,at);solve(s)
});
test('Saving in the alley preserves the old fight and only awards the relic once',()=>{
  let s=B.create(77);
  enterSide(s);
  const old=JSON.stringify(B.room(s).mobs);
  run(s,96,()=>trailControl(s));assert.ok(T.state(s).lit);
  s=B.restore(B.save(s));assert.equal(s.side,true);
  solve(s);assert.equal(s.hero.maxHp,100);
  assert.equal(JSON.stringify(B.room(s).mobs),old);
  s=B.restore(B.save(s));assert.ok(B.shortcut(s));
  assert.equal(s.hero.maxHp,100);assert.ok(!s.side);
  assert.equal(B.enemies(s).length,3);assert.ok(T.opened(s));
  const knight=B.enemies(s)[0];
  for(let i=0;i<500&&B.target(s)!==knight;i++)B.tick(s,move(s,knight));
  assert.equal(B.target(s),knight);assert.ok(B.take(s));run(s,70);
  assert.equal(s.hero.maxHp,12+B.roles[1].hp+(s.hero.trait===1?24:0))
});
test('All four side routes and both seals survive save and resume in the same campaign',()=>{
  const s=journey(1,[1,2],1,true);
  assert.equal(s.state,'won');assert.equal(s.ending,1);assert.equal(T.count(s),4);
  assert.deepEqual(s.seals,[1,2]);assert.equal(T.capacity(s),4)
});
test('A guard patrols before spotting the hero',()=>{
  const s=B.create(77),guard=B.enemies(s)[1],start={x:guard.x,y:guard.y};
  run(s,140,()=>({x:-1}));assert.equal(guard.awake,false);
  assert.ok(B.dist(start,guard)>30)
});
