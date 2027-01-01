/* Путь клинка. Coordinates in native pixels with y=0 at street level.
   This rules module has no DOM, clock, renderer or localStorage dependencies. */
const Crossing=(()=>{
  'use strict';
  const dt=1/60,{abs,sign,min,max,cos,sin,hypot,round}=Math;
  const clamp=(n,l,h)=>max(l,min(n,h));
  // All attack poses and their contact frames use the same fixed-step clock.
  const attackLength=.304,contactFrame=7,counterWindow=.27;
  const attackFrame=h=>h.attack>0?round((attackLength-h.attack)/dt):-1;
  const names=['Крыши Бессонницы','Ивовая чаща','Своды памяти','Багровый венец'];
  const forms=['Разбойник','Страж','Ловчая','Призрак'];
  // One witness on the first street of each district. The book records
  // their fate independently of the current bearer of the sword.
  const witnesses=[
    {name:'Мирек',trade:'Могильщик',x:142,
      words:'«Забиваю последний гвоздь, а с той стороны жена стучит. Три раза. Так мы дома стучали».',
      grace:'«Я всё ещё ношу в кармане тот молоток».',curse:'В стали слышны три удара.'},
    {name:'Вера',trade:'Лекарка',x:145,
      words:'«У стражника в списке было моё имя. Он дал мне перо. Я зачеркнула себя и вписала соседа».',
      grace:'«Я сохранила оба списка».',curse:'Чернила проступают на лезвии.'},
    {name:'Северин',trade:'Слепой судья',x:142,
      words:'«Я видел приказ короля. Целый квартал сжечь. Слово «чума» вписал я сам. Глаза мне выкололи потом».',
      grace:'«Назови моё имя на суде».',curse:'Клинок шепчет имена осуждённых.'},
    {name:'Руна',trade:'Королевский палач',x:147,
      words:'«Я сама поднесла факел. А утром сняла с дверей засовы и отнесла кузнецу. Дай посмотрю на твой меч».',
      grace:'«На этот раз я открою ворота».',curse:'Клинок пахнет горелым деревом.'}
  ];
  const limit=s=>s.verdict==='blood'?4:5;
  const nearWitness=s=>!s.verdict&&s.mode==='play'&&s.hero.stand===0&&abs(s.hero.x-witnesses[s.level].x)<79;
  function verdicts(s){
    return names.map((_,i)=>i===s.level?s.verdict:s.book.maps[i]?.verdict||'')
  }
  function ending(s){
    const choices=verdicts(s),blood=choices.filter(v=>v==='blood').length,free=choices.filter(v=>v==='free').length;
    if(free===4)return ['Суд на рассвете','Все четверо дали показания. Из клинка отлили колокол. В годовщину пожара он бьёт трижды.'];
    if(blood>=3)return ['Новый король','Пустой венец пришёлся тебе впору. Внизу уже заколачивают двери следующего квартала.'];
    if(blood)return ['Голод стали','Король мёртв. Клинок зовёт тебя голосами тех, кого ты ему отдал. Он просит ещё одно имя.'];
    if(free)return ['Имена на камне','Выжившие выбили имена погибших на стенах дворца. Остальным так никто и не открыл клеток.'];
    return ['Тихий город','Дворец опустел. Четверо свидетелей так и остались в цепях. В хрониках эту ночь назовут чумой.']
  }
  function hear(s){
    if(!nearWitness(s)||s.hero.hit||s.hero.dash)return false;
    s.started=true;s.mode='hearing';s.textT=0;
    s.hero.buffer=s.hero.queued=s.hero.dashQueued=0;
    s.hero.wantSwap=false;
    return true
  }
  function choose(s,v){
    if(s.mode!=='hearing'||s.verdict||!['free','blood','leave'].includes(v))return false;
    if(v==='free'&&s.hp<=1)return false;
    s.mode='play';
    if(v==='leave')return true;
    const witness=witnesses[s.level],free=v==='free';
    s.verdict=v;
    if(free){s.hp--;s.ward=2}
    else s.hp=min(s.hp,limit(s));
    s.fx.push({id:'verdict',x:witness.x,y:0,age:0,life:1.26,free});
    if(!free)spill(s,witness.x,-24,1,0,true);
    message(s,free?witness.grace:witness.curse);
    s.textT=3.1;s.events.push(free?'unchain':'consume','save');
    return true
  }
  // Persistent decals belong to this visit, never to the saved game.
  function spill(s,x,y,dir,ground,heavy){
    s.fx.push({id:'spray',x,y,dir,ground,heavy,age:0,life:.69});
    const p=s.map.ground.find(a=>a.y===ground&&x>=a.x&&x<=a.x+a.w);
    if(!p)return;
    if(s.marks.length===22)s.marks.shift();
    s.marks.push({x,y:ground,dir,heavy,at:s.clock,left:p.x,right:p.x+p.w})
  }
  function reach(m){return m.k===4?64:m.headsman?52:37}
  function exposed(s,m){
    const h=s.hero,d=h.x-m.x;
    return !!(m.life&&m.wind>0&&m.wind<=counterWindow&&abs(d)<reach(m)+6&&d*m.dir>=-9&&
      abs(h.y-m.y)<(m.k===4?48:26)&&!h.hit&&!h.dash&&!h.dashCD&&h.stand===m.i&&s.mode==='play')
  }
  function counter(s,m){
    const h=s.hero,d=-m.dir;
    const to=clamp(m.x+d*21,m.left-19,m.right+18);
    // Commit the counter only across a solid footing. The slide then
    // uses the same fixed-step collision and dash invulnerability as usual.
    h.dir=d;h.riposte=true;h.jump=false;h.buffer=0;h.dashSpeed=abs(to-h.x)/(9*dt);
    h.shield=max(h.shield,.37);
    s.fx.push({id:'return',x:h.x,y:h.y,x2:to,y2:m.y,dir:d,life:.48,age:0});
    h.cut=2;m.wind=0;m.cool=1.28;
    strike(s,m,false,3);
    s.freeze=.106;s.events.push('counter');
    message(s,'Встречный удар');s.textT=1.03
  }
  // Brief anticipation on the heavy weapons only. Input still runs at
  // 60 Hz. A dash gets the very next tick, even during the slowdown.
  function focus(s,input){
    const threat=s.map.foes.find(m=>(m.headsman||m.k===4)&&exposed(s,m));
    if(!threat||s.hero.dashQueued||s.hero.buffer||s.hero.wantSwap){
      s.focus=0;return false
    }
    if(!threat.focused){threat.focused=true;s.focus=16}
    if(!s.focus)return false;
    s.focus--;
    if(input.attack)s.hero.queued=.15;
    return s.focus%4!==0
  }
  function curseWave(s){
    const h=s.hero;
    s.map.waves.push({x:h.x+h.dir*21,y:h.y-20,dir:h.dir,life:.56,hit:new Set()});
    s.events.push('wave')
  }
  // A blood verdict has a pursuer rather than a passive damage tax.
  // Position is locked at the start of its tell. The chain can be outrun,
  // jumped or cut. A direct sword hit siphons one heart back.
  function banish(s,melee){
    const a=s.shade;
    s.fx.push({id:'exile',x:a.x,y:a.y,age:0,life:.47,dir:a.dir});
    s.shade=null;s.hunt=6.4;s.freeze=max(s.freeze,.073);
    s.events.push('unchain');
    if(melee&&s.hp<limit(s)){s.hp++;emit(s,'heal',s.hero,'#81ffef');s.events.push('save')}
    message(s,'Тень отступила');s.textT=1.13
  }
  function hunt(s,cut){
    if(s.verdict!=='blood'||s.mode!=='play')return;
    const h=s.hero;
    // Leave the throne room to the crown. The final beacon ends the chase.
    if(s.level===3&&s.mark===s.map.markers.length){s.shade=null;return}
    if(!s.shade){
      s.hunt=max(0,s.hunt-dt);
      if(s.hunt)return;
      s.shade={x:max(-12,h.x-123),y:h.y-18,dir:1,wind:0,age:0};
      if(!s.hunted){message(s,'Тень за спиной. Ударь её мечом.');s.textT=2.24;s.hunted=true}
      s.events.push('omen')
    }
    const a=s.shade,dx=h.x-a.x,dy=h.y-20-a.y;
    a.age+=dt;
    if(cut&&-dx*h.dir>=-13&&-dx*h.dir<54&&abs(dy)<32){banish(s,true);return}
    if(s.map.waves.some(w=>abs(w.x-a.x)<14&&abs(w.y-a.y)<26)){banish(s,false);return}
    if(a.wind>0){
      a.wind=max(0,a.wind-dt);
      if(!a.wind){
        s.fx.push({id:'lash',x:a.x,y:a.y,x2:a.x+a.dir*96,age:0,life:.31,dir:a.dir});
        s.events.push('cut');
        if(dx*a.dir>=-9&&dx*a.dir<96&&abs(dy)<22)damage(s,a.x);
        s.shade=null;s.hunt=4.8
      }
      return
    }
    const speed=min(265,169+abs(dx)*.24);
    a.x+=clamp(dx,-dt*speed,dt*speed);a.y+=clamp(dy,-dt*112,dt*112);
    if(abs(dx)>1)a.dir=sign(dx);
    if(abs(dx)<48&&abs(dy)<17&&a.age>.35)a.wind=.47
  }
  function hazards(s){
    const z=s.map,h=s.hero;
    z.waves=z.waves.filter(a=>{
      a.x+=a.dir*dt*353;a.life-=dt;
      for(const m of z.foes){
        if(!m.life||a.hit.has(m)||abs(m.x-a.x)>12||abs(m.y-21-a.y)>29)continue;
        a.hit.add(m);
        if(!m.hit)strike(s,m,false,2,a.dir)
      }
      return a.life>0
    });
    z.thorns=z.thorns.filter(a=>{
      a.age+=dt;
      if(a.age>=.72&&a.age<.95&&abs(h.x-a.x)<19&&h.y>a.y-42&&h.y<=a.y+6)damage(s,a.x);
      return a.age<1.17
    })
  }
  function summon(s,m){
    const p=s.map.ground[m.i];
    const x=clamp(s.hero.x,p.x+22,p.x+p.w-22);
    for(const d of [0,-67,67])if(x+d>p.x+12&&x+d<p.x+p.w-12)s.map.thorns.push({x:x+d,y:p.y,age:0});
    s.events.push('omen')
  }
  // Ordered ground runs: width, altitude, next gap, patrol, lantern.
  // Optional high ledges are anchored to a run by index, offset and climb.
  const layouts=[
    {floor:[[275,0,49],[230,0,58,1],[176,17,50],[211,-6,53,2],[247,6,54,0,1],[141,28,47],[196,4,65,1],[255,0,64,3,1],[170,10,57],[338,0,0,1]],
     high:[[0,164,45,77],[1,62,62,96],[2,28,54,80],[3,136,51,88],[4,104,61,73],[5,68,42,76],[6,33,45,62],[7,84,54,86],[8,94,52,79]]},
    {floor:[[203,0,61],[139,17,69],[201,-10,49,2],[206,15,54,1],[147,26,63,0,1],[228,-14,56,3],[149,17,57],[166,7,67,2],[218,0,52,0,1],[138,22,58],[184,8,66,2],[298,0,0,3]],
     high:[[0,131,45,66],[1,34,53,85],[2,81,63,82],[3,100,50,59],[4,33,39,62],[5,24,57,79,16],[5,164,89,61],[6,58,51,63],[7,53,47,108],[8,129,53,76],[9,67,42,59],[10,56,44,77,12]]},
    {floor:[[194,0,59],[164,21,59,3],[140,42,53],[178,21,74,1],[181,0,67,0,1],[168,-13,64,3],[148,11,57],[240,31,67,2],[152,0,65,0,1],[145,20,58],[124,37,71],[161,19,66,1],[268,0,0,3]],
     high:[[0,118,50,75],[1,46,54,65],[2,52,37,68,12],[3,68,59,69],[4,137,46,79],[5,44,70,69,20],[6,75,59,73],[7,102,43,78],[8,89,40,68],[9,18,44,57,14],[10,51,46,63],[11,76,45,75]]},
    {floor:[[222,0,62],[162,25,55,1],[147,8,64],[239,-4,55,2],[172,16,63,0,1],[173,34,67,3],[158,16,52],[208,0,69,1],[209,17,62,0,1],[155,0,62,2],[167,25,60],[179,0,54,0,1],[469,0,0,4]],
     high:[[0,130,41,68],[1,47,46,59],[2,78,51,69,13],[3,51,65,71],[3,190,43,61],[4,107,48,60],[5,58,53,67],[6,76,47,77],[7,29,52,80,14],[8,97,48,60],[9,59,60,55],[10,55,42,68],[11,78,56,66],[12,87,46,74],[12,302,46,74]]}
  ];
  function build(level){
    const src=layouts[level],ground=[],ledges=[],foes=[],markers=[],shards=[],hearts=[];
    let x=0;
    for(const [i,[w,h,gap,k,check]] of src.floor.entries()){
      ground.push({i,x,y:-h,w,ground:true});
      if(check)markers.push({x:x+34,y:-h,i});
      if(k){
        const life=k===4?8:k===1?2:1,mid=x+w*(k===4?.58:.62);
        foes.push({k,x:mid,y:-h,dir:-1,base:-h,stride:0,walk:false,life,max:life,i,
          left:x+30,right:x+w-27,hit:0,wind:0,swipe:0,cool:1,swings:0})
      }
      if(gap){
        // A short arc above each jump leads the eye to the next landing.
        const end=-src.floor[i+1][1];
        for(let j=0;j<3;j++){
          const a=j/2;
          shards.push({x:x+w-8+(gap+16)*a,y:-h*(1-a)+end*a-30-(j===1?19:0)})
        }
      }
      x+=w+gap
    }
    for(const [j,[i,off,h,w,bob=0]] of src.high.entries()){
      const a=ground[i],px=a.x+off,y=a.y-h;
      const p={i:ground.length+j,x:px,y,w,base:y,bob};ledges.push(p);
      if(j%4===2)hearts.push({x:px+w*.5,y:y-14,p:p.i});
      else {
        const n=j%3===0?3:2;
        for(let u=0;u<n;u++)shards.push({x:px+w*.5+(u-(n-1)/2)*17,y:y-15,p:p.i})
      }
    }
    const headsman=foes.find(m=>m.k===1);
    headsman.headsman=true;headsman.max=headsman.life=3;
    return {level,ground,ledges,foes,markers,shards,hearts,width:x,gate:x-54,
      all:ground.concat(ledges),pulses:[],waves:[],thorns:[]}
  }
  const fresh=()=>({version:1,level:0,maps:[null,null,null,null]});
  function read(value){
    try{
      const data=JSON.parse(value);
      if(data?.version!==1||!Number.isInteger(data.level)||!names[data.level]||data.maps?.length!==4||!Array.isArray(data.maps))return fresh();
      for(const [i,m] of data.maps.entries())if(m){
        const map=build(i);
        // Pre-witness saves remain valid. Ignore only invalid new fields.
        if(!['free','blood'].includes(m.verdict))m.verdict='';
        if(m.verdict!=='free'||![0,1,2].includes(m.ward))m.ward=0;
        if(![m.loot,m.dead,m.food].every(a=>Array.isArray(a)&&a.every(Number.isInteger))||
          !Number.isInteger(m.check)||m.check<0||m.check>map.markers.length||!Number.isInteger(m.k)||!forms[m.k]||
          !Number.isInteger(m.hp)||m.hp<1||m.hp>5)return fresh()
      }
      return data
    }catch{return fresh()}
  }
  function checkpoint(s){
    const a=s.mark?s.map.markers[s.mark-1]:{i:0,x:79,y:0};
    return {x:a.x,y:a.y,stand:a.i,dir:1,vx:0,vy:0,land:0,step:0,coyote:.1,buffer:0,jump:false,
      attack:0,attackCD:0,dash:0,dashCD:0,swap:0,shield:0,hit:0,combo:0,link:0,cut:0,airDash:true,cloth:0,clothSpeed:0,flow:0}
  }
  function create(level=0,book=fresh(),again=false){
    const map=build(level),prev=!again&&book.maps[level],m=prev&&!prev.won?prev:null;
    const s={level,map,book,t:0,clock:0,mark:m?.check||0,mode:'play',started:false,
      k:m?.k||0,hp:m?.hp||5,verdict:m?.verdict||'',ward:m?.ward||0,marks:[],shade:null,hunt:3.26,shield:0,wait:0,freeze:0,events:[],fx:[],notes:'',textT:0,cam:0};
    if(m){
      map.shards.forEach((v,i)=>v.got=m.loot.includes(i));
      map.hearts.forEach((v,i)=>v.got=m.food.includes(i));
      map.foes.forEach((v,i)=>{if(m.dead.includes(i))v.life=0})
    }
    s.hp=min(s.hp,limit(s));s.hero=checkpoint(s);s.cam=max(0,s.hero.x-132);
    return s
  }
  const count=s=>s.map.shards.reduce((a,b)=>a+(b.got?1:0),0);
  const gatesOpen=s=>!s.map.foes.some(m=>m.k===4&&m.life);
  const victims=s=>s.map.foes.filter(m=>m.life&&m.k!==4&&(!m.headsman||m.life<m.max)&&abs(m.y-s.hero.y)<48&&abs(m.x-s.hero.x)<97);
  const target=s=>victims(s).sort((a,b)=>abs(a.x-s.hero.x)-abs(b.x-s.hero.x))[0];
  function save(s){
    const ids=(list,fn)=>list.reduce((a,v,i)=>{if(fn(v))a.push(i);return a},[]);
    const z=s.map,prev=s.book.maps[s.level];
    s.book.level=s.level;
    s.book.maps[s.level]={loot:ids(z.shards,a=>a.got),food:ids(z.hearts,a=>a.got),dead:ids(z.foes,m=>!m.life),
      k:s.k,hp:max(s.hp,1),verdict:s.verdict,ward:s.ward,check:s.mark,won:s.mode==='won',best:max(prev?.best||0,count(s)),cleared:!!prev?.cleared||s.mode==='won'};
    return JSON.stringify(s.book)
  }
  function emit(s,id,a=s.hero,c='#ffe088'){
    const life={step:.25,dash:.22,jump:.23,land:.24,damage:.37,down:.55,hurt:.26,
      treasure:.49,ignite:.62,claim:.46,heal:.56,burst:.34}[id];
    s.events.push(id);
    if(life)s.fx.push({id,x:a.x,y:a.y,dir:a.dir||1,age:0,life,c})
  }
  function message(s,text){s.notes=text;s.textT=1.85}
  function lose(s){
    if(s.mode!=='play')return;
    s.mode='fall';s.wait=.54;s.hp=limit(s);
    emit(s,'drop')
  }
  function damage(s,from){
    const h=s.hero;if(h.shield>0||h.dash>0||s.mode!=='play')return;
    if(s.ward){
      s.ward--;h.shield=1.05;emit(s,'heal',h,'#a4fcff');s.events.push('ward','save');
      message(s,'Оберег принял удар');s.textT=1;return
    }
    const p=s.map.ground.find(a=>h.x>=a.x&&h.x<=a.x+a.w&&h.y<=a.y+2);
    spill(s,h.x,h.y-19,h.x<from?-1:1,p?.y??h.y,false);
    s.hp--;h.shield=1.38;h.hurtDir=h.x<from?-1:1;h.hit=.21;h.vy=-157;h.vx=h.x<from?-113:113;h.stand=-1;
    emit(s,'damage',h,'#ff553b');s.events.push('save');
    if(!s.hp)lose(s)
  }
  function strike(s,m,stomp=false,power=0,wave=0){
    if((m.hit>0&&power!==3)||!m.life)return;
    const h=s.hero,dx=wave||h.dir;
    const before=m.life;
    m.life=max(0,m.life-(power||(s.k===1&&!stomp?2:1)));m.hit=.23;
    m.hurtDir=wave||sign(m.x-h.x)||h.dir;
    if(m.k===4&&m.life&&before>4&&m.life<=4){
      summon(s,m);m.spikeCD=2.3;message(s,'Венценосец  ·  Кровавые шипы')
    }
    m.stagger=stomp?3:h.cut===2?7:5;
    if(!stomp){
      const x=m.x-(wave?wave*7:clamp(m.x-h.x,-7,7)),y=m.y-(m.k===4?27:19);
      if(m.k!==3)spill(s,x,y,m.hurtDir,m.y,power===3||!m.life);
      s.fx.push({id:'clash',x,y,dir:dx,cut:wave?2:h.cut,age:0,life:wave||h.cut===2?.37:.27});
      if(!s.events.includes('steel'))s.events.push('steel')
    }
    if((m.k!==4&&!m.headsman)||!m.life){m.wind=0;m.cool=.78}
    if(!m.life){
      const body={...m,wind:0,walk:false,swipe:0,hit:0};
      s.fx.push({id:'depart',body,x:m.x,y:m.y,dir:m.hurtDir,life:m.k===4?.72:.46,age:0});
      s.events.push('down','save');
      if(m.k===4){message(s,'Венец разбит. Ворота открыты.');s.map.pulses=[];s.map.thorns=[]}
    }else emit(s,'hurt',m,'#ffa770');
    s.freeze=max(s.freeze,stomp?.025:wave?.033:h.cut===2?.067:.043)
  }
  function take(s){
    const h=s.hero,m=target(s);
    if(!m||h.swap>0||h.hit>0||h.dash>0)return;
    s.fx.push({id:'soul',x:h.x,y:h.y-21,x2:m.x,y2:m.y-21,life:.34,age:0});
    h.x=m.x;h.y=m.y;h.vy=h.vx=h.attack=h.attackCD=h.combo=h.link=0;h.stand=m.i;h.swap=4.2;h.shield=1.4;
    s.k=m.k;m.life=0;s.hp=min(limit(s),s.hp+1);
    emit(s,'claim',h,'#81ffef');emit(s,'save');
    message(s,forms[s.k]+'  ·  '+['','Двойной урон','Быстрый бег','Длинный рывок'][s.k])
  }
  function foeStep(s,m){
    if(!m.life)return;
    const h=s.hero,dx=h.x-m.x,d=abs(dx),king=m.k===4,r=reach(m);
    if(king&&m.spikeCD&&d<245){
      m.spikeCD=max(0,m.spikeCD-dt);
      if(!m.spikeCD){summon(s,m);m.spikeCD=2.3}
    }
    m.walk=false;
    for(const k of ['cool','hit','swipe'])m[k]=max(0,m[k]-dt);
    if(m.wind){
      m.wind=max(0,m.wind-dt);
      if(!m.wind){
        m.swipe=.24;m.cool=king?.83:1.04;m.swings++;emit(s,'cut',m);
        if(d<r+6&&dx*m.dir>-10&&abs(m.y-h.y)<(king?51:29))damage(s,m.x);
        if(king&&m.swings%2===0){
          for(const dir of [-1,1])s.map.pulses.push({x:m.x,y:m.y-4,dir,life:1.57});
          emit(s,'burst',m,'#ff543b')
        }
      }
    }else if(!m.hit&&!m.swipe){
      const sees=d<(king?213:105)&&abs(h.y-m.y)<(king?68:40);
      if(sees&&d>3)m.dir=sign(dx);
      if(sees&&d<(m.headsman?91:r+4)&&!m.cool){m.wind=m.delay=king?.54:m.headsman?.58:.48;m.focused=false}
      else if(!sees||d>r-9){
        const v=sees?(king?53:37):18+m.k*3;
        const x=clamp(m.x+v*dt*m.dir,m.left,m.right);
        m.walk=abs(m.x-x)>.02;m.stride+=abs(m.x-x);m.x=x;
        if(!sees&&(x===m.left||x===m.right))m.dir*=-1
      }
    }
  }
  function pickups(s){
    const h=s.hero,z=s.map;
    for(const a of z.shards)if(!a.got&&abs(h.x-a.x)<14&&a.y>=h.y-39&&a.y<h.y+4){
      a.got=true;emit(s,'treasure',a);emit(s,'save');
      if(count(s)%10===0&&s.hp<limit(s)){s.hp++;emit(s,'heal',h,'#89ffab')}
    }
    for(const a of z.hearts)if(!a.got&&s.hp<limit(s)&&abs(a.x-h.x)<14&&abs(a.y-h.y+16)<21){
      a.got=true;s.hp++;emit(s,'heal',a,'#fc5a71');emit(s,'save')
    }
    z.markers.forEach((a,i)=>{
      if(s.mark<=i&&h.x>=a.x){
        s.mark=i+1;s.hp=limit(s);emit(s,'ignite',a);emit(s,'save');message(s,'Фонарь зажжён')
      }
    });
    if(h.x>z.gate-13&&abs(h.y)<17){
      if(gatesOpen(s)){s.mode='won';emit(s,'win');emit(s,'save')}
      else if(!s.textT)message(s,'Сначала одолей Венценосца')
    }
  }
  function tick(s,input={}){
    if(s.mode==='hearing')return;
    s.clock+=dt;
    s.fx=s.fx.filter(a=>(a.age+=dt)<a.life);
    if(s.mode==='won')return;
    if(s.mode==='fall'){
      s.wait-=dt;
      if(s.wait<=0){
        s.mode='play';s.hero=checkpoint(s);s.hero.shield=1.6;s.cam=max(0,s.hero.x-126);
        s.map.pulses=[];s.map.thorns=[];s.map.waves=[];s.textT=0;s.shade=null;s.hunt=3.26;emit(s,'save')
      }
      return
    }
    const h=s.hero,z=s.map;
    if(input.jump)h.buffer=.14;
    if(input.hit)h.queued=.15;
    if(input.dash)h.dashQueued=.12;
    if(input.swap)h.wantSwap=true;
    if(s.freeze>0){s.freeze=max(0,s.freeze-dt);return}
    if(focus(s,input))return;
    const dir=clamp(input.x||0,-1,1);
    if(dir||input.attack||h.buffer||h.queued||h.dashQueued||h.wantSwap)s.started=true;
    if(!s.started)return;
    s.t+=dt;s.textT=max(0,s.textT-dt);
    for(const v of ['buffer','attack','attackCD','dash','dashCD','land','hit','shield','swap','queued','dashQueued','link'])h[v]=max(0,(h[v]||0)-dt);
    for(const p of z.ledges)if(p.bob){
      const old=p.y;p.y=p.base+sin(s.t*2.15)*p.bob;
      if(h.stand===p.i)h.y+=p.y-old;
      for(const a of [...z.shards,...z.hearts])if(a.p===p.i)a.y=p.y-15
    }
    if(h.wantSwap){take(s);h.wantSwap=false}
    const grounded=h.stand>=0;
    h.coyote=grounded?.11:max(0,h.coyote-dt);
    if(dir&&!h.attack&&!h.hit&&!h.dash)h.dir=sign(dir);
    if(h.buffer&&h.coyote&&!h.hit&&!h.riposte){
      h.vy=-327;h.stand=-1;h.buffer=h.coyote=h.dash=0;h.jump=true;
      emit(s,'jump',h)
    }
    if(h.jump&&!input.hold&&h.vy<-202){h.vy=-202;h.jump=false}
    if(h.dashQueued&&!h.dashCD&&!h.hit&&(grounded||h.airDash)){
      const enemy=z.foes.find(m=>exposed(s,m));
      h.riposte=false;
      if(enemy)counter(s,enemy);
      h.dash=.143;h.dashCD=.76;h.dashQueued=0;h.attack=h.combo=h.link=0;
      if(!grounded)h.airDash=false;
      emit(s,'dash',h,'#a4f6fb')
    }
    if(!h.dash&&h.riposte){h.riposte=false;h.vx=0}
    if((h.queued||input.attack)&&!h.attackCD&&!h.hit&&!h.dash){
      h.queued=0;h.attack=attackLength;h.attackCD=s.k===1?.44:.349;h.landed=false;
      h.combo=h.link?h.combo%3+1:1;
      h.cut=h.stand<0?3:h.combo-1;h.link=.72;
      const near=z.foes.find(m=>m.life&&abs(m.x-h.x)<48&&abs(h.y-m.y)<34);
      if(!dir&&near)h.dir=near.x<h.x?-1:1;
      else if(!dir&&s.shade&&abs(h.x-s.shade.x)<64)h.dir=sign(s.shade.x-h.x)||h.dir
    }
    const speed=s.k===2?176:155,acc=dt*(grounded?1200:870);
    if(h.dash){h.vx=h.dir*(h.riposte?h.dashSpeed:s.k===3?488:375);h.vy=0}
    else if(!h.hit){
      if(abs(h.vx)>speed)h.vx=sign(h.vx)*speed;
      h.vx+=clamp(speed*dir-h.vx,-acc,acc)
    }
    const lastX=h.x,lastY=h.y;
    h.x=clamp(h.x+h.vx*dt,12,z.width-16);
    for(const p of z.ground){
      if(h.y<=p.y+1)continue;
      if(lastX+6<=p.x&&h.x+6>p.x){h.x=p.x-6;h.vx=0}
      if(lastX-6>=p.x+p.w&&h.x-6<p.x+p.w){h.x=p.x+p.w+6;h.vx=0}
    }
    if(!h.dash)h.vy=min(468,h.vy+745*dt);
    h.y+=h.vy*dt;h.stand=-1;
    if(h.vy>=0)for(const p of z.all){
      if(h.x<p.x-5||h.x>p.x+p.w+5||lastY>p.y+1||h.y<p.y)continue;
      if(!grounded&&h.vy>125){h.land=.108;emit(s,'land',h)}
      h.y=p.y;h.vy=0;h.stand=p.i;h.airDash=true;h.jump=false
    }
    if(h.stand>=0){
      const step=Math.floor(h.step/23);h.step+=abs(h.x-lastX);
      if(step!==Math.floor(h.step/23)&&!h.dash)emit(s,'step',h)
    }
    // Damped follow-through from running, a swing and the landing impulse.
    // These are visual offsets only. A scarf never changes the collision body.
    const f=attackFrame(h);
    const tug=f>=5&&f<=10?(h.cut===1?-6:h.cut===2?9:6):0;
    const target=clamp(-h.vy*.023,-8,7)+(h.land?5:0)-tug;
    h.clothSpeed+=dt*(140*(target-h.cloth)-16*h.clothSpeed);
    h.cloth+=dt*h.clothSpeed;
    h.flow+=(clamp(abs(h.vx)/155,0,1.35)-h.flow)*.18;
    if(h.y>78){lose(s);return}
    for(const m of z.foes){
      if(!m.life||m.k===4||h.vy<=0||abs(m.x-h.x)>15)continue;
      if(lastY<=m.y-28&&h.y>=m.y-31){
        h.y=m.y-31;h.vy=-267;h.jump=false;h.stand=-1;h.airDash=true;strike(s,m,true);emit(s,'jump',h);break
      }
    }
    if(attackFrame(h)===3)s.events.push('slice');
    const contact=attackFrame(h)===contactFrame&&!h.landed;
    if(contact){
      h.landed=true;s.events.push('swing');
      if(h.cut===2&&s.verdict==='blood')curseWave(s);
      for(const m of z.foes){
        const dx=(m.x-h.x)*h.dir;
        if(m.life&&dx>=-13&&dx<(m.k===4?64:53)&&abs(h.y-m.y)<40)strike(s,m)
      }
    }
    hunt(s,contact);
    hazards(s);
    for(const m of z.foes)foeStep(s,m);
    z.pulses=z.pulses.filter(p=>{
      p.x+=dt*137*p.dir;p.life-=dt;
      if(abs(p.x-h.x)<12&&abs(h.y-p.y)<17)damage(s,p.x);
      return p.life>0
    });
    if(s.mode==='play')pickups(s)
  }
  return {witnesses,limit,nearWitness,verdicts,ending,hear,choose,reach,exposed,dt,attackFrame,contactFrame,names,forms,build,fresh,read,create,save,tick,count,gatesOpen,target,clamp}
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Crossing;
