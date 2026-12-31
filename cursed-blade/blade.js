/* Проклятый клинок. Rules run at 60 Hz. No browser or rendering dependencies. */
const Blade=(()=>{
  'use strict';
  const motion=typeof module!=='undefined'&&module.exports?require('./poses.js'):Poses;
  const paths=typeof module!=='undefined'&&module.exports?require('./trails.js'):Trails;
  const SIZE=paths.size, scale=SIZE/1200,center={x:SIZE/2,y:SIZE/2},throne={x:603*scale,y:239*scale}, STEP=1/60, TAU=2*Math.PI;
  const {atan2,cos,sin,hypot,min,max,abs}=Math;
  const clamp=(n,lo,hi)=>min(hi,max(lo,n));
  const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y);
  const angle=(a,b)=>atan2(b.y-a.y,b.x-a.x);
  const turn=a=>atan2(sin(a),cos(a));
  const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  const roles=[
    // title, special, explanation, life, walk, strike damage, recovery, special recovery, colour
    ['Разбойник','Веер ножей','Пять клинков летят веером. Вблизи попадают сразу несколько.',88,222,21,.36,4.2,'#ffb090'],
    ['Рыцарь','Бастион','Удар щитом и 2,6 секунды неуязвимости.',152,166,30,.49,7,'#88c7ff'],
    ['Охотница','Залп','Три стрелы пронзают врагов насквозь.',94,216,22,.35,3.8,'#a8ef98'],
    ['Чародей','Разлом','Взрыв под ближайшей целью. Остановит целую группу.',93,189,25,.4,4.7,'#d7a2ff'],
    ['Берсерк','Ярость','На 4 секунды ускоряет удары и лечит за каждое попадание.',140,193,35,.54,8.5,'#ff995d'],
    ['Призрак','Сковать','Ледяное кольцо замораживает врагов на 2,8 секунды.',102,220,23,.39,6,'#8defff'],
    ['Паладин','Святой свет','Лечит 36 здоровья и поражает врагов вокруг.',162,170,32,.48,8.5,'#ffdf89'],
    ['Король','Жатва','Кровавая волна бьёт вокруг и высасывает жизнь.',205,194,41,.41,5,'#ff6175'],
    ['Ворон','За спину','Прыжок за спину ближайшей цели и смертельный удар.',89,236,23,.33,4.3,'#9bebe0']
  ].map(([name,skill,info,hp,speed,power,period,cool,color])=>({name,skill,info,hp,speed,power,period,cool,color}));
  const gifts=[
    ['Кровопийца','Каждый удар клинком лечит 3 здоровья.'],
    ['Раскол','Урон меча и умений выше на 30%.'],
    ['Второе дыхание','Рывок и умение восстанавливаются на 35% быстрее.']
  ];
  const zones=[
    {name:'Перекрёсток',tint:'#a4cbee',gates:[[1,1060,582],[2,598,1062]],
      enemies:[[1,610,560],[8,887,704],[0,526,831]],spawn:[401,582]},
    {name:'Сумрачная роща',tint:'#82efd3',gates:[[0,138,588],[3,605,1042]],
      enemies:[[2,791,408,1],[0,468,594],[5,704,791],[8,892,615],[2,511,296]],spawn:[207,586]},
    {name:'Королевский склеп',tint:'#ffc477',gates:[[0,602,134],[3,1063,575]],
      enemies:[[6,603,780,1],[4,425,443],[3,798,536],[5,346,688],[1,847,813]],spawn:[600,229]},
    {name:'Зал венца',tint:'#ff8a79',gates:[[1,596,1052],[2,127,582]],
      enemies:[[7,600,386,2],[1,403,610],[3,851,561]],spawn:[600,933]}
  ];
  // Source landmarks and pre-expansion saves are in the original 1200-unit grid.
  for(const z of zones){
    for(const a of [...z.gates,...z.enemies]){a[1]*=scale;a[2]*=scale}
    z.spawn=z.spawn.map(v=>v*scale)
  }
  // Start close enough to hand the blade to the knight after a few steps.
  zones[0].spawn[0]=zones[0].enemies[0][1]-207;
  const endings=[
    ['Один хозяин','Разбойник сдержал клятву. Он расколол корону и сломал клинок, так и не уступив ему свою волю.'],
    ['Пепел короны','Последний удар разбил венец. Ты оставил меч у пустого трона. За воротами тебя ждёт жизнь в новом теле.'],
    ['Вечный клинок','Король опустился на трон. Лишь вороны видели, как его рука разжалась, а меч продолжал держать её.']
  ];
  const runes=['Сила','Стойкость','Проворство','Голод'];
  function actor(id,k,x,y,rank=0,trait=-1){
    const r=roles[k];
    const hp=rank===2?472:rank===1?238:Math.round(r.hp*(trait===1?.92:.74));
    return {id,k,x,y,rank,trait,hp,maxHp:hp,alive:true,dir:-1,aim:Math.PI,stride:0,
      walk:0,run:0,cool:.6,wind:0,windMax:0,spell:'',swipe:0,swing:1,stun:0,
      hit:0,shield:0,attackCount:0,awake:false,threshold:false};
  }
  function bindHost(h,bonus=0) {
    h.maxHp=roles[h.k].hp+bonus+(h.trait===1?24:0);
    h.hp=h.maxHp;h.shield=1.5;h.stun=h.hit=h.wind=h.swipe=h.cool=0;
    h.blow=null;h.cast=0;h.dir=1;h.aim=0;h.spell='';h.rank=0;h.alive=true;h.walk=0;
    return h
  }
  function walkabout(zone,previous){
    const s=previous?.visit?previous:create(102);
    s.visit=true;s.zone=zone;s.rooms.forEach(r=>r.mobs=[]);
    const d=paths.route(s).door,a=angle(d,center);
    Object.assign(s,{side:false,started:false,dash:0,dashCD:0,comboT:0,gateCD:0,pathHold:0,hitStop:0,
      entry:0,noticeT:0,events:[]});
    Object.assign(s.hero,point(d,a,136),{shield:0,walk:0,aim:a+Math.PI,dir:cos(a)>0?-1:1,swipe:0,blow:null,cool:0});
    return s
  }
  function create(seed=1){
    const rand=rng(seed);
    const rooms=zones.map((z,i)=>({
      mobs:z.enemies.map(([k,x,y,rank],j)=>actor(i*100+j+1,k,x,y,rank,Math.floor(rand()*4))),
      visited:i===0,path:paths.fresh()
    }));
    const h=bindHost(actor(0,0,...zones[0].spawn));
    return {v:1,mapSize:SIZE,seed,rooms,zone:0,side:false,pathHold:0,ward:false,hero:h,state:'play',time:0,started:false,seals:[],
      owners:[0],transfers:0,kills:0,spirits:3,progress:0,gifts:[],events:[],arrows:[],fall:null,
      dash:0,dashCD:0,skillCD:0,rage:0,combo:0,comboT:0,comboLock:false,entry:0,shake:0,hitStop:0,
      gateCD:0,gateHold:0,gateId:-1,dx:1,dy:0,notice:'Подойди к рыцарю. Передай ему меч или нанеси удар.',noticeT:6,
      kingTaken:false,reinforced:false,ending:-1,deadReason:'',crown:0};
  }
  const room=s=>s.rooms[s.zone];
  const enemies=s=>s.side?[]:room(s).mobs.filter(m=>m.alive);
  const nearest=(list,p)=>list.reduce((best,e)=>!best||dist(e,p)<dist(best,p)?e:best,null);
  const limit=m=>m.rank===2?.35:m.rank===1?.5:1;
  const eligible=m=>m.alive&&m.hp<=m.maxHp*limit(m);
  const target=(s,dying=false)=>s.side?null:nearest(room(s).mobs.filter(e=>eligible(e)&&(dying||dist(e,s.hero)<=176)),s.hero);
  const energy=s=>(s.gifts.includes(2)?.65:1)*(paths.has(s,1)?.9:1);
  const sprint=s=>s.hero.trait===2?1.13:1;
  const point=(p,a,d)=>({x:p.x+d*cos(a),y:p.y+d*sin(a)});
  function emit(s,id,at=s.hero,props={}){s.events.push({id,x:at.x,y:at.y,...props})}
  function say(s,msg,t=2.7){s.notice=msg;s.noticeT=t}
  function heal(s,hp){const h=s.hero,n=min(hp,h.maxHp-h.hp);if(n>0){h.hp+=n;emit(s,'heal',h,{n})}}
  // Walkable strips in illustration coordinates. Both edges vary with x,
  // so the streets reach each door without walking through the stalls or tombs.
  const floorPlan=[
    [[0,230,371],[68,210,397],[115,192,438],[179,169,457],[263,66,566],[366,66,566],[449,164,437],[527,205,427],[627,249,375]],
    [[0,263,338],[98,249,367],[165,185,412],[250,89,524],[342,63,566],[410,119,521],[494,193,403],[574,245,352],[627,260,334]],
    [[0,256,368],[64,213,416],[139,144,465],[218,102,520],[275,63,561],[354,63,561],[412,105,520],[489,148,459],[563,221,395],[627,252,366]],
    [[0,236,362],[92,196,426],[202,163,524],[307,110,577],[353,129,563],[444,165,483],[544,209,409],[627,252,363]]
  ];
  function limits(x,z){
    const row=floorPlan[z],v=x*627/SIZE;
    let i=1;while(i<row.length-1&&v>row[i][0])i++;
    const [xa,ta,ba]=row[i-1],[xb,tb,bb]=row[i],u=(v-xa)/(xb-xa);
    return [(ta+u*(tb-ta))*SIZE/627,(ba+u*(bb-ba))*SIZE/627]
  }
  function move(a,dx,dy,z){
    if(z>=4)return paths.move(a,dx,dy,z-4);
    const x=clamp(a.x+dx,94*scale,SIZE-94*scale),[top,bottom]=limits(x,z);
    a.x=x;a.y=clamp(a.y+dy,top,bottom)
  }
  function advance(a,dx,dy,z,run){
    const x=a.x,y=a.y;
    move(a,dx,dy,z);
    const step=hypot(a.x-x,a.y-y),vertical=abs(dy)>abs(dx)*1.48;
    const stride=motion.stride[run?'run':'walk']*motion.height[a.k]/100*(a.rank===1?1.13:a.rank===2?1.15:1);
    a.walk=step>.001?1:0;a.run=run;a.vertical=vertical;
    a.stride=(a.stride+step/stride)%1
  }
  function finish(s,id){
    s.ending=id;s.state='won';s.arrows=[];emit(s,'win')
  }
  function unlock(s,a){
    if(a.rank!==1||s.seals.includes(s.zone))return;
    s.seals.push(s.zone);s.spirits=min(paths.capacity(s),s.spirits+1);
    s.state='gift';s.arrows=[];s.hero.shield=1.7;emit(s,'seal',a)
  }
  function choose(s,id){
    if(s.state!=='gift'||!Number.isInteger(id)||!gifts[id]||s.gifts.includes(id))return false;
    s.gifts.push(id);s.state='play';heal(s,38);
    say(s,s.seals.length===2?'Обе печати твои. Путь к королю открыт.':'Ко второй печати через перекрёсток.',4);
    s.hero.shield=2;emit(s,'save');return true
  }
  function take(s,dying=false){
    if(s.state!=='play')return false;
    const h=s.hero;
    const m=target(s,dying);
    if(!m||!s.spirits){
      if(dying){
        s.deadReason=!s.spirits?'У меча не осталось душ.':'Никто не поднял меч. Сначала ослабь стража.';
        s.state='lost';h.hp=0;emit(s,'lost')
      }else{
        const near=nearest(enemies(s),h);
        say(s,!s.spirits?'Нет душ. Два убийства вернут одну.':near&&!eligible(near)&&dist(h,near)<=176?'Ослабь цель до '+Math.round(limit(near)*100)+'% здоровья.':'Подойди к врагу, чтобы отдать ему меч.',2)
      }
      return false
    }
    s.spirits--;s.transfers++;
    s.fall={id:m.id,t:0,x:m.x,y:m.y,dying};
    s.state='taking';s.arrows=[];s.rage=s.combo=s.dash=s.hitStop=0;
    h.hp=0;h.swipe=0;h.blow=null;m.wind=0;m.stun=0;m.swipe=0;
    emit(s,'drop',h,{k:h.k});return true
  }
  function transfer(s,dt){
    const f=s.fall,h=s.hero,m=room(s).mobs.find(m=>m.id===f.id);
    f.t+=dt;
    const u=clamp((f.t-.23)/.55,0,1),k=u*u*(3-2*u);
    m.aim=angle(f,h);m.dir=f.x>h.x?-1:1;
    advance(m,f.x+(h.x-f.x)*k-m.x,f.y+(h.y-f.y)*k-m.y,s.zone,true);
    if(f.t<1.08)return;
    const crown=m.rank===2;s.state='play';s.fall=null;
    room(s).mobs=room(s).mobs.filter(a=>a!==m);
    s.owners.push(m.k);s.hero=bindHost({...m},paths.has(s,0)?12:0);s.skillCD=s.dashCD=s.gateHold=0;s.comboLock=false;
    emit(s,'claim',s.hero,{k:m.k});unlock(s,m);
    if(crown){
      s.kingTaken=true;
      room(s).mobs.push(actor(398,6,816*scale,420*scale),actor(399,8,338*scale,487*scale));
      say(s,'Король твой. Уничтожь мятежников и займи трон.',4)
    }else if(s.state==='play')say(s,[roles[m.k].name,roles[m.k].skill,runes[m.trait]].filter(Boolean).join('  ·  '),2.65);
    if(s.state==='play')emit(s,'save')
  }
  function strike(s,m,base,stun=.11,life=false){
    if(!m.alive||m.shield>0||s.state!=='play')return;
    const h=s.hero,amount=Math.round(base*(s.gifts.includes(1)?1.3:1)*(h.trait===0?1.13:1));
    m.hp=max(0,m.hp-amount);m.hit=.17;
    if(!m.wind||stun>.35){m.stun=max(m.stun,m.rank?stun*.43:stun);m.wind=0}
    emit(s,'hurt',m,{n:amount,a:angle(h,m),color:roles[m.k].color});
    if(life)heal(s,(s.gifts.includes(0)?3:0)+(s.rage?6:0)+(h.trait===3?2:0));
    // Stop buffered attacks at the first opportunity to claim a guardian.
    if(m.rank&&!m.threshold&&m.hp<=m.maxHp*limit(m)){
      m.threshold=true;m.hp=max(1,m.hp);m.shield=1.05;m.stun=1.06;m.wind=0;
      s.comboLock=true;emit(s,'threshold',m);
      say(s,s.spirits?'Цель ослабла. Передай меч или добей её.':'Цель ослабла. Для захвата нужна душа.',3.1)
    }
    if(m.hp)return;
    m.alive=false;s.kills++;emit(s,'down',m,{k:m.k,dir:m.dir,rank:m.rank,aim:m.aim});heal(s,6);
    if(++s.progress===2){s.progress=0;s.spirits=min(paths.capacity(s),s.spirits+1)}
    if(m.rank===2){finish(s,s.transfers?1:0);return}
    unlock(s,m);
    if(s.state==='play'&&!enemies(s).length&&s.kingTaken&&s.zone===3)say(s,'Подойди к трону в северной части зала.',5)
  }
  function receive(s,dmg,at){
    const h=s.hero;
    if(s.state!=='play'||h.shield>0||s.dash>0)return;
    if(s.ward&&h.hp<=dmg){
      s.ward=false;h.hp=1;h.shield=2.2;
      say(s,'Оберег короны разбит. Ты выжил.',2.6);
      emit(s,'reveal',h,{color:goldLight});emit(s,'save');return
    }
    h.hp=max(0,h.hp-dmg);h.hit=.27;h.shield=.64;s.shake=.21;
    emit(s,'damage',h,{n:dmg,a:angle(at,h)});
    if(!h.hp)take(s,true)
  }
  function shot(s,m,theta,speed,dmg,friendly,pierce=false){
    s.arrows.push({...point(m,theta,26),a:theta,sp:speed,dmg,friendly,pierce,t:1.75,hits:[],color:roles[m.k].color})
  }
  function tickArrows(s,dt){
    for(const a of s.arrows){
      if(s.state!=='play')break;
      a.x+=cos(a.a)*a.sp*dt;a.y+=sin(a.a)*a.sp*dt;a.t-=dt;
      if(a.friendly){
        for(const e of room(s).mobs)if(e.alive&&!a.hits.includes(e.id)&&dist(a,e)<35){
          a.hits.push(e.id);strike(s,e,a.dmg,.18);if(!a.pierce){a.t=0;break}
        }
      }else if(dist(a,s.hero)<27){receive(s,a.dmg,a);a.t=0}
    }
    s.arrows=s.arrows.filter(a=>a.t>0&&a.x>45&&a.y>55&&a.x<SIZE-45&&a.y<SIZE-55);
  }
  function swing(s){
    const h=s.hero,r=roles[h.k],all=enemies(s),m=nearest(all,h);
    if(h.cool>0||s.dash||s.comboLock||s.state!=='play')return;
    const prop=nearest(paths.targets(s),h);
    const focus=m&&dist(m,h)<157?m:prop&&dist(prop,h)<165?prop:m;
    if(focus&&dist(focus,h)<300){h.aim=angle(h,focus);h.dir=focus.x<h.x?-1:1}
    h.swing*=-1;
    s.combo=s.comboT>0?s.combo%3+1:1;s.comboT=.88;
    const finisher=s.combo===3;
    h.cool=r.period*(s.rage?.57:1)*(finisher?1.17:1);
    const name=motion.hits[s.combo-1], [,n,time,contact]=motion.clips[name];
    h.swipe=min(time,h.cool);
    h.blow={name,duration:h.swipe,impact:h.swipe*(1-contact/n),aim:h.aim,landed:false}
  }
  function contact(s){
    const h=s.hero,b=h.blow;
    if(!b||b.landed||h.swipe>b.impact+1e-8)return;
    b.landed=true;
    const r=roles[h.k],finisher=b.name==='crush',reach=finisher?151:128;
    move(h,cos(b.aim)*13,sin(b.aim)*13,floor(s));
    emit(s,'swing',h,{a:b.aim,side:h.swing,wide:finisher});
    breakProps(s,b,reach,finisher);
    for(const e of enemies(s))if(dist(h,e)<reach&&(finisher||abs(turn(angle(h,e)-b.aim))<1.34)){
      strike(s,e,r.power*(finisher?1.48:1),finisher?.29:.1,true);
      s.hitStop=.043;
    }
  }
  function special(s){
    const h=s.hero,r=roles[h.k],all=enemies(s),m=nearest(all,h);
    if(s.state!=='play'||s.skillCD>0||s.dash>0)return false;
    if(!m&&![1,4,6].includes(h.k)){say(s,'Здесь нет противников.',1.4);return false}
    if(m){h.aim=angle(h,m);h.dir=m.x<h.x?-1:1}
    h.cast=motion.clips.skill[2];h.castAim=h.aim;
    s.skillCD=r.cool*energy(s);s.started=true;
    const area=(center,radius,dmg,t)=>{
      emit(s,'burst',center,{radius,color:r.color});
      for(const e of all)if(dist(center,e)<radius)strike(s,e,dmg,t)
    };
    emit(s,'skill',h,{k:h.k});
    switch(h.k){
      case 0: for(let i=-2;i<=2;i++)shot(s,h,h.aim+i*.19,510,20,true);break;
      case 1: h.shield=2.6;area(h,160,40,.8);break;
      case 2: for(let i=-1;i<=1;i++)shot(s,h,h.aim+i*.05,660,29,true,true);break;
      case 3: area(m,184,78,1.05);break;
      case 4: s.rage=4;area(h,108,31,.27);break;
      case 5: area(h,288,52,2.8);break;
      case 6: heal(s,36);area(h,217,55,.52);break;
      case 7: heal(s,all.filter(e=>dist(h,e)<294).length*21);area(h,294,98,.85);break;
      case 8: move(h,m.x-h.x+cos(h.aim)*52,m.y-h.y+sin(h.aim)*52,s.zone);
        h.shield=.74;h.aim=angle(h,m);h.dir=m.x<h.x?-1:1;strike(s,m,88,.78);h.castAim=h.aim;break
    }
    return true
  }
  function evade(s,dx=0,dy=0){
    if(s.state!=='play'||s.dashCD>0)return false;
    const h=s.hero,n=hypot(dx,dy);
    if(n>.1){s.dx=dx/n;s.dy=dy/n}
    else{
      const m=nearest(enemies(s),h),a=m&&dist(h,m)<170?angle(m,h):h.aim;
      s.dx=cos(a);s.dy=sin(a)
    }
    h.blow=null;h.swipe=h.cast=0;
    s.started=true;s.dash=motion.clips.dash[2];s.dashCD=1.45*energy(s);h.shield=max(h.shield,.34);
    emit(s,'dash');return true
  }
  function timers(a,dt){
    for(const k of ['cool','shield','hit','swipe','stun','cast'])a[k]=max(0,(a[k]||0)-dt)
  }
  const ranged=m=>[2,3,5].includes(m.k);
  function range(m){return m.spell==='nova'?195:m.rank===2?164:m.k===4?142:117}
  function release(s,m){
    const h=s.hero,delta=abs(turn(angle(m,h)-m.aim));
    const power=(m.rank===2?29:m.rank===1?20:m.k===4?22:14)+(m.trait===0?2:0);
    m.lastAttack=m.spell==='cut'?(m.swing===1?'slash':'lift'):m.spell==='nova'?'crush':'skill';
    m.swipe=.28;m.shotAim=m.aim;
    if(m.spell==='arrow'){
      for(let j=m.rank||m.k===3?-1:0;j<=(m.rank||m.k===3?1:0);j++)
        shot(s,m,m.aim+j*.24,m.rank===2?334:282,power,false)
    }else if(m.spell==='nova'){
      emit(s,'burst',m,{radius:range(m),color:'#ff6545'});
      if(dist(m,h)<range(m))receive(s,power,m);
      for(let j=0;j<10;j++)shot(s,m,m.aim+j*TAU/10,188,18,false)
    }else{
      m.swing*=-1;emit(s,'cut',m,{a:m.aim,side:m.swing});
      if(dist(h,m)<range(m)&&delta<1.21)receive(s,power,m)
    }
    m.cool=m.rank===2?.79:ranged(m)?1.74:1.04;
    m.spell=''
  }
  // Patrols follow short loops around their original posts, with a pause
  // to look around at each end. The first knight stays put for the tutorial.
  function patrol(s,m,dt){
    if(m.rank||m.id===1)return;
    const source=zones[s.zone].enemies[(m.id%100)-1];
    if(!source)return;
    const p=m.patrol||(m.patrol={next:(m.id%3),rest:(m.id%4)*.37});
    if(p.rest>0){p.rest-=dt;return}
    const offsets=[[95,52],[-41,119],[-117,-34],[30,-112]];
    const [dx,dy]=offsets[(p.next+m.k)%4],x=source[1]+dx;
    const [top,bottom]=limits(x,s.zone),post={x,y:clamp(source[2]+dy,top,bottom)};
    const a=angle(m,post),step=50*dt;
    if(dist(post,m)<4){p.rest=.71+(m.id%5)*.24;p.next=(p.next+1)%4;return}
    m.aim=a;m.dir=cos(a)>0?1:-1;advance(m,step*cos(a),step*sin(a),s.zone,false)
  }
  function think(s,m,dt){
    const h=s.hero,d=dist(h,m),a=angle(m,h),boss=m.rank===2;
    timers(m,dt);m.walk=0;
    if(m.stun>0)return;
    if(m.wind>0){
      m.wind=max(0,m.wind-dt);if(!m.wind)release(s,m);return
    }
    if(!m.awake&&(d<(s.zone===0?270:boss?650:ranged(m)?500:360)||m.hp<m.maxHp||s.kingTaken&&s.zone===3))m.awake=true;
    if(!m.awake){patrol(s,m,dt);return}
    m.dir=m.x<h.x?-1:1;m.aim=a;
    if(boss&&m.hp<.65*m.maxHp&&!s.reinforced){
      s.reinforced=true;room(s).mobs.push(actor(396,5,277*scale,360*scale),actor(397,8,925*scale,363*scale));
      say(s,'Король позвал мёртвых.',2.4)
    }
    const fire=ranged(m)||(boss&&m.attackCount%3===0);
    if(d<(fire?524:boss?148:m.k===4?120:97)&&m.cool===0){
      m.attackCount++;m.spell=fire?'arrow':boss&&m.attackCount%3===0?'nova':'cut';
      m.windMax=m.wind=m.spell==='nova'?.99:fire?.75:boss?.56:.66;
    }else if(d>(ranged(m)?232:73)){
      const speed=(boss?118:m.k===8?122:m.k===4?88:82)*(m.trait===2?1.14:1);
      const n=speed*dt;advance(m,cos(a)*n,sin(a)*n,s.zone,speed>115)
    }
  }
  function separate(s){
    const all=[s.hero,...enemies(s)];
    for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){
      const p=all[i],q=all[j],d=dist(p,q);
      if(d<58){
        const a=angle(p,q),gap=(58-d)*.55;
        move(q,cos(a)*gap,sin(a)*gap,s.zone);
        if(i>0)move(p,-cos(a)*gap,-sin(a)*gap,s.zone)
      }
    }
  }
  function gates(s){
    if(s.visit||s.side)return [];
    return zones[s.zone].gates.map(([id,x,y])=>({id,x,y,locked:id===3&&s.seals.length<2||s.zone===3&&s.kingTaken}))
  }
  function enter(s,id){
    const gate=gates(s).find(t=>t.id===id);
    if(!gate||gate.locked||s.state!=='play'||dist(gate,s.hero)>75)return false;
    const from=s.zone,z=zones[id],back=z.gates.find(g=>g[0]===from);
    s.zone=id;s.arrows=[];s.gateHold=s.dash=0;s.gateCD=1.6;s.gateId=-1;s.entry=.6;
    const h=s.hero;h.x=back[1];h.y=back[2];const a=angle(h,center);
    move(h,cos(a)*140,sin(a)*140,id);h.shield=1.62;h.swipe=h.cast=0;h.blow=null;
    h.aim=a;h.dir=cos(a)>0?1:-1;h.cool=0;
    if(!room(s).visited){room(s).visited=true;heal(s,19)}
    say(s,id===3?'Ослабь короля до 35%, чтобы получить его тело.':
      id&&!s.seals.includes(id)?'Одолей стража печати или забери его тело при 50% здоровья.':'Перейди к следующей печати.',3.1);
    emit(s,'zone');emit(s,'save');return true
  }
  // Keep the side trip in the same room: opponents stop exactly where the carrier left them.
  const floor=s=>s.zone+(s.side?4:0);
  function openTrail(s){
    const h=s.hero,route=paths.route(s),door=route.door;
    s.side=!s.side;
    if(s.side)Object.assign(h,paths.start);
    else{
      const a=angle(door,center);
      Object.assign(h,door);move(h,cos(a)*139,sin(a)*139,s.zone)
    }
    h.blow=null;h.cast=h.swipe=h.walk=h.cool=0;h.shield=max(h.shield,s.side?0:1.35);
    h.aim=s.side?-Math.PI/2:angle(door,center);h.dir=cos(h.aim)<0?-1:1;
    s.comboT=s.dash=s.gateHold=s.pathHold=s.noticeT=0;s.gateCD=1;s.gateId=-1;
    s.entry=.48;s.arrows=[];
    emit(s,'zone');emit(s,'stairs');emit(s,'save')
  }
  function shortcut(s){
    if(!s.side||s.state!=='play'||!paths.state(s).claimed)return false;
    openTrail(s);return true
  }
  function breakProps(s,b,reach,wide){
    const h=s.hero,p=paths.state(s);
    for(const a of paths.targets(s)){
      if(dist(h,a)>reach+16||(!wide&&dist(h,a)>43&&abs(turn(angle(h,a)-b.aim))>=1.34))continue;
      if(s.side)p.lit|=1<<a.i;
      else p.broken|=1<<a.i;
      emit(s,'smash',a,{kind:a.kind,color:paths.route(s).color});s.hitStop=.043;
      if(a.kind==='boards'){
        say(s,'Проход открыт. Задержись на люке.',2.6);
        emit(s,'reveal',a,{color:paths.route(s).color})
      }else if(!s.side)heal(s,8);
      if(s.side&&paths.ready(s))emit(s,'reveal',paths.route(s).chest,{color:goldLight});
      emit(s,'save')
    }
  }
  const goldLight='#ffdf83';
  function findRelic(s){
    const h=s.hero,r=paths.route(s);
    paths.state(s).claimed=true;
    if(s.zone===0){h.maxHp+=12;heal(s,12)}
    if(s.zone===1){s.skillCD*=.9;s.dashCD*=.9}
    if(s.zone===2)s.spirits=min(paths.capacity(s),s.spirits+1);
    if(s.zone===3)s.ward=true;
    emit(s,'treasure',r.chest,{color:r.color});emit(s,'save');
    say(s,r.reward+'  ·  '+r.bonus,4.4)
  }
  function explore(s,dt){
    const h=s.hero,r=paths.route(s),p=paths.state(s),door=s.side?paths.exit:r.door;
    if(paths.opened(s)&&dist(h,door)<68&&s.gateCD<=0&&!s.dash){
      s.pathHold+=dt;
      if(s.pathHold>=.5){openTrail(s);return true}
    }else s.pathHold=0;
    if(!s.side)return false;
    if(p.claimed)return true;
    if(r.kind==='lamp'||r.kind==='rune'){
      for(const a of r.nodes){
        if(paths.lit(s,a.i))continue;
        if(dist(a,h)<(r.kind==='lamp'?83:64)){
          p.lit|=1<<a.i;
          emit(s,'ignite',a,{color:r.color,kind:r.kind});
          if(paths.ready(s))emit(s,'reveal',r.chest,{color:goldLight});
          emit(s,'save')
        }
        if(r.kind==='rune')break
      }
    }
    if(s.zone===1&&p.lit&&!paths.ready(s)&&dist(paths.guide(s),h)<=184){
      const i=Math.floor(p.flight),f=paths.flight;
      p.flight=min(paths.end,p.flight+dt*178/dist(f[i],f[i+1]));
      if(paths.ready(s)){emit(s,'reveal',r.chest,{color:goldLight});emit(s,'save')}
    }
    if(paths.ready(s)&&dist(h,r.chest)<84)findRelic(s);
    return true
  }
  function hint(s){
    if(s.pathHold)return s.side?'Возвращение…':'Спускаешься…';
    if(s.side)return s.noticeT?s.notice:'';
    const d=dist(s.hero,paths.route(s).door);
    if(d<192&&(!paths.opened(s)||d<117))return paths.goal(s);
    return ''
  }
  function travel(s,dt){
    if(explore(s,dt))return;
    const h=s.hero;
    if(s.zone===3&&s.kingTaken&&!enemies(s).length&&dist(h,throne)<88){finish(s,2);return}
    const gate=gates(s).find(t=>dist(t,h)<72);
    if(!gate||s.gateCD>0){s.gateId=-1;s.gateHold=0;return}
    if(gate.locked){
      if(s.gateId!==gate.id)say(s,s.kingTaken?'Разберись с мятежниками.':'Для входа нужны две печати.',2.2);
      s.gateId=gate.id;return
    }
    s.gateId=gate.id;s.gateHold+=dt;
    if(s.gateHold>=.52)enter(s,gate.id)
  }
  function objective(s){
    if(s.side)return paths.goal(s);
    if(s.zone===3)return s.kingTaken?enemies(s).length?'Уничтожь мятежников':'Займи трон на севере':'Забери корону или убей короля';
    if(s.seals.length===2)return 'Войди в зал венца';
    if(s.zone&&!s.seals.includes(s.zone))return 'Одолей стража печати';
    if(s.zone)return 'Вернись на перекрёсток';
    return s.seals.length?'Найди вторую печать':'Найди две печати';
  }
  function tick(s,control={}){
    const dt=STEP;
    if(s.state==='taking'){transfer(s,dt);return}
    if(s.state!=='play')return;
    if(s.hitStop>0){s.hitStop=max(0,s.hitStop-dt);return}
    let {x=0,y=0,attack=false}=control;
    if(!attack)s.comboLock=false;
    const n=hypot(x,y);
    if(n>1){x/=n;y/=n}
    if(n>.06||attack)s.started=true;
    if(!s.started)return;
    s.time+=dt;
    for(const k of ['comboT','dash','dashCD','skillCD','rage','noticeT','gateCD','entry','shake'])s[k]=max(0,s[k]-dt);
    const h=s.hero;
    timers(h,dt);
    h.walk=0;
    if(s.dash)move(h,s.dx*749*dt,s.dy*749*dt,floor(s));
    else if(n>.06){
      if(!h.swipe){h.aim=atan2(y,x);if(abs(x)>.06)h.dir=Math.sign(x)}
      const sp=roles[h.k].speed*sprint(s)*dt*(h.swipe?.78:1);
      advance(h,x*sp,y*sp,floor(s),n>.58)
    }
    // The barricade blocks the hatch even on a dash. Push tangentially
    // around its centre, but keep the boards in sword reach.
    if(!s.side&&!paths.opened(s)){
      const door=paths.route(s).door,d=dist(h,door);
      if(d<58){
        const a=angle(door,h);
        move(h,(58-d)*cos(a),(58-d)*sin(a),s.zone)
      }
    }
    contact(s);
    if(attack)swing(s);
    if(s.state!=='play')return;
    if(s.side){explore(s,dt);return}
    tickArrows(s,dt);
    for(const m of room(s).mobs){
      if(s.state!=='play')return;
      if(m.alive)think(s,m,dt)
    }
    if(s.state!=='play')return;
    separate(s);travel(s,dt)
  }
  function save(s){
    if(s.visit)return null;
    // A transfer cannot be cancelled. Save the outcome even if the tab closes during its animation.
    if(s.state==='taking'){
      const after=JSON.parse(JSON.stringify(s));
      transfer(after,1.1);
      return save(after)
    }
    if(!['play','gift'].includes(s.state))return null;
    return JSON.stringify({...s,events:[],arrows:[],hitStop:0,comboLock:false,shake:0})
  }
  function restore(value){
    try{
      const s=JSON.parse(value);
      if(s?.v!==1||s.visit||!['play','gift'].includes(s.state)||!Number.isInteger(s.zone)||!zones[s.zone]||
        !Array.isArray(s.rooms)||s.rooms.length!==4||!Array.isArray(s.seals)||!Array.isArray(s.owners)||
        !Array.isArray(s.gifts)||!s.rooms.every(r=>Array.isArray(r.mobs)&&r.mobs.every(m=>roles[m.k]&&Number.isFinite(m.hp)))||
        !roles[s.hero.k]||!Number.isFinite(s.hero.hp)||s.hero.hp<=0||!Number.isFinite(s.hero.x)||!Number.isFinite(s.hero.y))return null;
      if(!s.mapSize){
        for(const actor of [s.hero,...s.rooms.flatMap(r=>r.mobs)]){actor.x*=scale;actor.y*=scale}
        s.mapSize=SIZE
      }
      if(s.mapSize!==SIZE||!paths.restore(s))return null;
      s.hero.shield=max(s.hero.shield,1);s.events=[];s.arrows=[];return s
    }catch{return null}
  }
  return {paths,throne,center,hint,shortcut,walkabout,limits,energy,SIZE,STEP,TAU,roles,zones,gifts,endings,runes,create,room,enemies,nearest,gates,limit,eligible,target,
    objective,dist,angle,turn,clamp,point,rng,tick,special,evade,take,choose,save,restore};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Blade;
