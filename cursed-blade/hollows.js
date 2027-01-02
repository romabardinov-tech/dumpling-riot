/* Край Немоты. The two sides of the world share their earth and builds.
   Positions use native pixels. Positive y goes down. Generation is pure by seed. */
const Hollows=(()=>{
  'use strict';
  const {min,max,abs,round,floor,sin,cos,hypot,sign}=Math;
  const T=18,W=2048,H=288,MID=W/2,HOME=56,dt=1/60;
  const AIR=0,SOIL=1,ROCK=2,ORE=3,BRICK=4,BOARD=5,ECHO=6,VEIL=7,ROOT=8,BASE=9,LAMP=10,ROPE=11;
  const names=['Липовый погост','Затопленный бор','Рёбра исполина','Сад углей','Скальные ульи',
    'Сады светляков','Гробница хора','Плавильни','Небесный причал'];
  const coords=[[24,79],[-124,26],[210,147],[-264,215],[0,260]];
  const relics=['Перо звонаря','Око бури','Горячее сердце','Осколок хора','Немой звонарь'];
  const boons=['Ещё один прыжок в воздухе','Рывок заряжается вдвое быстрее','Два новых сердца','За ударом летит волна','Удерживай прыжок для полёта'];
  // These buried voices are additional fast-travel points. Their gifts are
  // attached to the bell itself so that every gift can be inferred from 'lit'.
  const ways=21,voices=[
    [-913,101,'Плач вдовы','Звон гасит вражеские снаряды','#91dbfe'],
    [-678,245,'Костяной рог','Звон ранит врагов раз в 4 секунды','#ff7960'],
    [-414,171,'Глас рудокопа','Кирка и кладка достают на 3 клетки дальше','#ffcd72'],
    [403,111,'Слёзы липы','Светильники лечат вдвое быстрее','#adf89a'],
    [685,186,'Лунный глаз','Во тьме видно дальше','#d2abff'],
    [919,80,'Свист стрижа','На Изнанке ты бежишь быстрее','#8ff3df']
  ];
  const tuned=(s,i)=>s.lit.has(ways+i);
  const goods=['Камень','Дерево','Жила','Огонь'];
  const tools=['Кирка','Кладка','Мостки','Светильник','Канат'];
  const recipes=[
    ['3 светильника','Свет и лечение',[0,1,1]],
    ['Зуб кирки','Добыча вдвое быстрее',[10,3,3]],
    ['Закалка','Урон меча +1',[12,2,6]],
    ['3 сердечных травы','Лечат по 3 сердца',[0,2,2]],
    ['Разбить лагерь','Отдых и точка возврата',[5,3,1]]
  ];
  const clamp=(n,a,b)=>min(b,max(a,n)),idx=(x,y)=>y*W+x;
  function noise(x,y,s){
    let h=Math.imul(x^s,374761393)+Math.imul(y,668265263)|0;
    h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296
  }
  const cell=(s,x,y)=>x<0||x>=W||y<0||y>=H?BASE:s.land[idx(x,y)];
  const wall=(a,echo)=>a===SOIL||a===ROCK||a===ORE||a===BRICK||a===BASE||a===VEIL&&!echo;
  const ledge=(a,echo)=>a===BOARD||a===ECHO&&echo||a===ROOT&&!echo;
  const surface=(s,x)=>s.sky[clamp(x,0,W-1)];
  const ground=(s,x,y,e=s.echo)=>wall(cell(s,x,y),e)||ledge(cell(s,x,y),e);
  const xTile=a=>floor(a.x/T),yTile=a=>floor((a.y-.01)/T);
  function region(s,x=xTile(s.hero),y=yTile(s.hero)){
    if(y<34)return 8;
    if(y>=202)return 7;
    if(y>=133)return 6;
    if(y>=surface(s,x)+7)return 5;
    const d=x-MID;
    return abs(d)<51?0:d<-283?4:d<0?1:d<260?2:3
  }
  const skyType=i=>[0,1,2,3,1,1,2,3,0][i];
  const hpMax=s=>5+(s.found[2]?2:0);
  const isFree=(s,x,y,e=s.echo)=>{
    const a=floor((x-7)/T),b=floor((x+7-.01)/T);
    for(let i=a;i<=b;i++)for(let j=floor((y-35)/T);j<=floor((y-.01)/T);j++)
      if(wall(cell(s,i,j),e))return false;
    return true
  };
  function generate(seed){
    const land=new Uint8Array(W*H),sky=new Int16Array(W);
    const marks=[],trees=[],caches=[],shafts=[],roosts=[],isles=[];
    const roll=(x,y)=>noise(x,y,seed),jitter=(x,y,n)=>floor(roll(x,y)*n);
    const set=(x,y,a)=>{if(x>1&&x<W-2&&y>1&&y<H-2)land[idx(x,y)]=a};
    const fill=(x,y,w,h,tile)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)set(i,j,tile)};
    const carve=(cx,cy,w,h)=>{
      for(let j=-h;j<=h;j++){
        const d=round(w*Math.sqrt(max(0,1-j*j/(h*h))));
        fill(cx-d,cy+j,d*2+1,1,AIR)
      }
    };
    const f=seed%719;
    let last=HOME;
    for(let x=0;x<W;x++){
      const d=x-MID;
      const altitude=HOME+round(6*sin(x*.034+f)+4*sin(.079*x-f)+1.4*cos(.213*x+f));
      const y=sky[x]=abs(d)<23?HOME:clamp(altitude,last-1,last+1);
      last=y;
      for(let j=y;j<H;j++)land[idx(x,j)]=j-y<4+jitter(x,4,3)?SOIL:ROCK
    }
    for(let x=MID-23;x>1;x--)sky[x]=clamp(sky[x],sky[x+1]-1,sky[x+1]+1);
    // Flatten only the approaches to the waybells. Stair-step all transitions.
    for(let x=MID-960;x<W-8;x+=96){
      const y=sky[x];
      for(let d=-5;d<=5;d++)sky[x+d]=y;
      marks.push({x,y})
    }
    for(let i=1;i<W;i++)sky[i]=clamp(sky[i],sky[i-1]-1,sky[i-1]+1);
    for(let i=W-2;i>0;i--)sky[i]=clamp(sky[i],sky[i+1]-1,sky[i+1]+1);
    for(let x=0;x<W;x++){
      for(let y=35;y<74;y++)land[idx(x,y)]=y<sky[x]?AIR:y<sky[x]+4+jitter(x,4,3)?SOIL:ROCK;
    }
    const start=marks.find(a=>a.x===MID);
    start.x-=3;marks.splice(marks.indexOf(start),1);marks.unshift(start);
    // Ore seams follow short branching walks rather than isolated random tiles.
    for(let n=0;n<4600;n++){
      let x=jitter(n,28,W),y=58+jitter(n,90,H-60);
      for(let i=0;i<6;i++){
        if(y>sky[x]+1&&land[idx(x,y)]===ROCK)land[idx(x,y)]=ORE;
        x+=jitter(n,i*3,3)-1;y+=jitter(n,i*3+1,3)-1
      }
    }
    function gallery(x,layer){
      const offset=layer*5+f;
      const drift=sin(x*.013+f)*9+cos(x*.021+offset)*4;
      return clamp(82+layer*26+round(drift+4*sin(x*.037+offset)+2*cos(x*.094+layer+f)),74,276)
    }
    for(let l=0;l<8;l++){
      let x=2;
      for(;x<W-2;x++){
        const y=gallery(x,l),h=5+round(2.2*sin(x*.18+4*l))+jitter(x,l+200,2);
        fill(x,y-h,1,h,AIR)
      }
      for(let u=14;u<W-12;u+=28+jitter(u,l,32)){
        const v=gallery(u,l)-1;
        const w=7+jitter(u,41,11),h=5+jitter(u,42+l,7);
        carve(u,v-3,w,h);fill(u-5,v,11,h+1,ROCK);
        if(roll(u,l*5)<.44)caches.push({x:u,y:v});
        else roosts.push({x:u,y:v-4,kind:l%3})
      }
    }
    // Smaller passages cut across the eight main seams.
    for(let n=0;n<228;n++){
      let x=9+jitter(n,91,W-18),y=75+jitter(n,92,181);
      const dir=roll(n,8)>.5?1:-1;
      for(let k=0;k<23;k++){
        carve(x,y,3+jitter(n,k,3),3);x+=dir*(1+jitter(k,n,2));y+=round(1.5*sin(n+k*.19))
      }
    }
    // Large faults join several seams. Farther down the straight ladders
    // terminate at different levels. The remaining distance is diggable.
    for(let i=0;i<57;i++){
      const x=34+jitter(i,752,W-68),y=91+jitter(i,754,158);
      if(abs(x-MID)<55)continue;
      const n=2+jitter(i,753,6);
      for(let j=0;j<n;j++){
        const cx=x+round(14*sin(j+i)),cy=y+(j-floor(n/2))*9;
        carve(cx,cy,9+jitter(i,j+19,19),6+jitter(i,j+910,12));
        fill(cx-4,cy+4,10,1,j%2?ECHO:ROOT);
        if(j===0)roosts.push({x:cx,y:cy,kind:i%3})
      }
    }
    for(let u=MID+9-21*48;u<W-7;u+=48){
      const first=u===MID+9;
      let x=u+(first?0:jitter(u,61,23)-11);
      if(marks.some(m=>abs(m.x-x)<9))x=u+3;
      x=clamp(x,10,W-10);
      const top=sky[x],bottom=first?79:gallery(x,1+jitter(u,49,7));
      const width=first?4:2+jitter(u,2,3);
      shafts.push({x,y:top,end:bottom,w:width});
      fill(x-width,top-6,2*width+1,bottom-top+6,AIR);
      for(let n=-width;n<=width;n++)set(x+n,top,ECHO);
      for(let j=top+4,k=0;j<bottom-1;j+=4,k++){
        const left=k%2===0;
        fill(left?x-width:x+width-2,j,3,1,BOARD)
      }
      for(let j=top+1;j<bottom;j++)set(x-width,j,ROPE);
      if(!first)for(let y=top+20;y<bottom;y+=31){
        roosts.push({x:x+1,y,kind:y%3})
      }
    }
    // First descent teaches the two layers. A short stair spirals into the nave.
    for(let j=0;j<6;j++){
      const u=MID+10+j*3;
      carve(u,75+j,5,4);
      fill(u-1,79,6,2,ROCK)
    }
    fill(MID+5,73,25,6,AIR);fill(MID+5,79,25,2,ROCK);
    fill(MID+5,69,1,10,ROPE);fill(MID+11,76,3,1,BOARD);
    fill(MID+16,70,2,9,VEIL);
    fill(MID+1,HOME+1,3,1,ORE);set(MID+3,HOME,ORE);
    // A chain of open-air ruins, each with a climbable approach.
    for(let n=-7;n<=7;n++){
      const u=MID-124+144*n+(n>0?52:0);if(u<28||u>=W-28)continue;
      const v=n===0?26:14+jitter(u,91,16);
      isles.push({x:u,y:v});
      for(let j=-12;j<=12;j++){
        const depth=2+floor((12-abs(j))*.54)+jitter(j,u,3);
        fill(u+j,v,1,depth,ROCK);set(u+j,v,SOIL);
        if(jitter(j,u,4)===1)set(u+j,v+2,ORE)
      }
      for(let j=v;j<sky[u-11];j++)set(u-11,j,ROPE);
      for(let j=v+4;j<sky[u-11]-2;j+=4)fill(u-15,j,4,1,j%3?BOARD:ROOT);
      if(n)caches.push({x:u+4,y:v})
    }
    // Four palm-sized resonators and a final, much larger inverted bell.
    const vaults=coords.map(([d,y],i)=>{
      const x=MID+d,w=i===4?16:6;
      fill(x-w,y-(i===4?15:9),w*2+1,i===4?15:9,AIR);
      fill(x-w,y,w*2+1,2,BRICK);
      if(i===2||i===3||i===4){
        const entrance=i===3?x+12:x-w-5;
        const floorY=gallery(entrance,round((y-82)/26));
        for(let j=-4;j<=4;j++){
          const gy=round((floorY+y)*.5+(floorY-y)*j*.12);
          fill(entrance+(i===3?j:-j),gy-6,2,7,AIR)
        }
        fill(x-w-3,y-6,3,6,AIR);fill(x+w+1,y-6,4,6,AIR);
        if(i!==4)fill(x+(i===3?w:-w),y-6,1,6,VEIL)
      }
      return {x,y}
    });
    for(const a of marks){
      a.y=sky[a.x];
      fill(a.x-2,a.y-5,5,5,AIR);fill(a.x-2,a.y,5,1,BASE)
    }
    for(const [i,[offset,y]] of voices.entries()){
      const x=MID+offset;
      carve(x,y-5,21,14);
      for(let j=0;j<4;j++)fill(x-10+2*j,y+j,21-4*j,1,j?ROCK:BRICK);
      for(const d of [-1,1]){
        for(let j=0;j<4;j++)fill(x+d*(11+j*2)-2,y+5-j*4,5,1,(i+j)%2?ECHO:ROOT);
        roosts.push({x:x+d*11,y:y-3,kind:(i+1)%3})
      }
      fill(x-2,y,5,1,BASE);
      marks.push({x,y,voice:i})
    }
    for(let x=10;x<W-8;x+=6+jitter(x,83,10)){
      const y=sky[x];
      if(abs(x-MID)<16||marks.some(m=>abs(m.x-x)<5)||!wall(land[idx(x,y)],false)||land[idx(x,y-1)])continue;
      if(jitter(x,17,5)===0)roosts.push({x,y:y-3,kind:x%3});
      else trees.push({x,y,kind:jitter(x,106,5)})
    }
    trees.push({x:MID-8,y:HOME,kind:4},{x:MID+18,y:HOME,kind:2});
    roosts.push({x:MID+23,y:HOME-3,kind:0},{x:MID+13,y:76,kind:1});
    for(let x=0;x<W;x++){land[idx(x,0)]=BASE;land[idx(x,H-1)]=BASE;land[idx(x,H-2)]=BASE}
    for(let y=0;y<H;y++){land[idx(0,y)]=BASE;land[idx(W-1,y)]=BASE}
    const valid=a=>land[idx(a.x,a.y-1)]===AIR&&wall(land[idx(a.x,a.y)],false)&&
      !vaults.some(b=>abs(a.x-b.x)<10&&abs(a.y-b.y)<10)&&
      !marks.some(b=>abs(a.x-b.x)<6&&abs(a.y-b.y)<5);
    return {seed,land,sky,marks,trees,caches:caches.filter(valid),shafts,roosts,isles,vaults}
  }
  function freshHero(x,y){
    return {x:(x+.5)*T,y:y*T,dir:1,vx:0,vy:0,stand:0,step:0,flow:0,cloth:0,
      hit:0,land:0,shield:0,dash:0,dashCD:0,attack:0,attackCD:0,cut:0,link:0,
      air:0,jumpLeft:0,jumpQueued:0,climb:false}
  }
  function create(seed=1){
    const world=generate(seed>>>0);
    const s={...world,hero:freshHero(MID,HOME),k:0,clock:0,t:0,echo:false,cool:0,tool:0,editCD:0,
      hp:5,inv:[10,5,1,3],herbs:1,upgrades:[false,false,false,false],found:[false,false,false,false,false],
      clockOffset:0,camp:null,huntAt:14,trophies:0,lit:new Set([0]),checkpoint:0,chopped:new Set(),opened:new Set(),changes:new Map(),
      enemies:[],killed:new Set(),seen:new Set(),events:[],fx:[],notes:'',textT:0,respawn:0,
      projectiles:[],pulse:0,lock:0,lastArea:0,displayT:4,heal:0,waypoint:null,tip:0,first:false,dead:0};
    discover(s);return s
  }
  function tell(s,text,duration=2.1){s.notes=text;s.textT=duration}
  function burst(s,x,y,type,color,life=.45){s.fx.push({x,y,type,color,age:0,life})}
  function discover(s){
    const cx=xTile(s.hero)>>3,cy=yTile(s.hero)>>3;
    for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){
      const x=cx+i,y=cy+j;if(x>=0&&y>=0&&x<W/8&&y<H/8)s.seen.add(y*(W/8)+x)
    }
  }
  function destination(s){
    if(s.waypoint){
      const mark=s.marks.find(a=>a.x===s.waypoint.x&&a.y===s.waypoint.y);
      const n=s.vaults.findIndex(a=>a.x===s.waypoint.x&&a.y===s.waypoint.y);
      const cache=s.caches.some(a=>a.x===s.waypoint.x&&a.y===s.waypoint.y);
      const name=cache?'Тайник':mark?.voice!=null?voices[mark.voice][2]:n>=0?relics[n]:'Метка';
      return {...s.waypoint,name}
    }
    const n=s.found.findIndex(a=>!a);
    if(n>=0)return {...s.vaults[n],name:relics[n]};
    const missing=s.marks.filter(a=>a.voice!=null&&!tuned(s,a.voice));
    const distance=a=>hypot(a.x-xTile(s.hero),a.y-yTile(s.hero));
    if(missing.length){
      const mark=missing.sort((a,b)=>distance(a)-distance(b))[0];
      return {...mark,name:voices[mark.voice][2]}
    }
    return null
  }
  const time=s=>((s.t+s.clockOffset)%240+240)%240;
  const dark=s=>time(s)<39||time(s)>=187;
  const daylight=s=>clamp(min((time(s)-29)/31,(202-time(s))/40),0,1);
  const hour=s=>time(s)<29?'Ночь':time(s)<60?'Рассвет':time(s)<162?'День':time(s)<202?'Закат':'Ночь';
  const atCamp=(s,r=3)=>s.camp&&hypot(xTile(s.hero)-s.camp.x,round(s.hero.y/T)-s.camp.y)<=r;
  const markAt=(s,n)=>n===-1?s.camp:s.marks[n];
  const routes=s=>[...s.lit,...(s.camp?[-1]:[])].sort((a,b)=>markAt(s,a).x-markAt(s,b).x);
  function safeBell(s,n){
    const a=markAt(s,n);if(!a||n!==-1&&!s.lit.has(n))return false;
    s.hero=freshHero(a.x,a.y);s.hero.shield=1.6;s.checkpoint=n;s.hp=hpMax(s);
    s.respawn=0;s.projectiles=[];s.enemies=[];s.pulse=.8;s.lastArea=region(s);s.displayT=2.2;s.cam=null;s.events.push('ignite','save');discover(s);return true
  }
  function toggle(s){
    if(s.cool>0||s.respawn)return false;
    if(!isFree(s,s.hero.x,s.hero.y,!s.echo)){tell(s,'Сначала выйди из печати');return false}
    s.echo=!s.echo;s.pulse=.67;s.cool=.47;s.events.push('hear','save');s.first=true;
    if(tuned(s,0))s.projectiles=s.projectiles.filter(a=>a.ally);
    if(tuned(s,1)&&!(s.horn>0)){
      s.horn=4;
      for(const m of s.enemies)if(m.life>0&&hypot(m.x-s.hero.x,m.y-s.hero.y+18)<112)strike(s,m,2)
    }
    burst(s,s.hero.x,s.hero.y-21,'ring',s.echo?'#a1ffe9':'#f8bc6f',.76);
    tell(s,s.echo?'Изнанка · мосты обрели плоть':'Явь · мосты растворились',1.8);
    return true
  }
  function setBlock(s,x,y,a){
    const k=idx(x,y);s.land[k]=a;s.changes.set(k,a);s.events.push('edit')
  }
  const overlaps=(h,x,y)=>x*T<h.x+7&&(x+1)*T>h.x-7&&y*T<h.y&&(y+1)*T>h.y-35;
  const protectedCell=(s,x,y)=>s.camp&&abs(x-s.camp.x)<=1&&y<=s.camp.y&&y>=s.camp.y-3||s.marks.some(a=>abs(a.x-x)<=1&&y<=a.y&&y>=a.y-4)||
    s.vaults.some(a=>abs(a.x-x)<=1&&y<=a.y&&y>=a.y-4);
  const trunk=(s,x,y)=>s.trees.findIndex((a,i)=>!s.chopped.has(i)&&abs(a.x-x)<1&&y<a.y&&y>=a.y-5);
  function target(s,x,y,tool=s.tool){
    if(!Number.isInteger(x)||!Number.isInteger(y)||x<1||x>=W-1||y<1||y>=H-2)return 'Край мира';
    const h=s.hero,d=hypot((x+.5)*T-h.x,(y+.5)*T-(h.y-16));
    if(d>(tuned(s,2)?9.25:6.25)*T)return 'Подойди ближе';
    const a=cell(s,x,y);
    if(a===BASE||protectedCell(s,x,y))return 'Древний фундамент';
    if(tool===0){
      if(a===VEIL||a===ECHO||a===ROOT)return 'Позвони, чтобы сменить мир';
      if(a===AIR&&trunk(s,x,y)<0)return 'Выбери землю, жилу или ствол';
      return ''
    }
    if(a!==AIR||trunk(s,x,y)>=0)return 'Место занято';
    if(tool===1&&overlaps(h,x,y))return 'Здесь стоишь ты';
    if(!s.inv[[0,0,1,3,1][tool]])return ['','Нужен камень','Нужно дерево','Собери светильник','Нужно дерево'][tool];
    if(![[1,0],[0,1],[-1,0],[0,-1]].some(([i,j])=>cell(s,x+i,y+j)!==AIR))return 'Строй рядом с опорой';
    return ''
  }
  function edit(s,x,y,tool=s.tool){
    if(s.editCD>0||s.respawn||![0,1,2,3,4].includes(tool))return false;
    const reason=target(s,x,y,tool);
    if(reason){tell(s,reason,1);s.editCD=.14;return false}
    const a=cell(s,x,y),cx=(x+.5)*T,cy=(y+.5)*T;
    let color='#c9a586';
    if(tool===0){
      const tree=trunk(s,x,a===AIR?y:y-1);
      if(tree>=0&&(a===AIR||s.trees[tree].y===y)){
        s.chopped.add(tree);s.inv[1]+=6;tell(s,'Дерево +6',1.1);color='#df7746'
      }else{
        const item=a===ORE?2:a===LAMP?3:a===ROPE||a===BOARD?1:0;
        if(a===ORE)color='#ff745b';
        if(item===2)tell(s,'Жила +1',1.2);
        s.inv[item]++;setBlock(s,x,y,AIR)
      }
      s.editCD=(a===ROCK||a===ORE?.25:.14)*(s.upgrades[1]?.5:1);
      s.events.push(a===ORE?'gem':'dig')
    }else{
      s.inv[[0,0,1,3,1][tool]]--;
      setBlock(s,x,y,[0,BRICK,BOARD,LAMP,ROPE][tool]);
      color=tool===3?'#ffc459':'#b1987c';s.editCD=.15;s.events.push('place')
    }
    s.hero.dir=sign(cx-s.hero.x)||s.hero.dir;s.pick={x:cx,y:cy,t:.22,tool};
    s.first=true;burst(s,cx,cy,'chip',color);s.events.push('edit');return true
  }
  function campSite(s,x=xTile(s.hero),y=round(s.hero.y/T)){
    if(x<3||x>=W-3||y<5||y>=H-2)return 'Слишком близко к краю';
    if(s.marks.concat(s.vaults).some(a=>abs(a.x-x)<3&&abs(a.y-y)<6))return 'Отойди от святыни';
    if(s.vaults.some(a=>abs(a.x-x)<19&&abs(a.y-y)<14))return 'Покой святилища нельзя нарушить';
    for(let i=x-1;i<=x+1;i++){
      if(![SOIL,ROCK,ORE,BRICK,BASE].includes(cell(s,i,y)))return 'Нужен ровный пол в 3 клетки';
      for(let j=y-3;j<y;j++){
        if(cell(s,i,j)!==AIR||trunk(s,i,j)>=0)return 'Освободи место над полом'
      }
    }
    return ''
  }
  function rest(s){
    if(!atCamp(s)||s.respawn)return false;
    s.clockOffset+=((240+61-time(s))%240);s.clockOffset%=240;
    s.hp=hpMax(s);s.checkpoint=-1;s.hero.shield=3;s.projectiles=[];s.pulse=.85;
    s.enemies=s.enemies.filter(a=>!a.stalker);
    const d=a=>hypot(a.x-s.camp.x,a.y-s.camp.y);
    const hidden=s.caches.filter((a,i)=>!s.opened.has(i)).sort((a,b)=>d(a)-d(b))[0];
    if(hidden&&!s.waypoint)s.waypoint={x:hidden.x,y:hidden.y};
    s.events.push('ignite','save');s.displayT=4;
    tell(s,hidden&&s.waypoint?.x===hidden.x?'Рассвет · на карте отмечен тайник':'Рассвет · силы восстановлены',3);
    return true
  }
  function craft(s,i){
    if(i===4){
      if(atCamp(s))return rest(s);
      if(s.respawn||s.hero.stand<0||campSite(s))return false
    }
    const recipe=recipes[i];
    if(!recipe||s.upgrades[i]||!recipe[2].every((cost,k)=>s.inv[k]>=cost))return false;
    recipe[2].forEach((cost,k)=>s.inv[k]-=cost);
    if(i===0)s.inv[3]+=3;
    else if(i===3)s.herbs+=3;
    else if(i===4){
      s.camp={x:xTile(s.hero),y:round(s.hero.y/T)};s.checkpoint=-1;s.hero.shield=2;s.hp=hpMax(s);
      tell(s,'Лагерь готов · отдых доступен в мастерской',3)
    }
    else s.upgrades[i]=true;
    s.events.push('ignite','save');return true
  }
  function drink(s){
    if(!s.herbs||s.hp>=hpMax(s)||s.respawn)return false;
    s.hp=min(hpMax(s),s.hp+3);s.herbs--;s.events.push('heal','save');
    burst(s,s.hero.x,s.hero.y-19,'ring','#86ffd6');return true
  }
  function move(s,input){
    const h=s.hero,d=clamp(input.x||0,-1,1);
    const onLadder=[0,1,2].some(j=>cell(s,xTile(h),floor((h.y-2-j*16)/T))===ROPE);
    if(input.jump)h.jumpQueued=.14;
    if(input.down)h.drop=.19;
    else h.drop=max(0,(h.drop||0)-dt);
    h.jumpQueued=max(0,h.jumpQueued-dt);
    if(h.stand>=0){h.air=s.found[0]?1:0;h.coyote=.11}else h.coyote=max(0,(h.coyote||0)-dt);
    const lift=s.found[4]&&input.hold;
    if(h.climb&&!onLadder&&input.hold&&!input.down&&h.vy<0){
      h.vy=-310;h.jumpLeft=.15;s.events.push('jump')
    }
    h.climb=onLadder&&(input.hold||input.down);
    if(input.dash&&!h.dashCD&&!h.hit){
      h.dash=.156;h.dashCD=s.found[1]?.39:.78;h.dir=d||h.dir;
      h.shield=max(h.shield,.196);h.attack=0;s.events.push('dash')
    }
    if(!h.dash&&d&&!h.hit)h.dir=d;
    if(h.jumpQueued&&(h.coyote||h.air||h.climb)&&!h.dash&&!h.hit){
      if(!h.coyote&&!h.climb)h.air--;
      h.vy=-418;h.coyote=h.jumpQueued=0;h.stand=-1;h.jumpLeft=.31;s.events.push('jump')
    }
    if(!input.hold&&h.jumpLeft&&h.vy<-189)h.vy=-189;
    h.jumpLeft=max(0,h.jumpLeft-dt);
    if(h.dash){h.vx=h.dir*440;h.vy=0}
    else{
      if(!h.hit)h.vx+=clamp(d*(s.echo&&tuned(s,5)?225:171)-h.vx,-1450*dt,1450*dt);
      h.vy=lift?-220:h.climb?(input.down?161:-174):min(485,h.vy+dt*957)
    }
    const nx=h.x+h.vx*dt,oldX=h.x,prior=h.stand;
    if(isFree(s,nx,h.y))h.x=nx;
    else if(prior>=0&&!h.dash&&isFree(s,nx,h.y-T)){
      h.x=nx;h.y-=T
    }else{
      const k=sign(h.vx);if(k)for(let i=0;i<8;i++){if(!isFree(s,h.x+k,h.y))break;h.x+=k}
      h.vx=0;h.dash=0
    }
    const ny=h.y+h.vy*dt;
    const left=floor((h.x-7)/T),right=floor((h.x+7-.01)/T);
    h.stand=-1;
    if(h.vy>=0){
      const row=floor(ny/T);
      for(let x=left;x<=right;x++){
        const a=cell(s,x,row);
        if(wall(a,s.echo)||!h.drop&&ledge(a,s.echo)&&row*T>=h.y-.01){
          if(prior<0&&h.vy>190){s.events.push('land');h.land=.12}
          h.y=row*T;h.vy=0;h.stand=row;break
        }
      }
    }else if(!isFree(s,h.x,ny)){
      h.y=(floor((ny-35)/T)+1)*T+35;h.vy=0
    }
    if(h.stand<0&&h.vy)h.y=ny;
    const step=h.step;h.step+=abs(h.x-oldX);
    if(h.stand>=0&&floor(h.step/34)!==floor(step/34))s.events.push('step');
    h.flow+=(min(1,abs(h.vx)/150)-h.flow)*.18;
    h.cloth+=(clamp(-h.vy*.023,-7,7)-h.cloth)*.13;
    if(h.hit)h.attack=0
  }
  function hurt(s,d,damage=1){
    const h=s.hero;if(h.shield||s.respawn||atCamp(s,2))return;
    h.hit=.16;h.shield=1.19;h.vx=d*116;h.vy=-140;h.attack=0;
    s.hp=max(0,s.hp-damage);s.events.push('damage');
    burst(s,h.x,h.y-19,'hit','#f74748');
    if(s.hp===0){
      s.respawn=1.34;s.dead++;s.events.push('drop');
      tell(s,'Колокол вернёт тебя. Добыча останется с тобой.',1.9)
    }
  }
  // The keeper retreats to the other side at each fracture of its shell.
  // A single strong swing cannot bypass more than one such transition.
  function strike(s,m,damage){
    if(m.boss&&s.echo!==m.echo)return;
    const before=m.life;
    m.life-=damage;
    if(m.boss){
      const threshold=[21,14,7].find(n=>before>n&&m.life<=n);
      if(threshold){
        m.life=threshold;m.echo=!m.echo;m.cool=min(m.cool,.24);
        burst(s,m.x,m.y,'ring',m.echo?'#87eedf':'#ffc761',.66);
        s.events.push('reveal')
      }
    }
    if(m.stalker&&m.wind){m.wind=0;m.cool=1.2;s.events.push('counter')}
    m.hit=.24;s.events.push('steel');s.lock=.035;
    const d=sign(m.x-s.hero.x)||1;
    if(!m.boss)m.push=d*142;
    burst(s,m.x,m.y,'hit',m.boss?'#ffd069':'#f45845');
    if(m.life>0)return;
    if(!m.boss&&!m.stalker)s.killed.add(m.id);
    burst(s,m.x,m.y,'ring',m.boss?'#ffb746':'#9deace',.74);
    if(m.boss){
      s.found[4]=true;s.hp=hpMax(s);s.projectiles=[];s.events.push('win');s.pulse=.8;
      tell(s,'Немой звонарь пал. Удерживай прыжок для полёта.',6)
    }else if(m.stalker){
      s.trophies++;s.inv[3]+=3;s.inv[2]+=4;s.herbs++;s.events.push('treasure');
      tell(s,'Снят фонарь Ловчего · 4 жилы, 3 огня и трава',3)
    }else{
      s.inv[2]++;if(m.id%4===0)s.herbs++;
      s.events.push('gem');tell(s,m.id%4===0?'Жила и сердечная трава':'Жила +1',1)
    }
    s.events.push('save')
  }
  function shoot(s,x,y,dx,dy,speed,ally=false){
    const len=max(1,hypot(dx,dy));
    s.projectiles.push({x,y,vx:dx/len*speed,vy:dy/len*speed,t:ally?.56:2.55,ally})
  }
  function unobstructed(s,x,y,u,v){
    const n=Math.ceil(hypot(u-x,v-y)/8);
    for(let i=1;i<n;i++)if(wall(cell(s,floor((x+(u-x)*i/n)/T),floor((y+(v-y)*i/n)/T)),s.echo))return false;
    return true
  }
  function sword(s,press){
    const h=s.hero;
    if(press&&!h.dash&&!h.attackCD&&!h.hit){
      h.cut=h.link?(h.cut+1)%3:0;h.link=.84;h.attack=.304;h.attackCD=.36;h.landed=false;s.events.push('slice')
    }
    if(!h.attack||h.landed||h.attack>.191)return;
    h.landed=true;
    for(const a of s.enemies){
      const dx=a.x-h.x,dy=a.y-(h.y-20);
      if(a.life>0&&dx*h.dir>=-19&&abs(dx)<(a.boss?84:66)&&abs(dy)<(a.boss?55:41)
        &&unobstructed(s,h.x,h.y-18,a.x,a.y)){
        strike(s,a,1+Number(s.upgrades[2])+Number(h.cut===2))
      }
    }
    if(s.found[3])shoot(s,h.x,h.y-19,h.dir,0,350,true)
  }
  const bossReady=s=>s.found.slice(0,4).every(Boolean)&&!s.found[4];
  function wake(s){
    const h=s.hero;
    const spawn=(a,id,boss=false)=>{
      if(s.killed.has(id)||s.enemies.some(b=>b.id===id))return;
      const x=(a.x+.5)*T,y=a.y*T-(boss?71:5);
      if(abs(x-h.x)>455||abs(y-h.y)>310||wall(cell(s,floor(x/T),floor(y/T)),s.echo))return;
      s.enemies.push({id,x,y,homeX:x,homeY:y,kind:a.kind||0,boss,echo:false,life:boss?28:2+(a.kind===2?1:0),
        max:boss?28:2+(a.kind===2?1:0),hit:0,cool:boss?1.8:1,wind:0,dx:0,dy:0,push:0,lunge:0})
    };
    if(bossReady(s))spawn(s.vaults[4],-1,true);
    // The lantern hunter patrols only the dark surface. A lamp or the camp
    // prevents an ambush. Close the distance during the wind-up to interrupt.
    if(dark(s)&&s.t>=s.huntAt&&abs(yTile(h)-surface(s,xTile(h)))<5&&!atCamp(s,8)
      &&!s.enemies.some(a=>a.stalker)&&!s.marks.some(a=>abs(a.x-xTile(h))<7&&abs(a.y-yTile(h))<7)){
      let lamp=false;
      for(let x=xTile(h)-5;x<=xTile(h)+5;x++)for(let y=yTile(h)-4;y<=yTile(h)+4;y++)if(cell(s,x,y)===LAMP)lamp=true;
      if(!lamp){
        const x=clamp(xTile(h)+h.dir*11,3,W-4),y=min(yTile(h)-3,surface(s,x)-3);
        const count=s.enemies.length;
        spawn({x,y,kind:1},-2);
        if(s.enemies.length>count){
          Object.assign(s.enemies[count],{life:6,max:6,stalker:true,cool:1.55});
          s.huntAt=s.t+67;s.events.push('hunter');
          tell(s,'Ловчий рядом · сбей замах мечом',2.4)
        }
      }
    }
    for(const [i,a] of s.roosts.entries())if(abs(xTile(h)-a.x)<27)spawn(a,i)
  }
  function monsters(s){
    const h=s.hero;
    for(const m of s.enemies){
      if(m.life<=0)continue;
      m.hit=max(0,m.hit-dt);m.cool=max(0,m.cool-dt);
      const dx=h.x-m.x,dy=h.y-19-m.y,d=hypot(dx,dy),ang=s.t*2+m.id;
      if(m.stalker&&!dark(s)){m.life=0;burst(s,m.x,m.y,'ring','#ffa955');continue}
      const enraged=m.boss&&m.life<=14,alert=d<(m.boss?414:m.stalker?330:211)&&unobstructed(s,m.x,m.y,h.x,h.y-19);
      let vx=0,vy=0;
      if(m.lunge>0){
        m.lunge-=dt;vx=m.dx*269;vy=m.dy*269
      }else if(m.wind>0){
        m.wind-=dt;
        if(m.wind<=0){
          if(m.boss||m.kind===2){
            const spread=m.boss?(enraged?3:2):0;
            for(let i=-spread;i<=spread;i++){
              const a=i*.29;
              shoot(s,m.x,m.y,m.dx*cos(a)-m.dy*sin(a),m.dx*sin(a)+m.dy*cos(a),enraged?177:129)
            }
            s.events.push('wave')
          }else m.lunge=m.stalker?.61:.42;
          m.cool=m.boss?(enraged?.84:1.55):1.81
        }
      }else if(alert){
        if(!m.cool&&d<(m.boss?352:m.stalker?156:m.kind===2?192:121)){
          m.wind=m.boss?.71:.55;m.dx=dx/max(d,1);m.dy=dy/max(d,1);
          if(m.boss)s.events.push('omen')
        }
        const offset=m.boss?42:m.stalker?48:m.kind===2?85:24;
        vx=clamp((dx-sign(dx)*offset)*1.5,-71,71);
        vy=clamp((dy+(m.boss?-18:0)+sin(ang)*12)*2,-63,63)
      }else{
        vx=(m.homeX-m.x+cos(ang*.51)*22)*.9;vy=(m.homeY-m.y+sin(ang)*18)*1.3
      }
      const xx=m.x+(vx+m.push)*dt,yy=m.y+vy*dt;
      m.push*=.83;
      if(!wall(cell(s,floor(xx/T),floor(m.y/T)),s.echo))m.x=xx;
      if(!wall(cell(s,floor(m.x/T),floor(yy/T)),s.echo))m.y=yy;
      if(alert&&!m.wind&&d<(m.boss?34:m.stalker?28:20)&&!m.hit)hurt(s,sign(dx)||1,m.stalker&&m.lunge>0?2:1)
    }
    for(const a of s.projectiles){
      a.t-=dt;a.x+=dt*a.vx;a.y+=dt*a.vy;
      if(wall(cell(s,floor(a.x/T),floor(a.y/T)),s.echo)){a.t=0;continue}
      if(a.ally){
        const m=s.enemies.find(v=>v.life>0&&hypot(v.x-a.x,v.y-a.y)<(v.boss?31:20));
        if(m){strike(s,m,1);a.t=0}
      }else if(hypot(a.x-h.x,a.y-h.y+18)<15){hurt(s,sign(a.vx)||1);a.t=0}
    }
    s.enemies=s.enemies.filter(m=>m.life>0&&abs(h.x-m.x)<520&&abs(h.y-m.y)<380);
    s.projectiles=s.projectiles.filter(a=>a.t>0)
  }
  function find(s){
    const h=s.hero;
    const near=(a,r)=>hypot(a.x*T+T/2-h.x,a.y*T-h.y)<r;
    for(const [i,a] of s.marks.entries())if(near(a,44)&&s.checkpoint!==i){
      if(atCamp(s,2))continue;
      const asleep=a.voice!=null&&!s.lit.has(i);
      if(asleep&&!s.echo){
        if(!s.textT)tell(s,voices[a.voice][2]+' · позвони у алтаря',1.8);
        continue
      }
      s.checkpoint=i;s.lit.add(i);s.hp=hpMax(s);s.events.push('ignite','save');
      if(asleep){
        const gift=voices[a.voice];
        burst(s,a.x*T+9,a.y*T-52,'ring',gift[4],1.2);
        tell(s,gift[2]+' · '+gift[3],5)
      }else tell(s,'Переход открыт на карте')
    }
    for(const [i,a] of s.caches.entries())if(!s.opened.has(i)&&near(a,32)){
      s.opened.add(i);s.inv[1]+=5;s.inv[3]+=2;s.herbs++;s.inv[2]+=2;
      s.events.push('treasure','save');tell(s,'Тайник · дерево, свет, жилы и трава')
    }
    for(const [i,a] of s.vaults.entries())if(i<4&&!s.found[i]&&near(a,37)){
      s.found[i]=true;s.events.push('seal','save');s.hp=hpMax(s);
      burst(s,h.x,h.y-18,'ring','#ffd079',.9);
      tell(s,relics[i]+' · '+boons[i],4)
    }
    if(s.waypoint&&near(s.waypoint,32)){s.waypoint=null;if(s.textT<1)tell(s,'Метка достигнута');s.events.push('edit')}
    if(s.hp<hpMax(s)){
      let lamp=!!atCamp(s);
      for(let x=xTile(h)-2;x<=xTile(h)+2;x++)for(let y=yTile(h)-2;y<=yTile(h)+1;y++)
        if(cell(s,x,y)===LAMP)lamp=true;
      s.heal=lamp?s.heal+dt:0;
      if(s.heal>(tuned(s,3)?1.5:3)){s.hp++;s.heal=0;s.events.push('heal','save')}
    }
  }
  function tick(s,input={}){
    s.clock+=dt;s.textT=max(0,s.textT-dt);s.displayT=max(0,s.displayT-dt);
    s.pulse=max(0,s.pulse-dt);s.cool=max(0,s.cool-dt);s.editCD=max(0,s.editCD-dt);
    if(s.horn>0)s.horn-=dt;
    if(s.pick&&(s.pick.t-=dt)<=0)s.pick=null;
    s.fx=s.fx.filter(a=>(a.age+=dt)<a.life);
    if(s.respawn){
      s.respawn=max(0,s.respawn-dt);
      if(!s.respawn)safeBell(s,s.checkpoint);
      return
    }
    if(s.lock>0){s.lock-=dt;return}
    const h=s.hero;
    if(input.shift)toggle(s);
    if(input.heal)drink(s);
    if(input.dig)edit(s,input.dig.x,input.dig.y,input.dig.tool);
    if(input.x||input.jump||input.down||input.dash||input.attack||input.dig||input.shift)s.first=true;
    if(!s.first)return;
    s.t+=dt;
    for(const v of ['hit','land','shield','dash','dashCD','attack','attackCD','link'])h[v]=max(0,h[v]-dt);
    move(s,input);sword(s,input.attack);
    if(s.tip++%12===0){wake(s);discover(s)}
    monsters(s);
    if(!s.respawn)find(s);
    const id=region(s);
    if(id!==s.lastArea){
      s.lastArea=id;s.displayT=2.2;s.events.push('area')
    }
  }
  // Delta runs keep even long dig sessions independent of the two campaign saves.
  function save(s){
    const runs=[];
    for(const [i,a] of Array.from(s.changes).sort((a,b)=>a[0]-b[0])){
      const j=runs.length-3;
      if(j>=0&&runs[j]+runs[j+1]===i&&a===runs[j+2])runs[j+1]++;
      else runs.push(i,1,a)
    }
    const {seed,hp,herbs,echo,checkpoint,upgrades,inv,found,dead,waypoint}=s;
    return JSON.stringify({v:1,seed,hp,herbs,echo,checkpoint,upgrades,inv,found,dead,waypoint,
      camp:s.camp,clockOffset:s.clockOffset,huntAt:s.huntAt,trophies:s.trophies,
      edits:runs,lit:[...s.lit],opened:[...s.opened],chopped:[...s.chopped],killed:[...s.killed],
      seen:[...s.seen],x:s.hero.x,y:s.hero.y,t:s.t})
  }
  function read(data,seed=1){
    try{
      const r=JSON.parse(data);
      if(!r||r.v!==1||!Number.isInteger(r.seed)||!Array.isArray(r.edits)||r.edits.length%3)return create(seed);
      const s=create(r.seed);
      const num=(a,n)=>Number.isInteger(a)&&a>=0&&a<n;
      for(let j=0;j<r.edits.length;j+=3){
        const i=r.edits[j],n=r.edits[j+1],a=r.edits[j+2];
        if(!num(i,W*H)||!num(n,W*H)||n+i>W*H||![AIR,BRICK,BOARD,LAMP,ROPE].includes(a))continue;
        for(let k=i;k<i+n;k++){
          const x=k%W,y=floor(k/W);
          if(s.land[k]!==BASE&&!protectedCell(s,x,y)){s.land[k]=a;s.changes.set(k,a)}
        }
      }
      for(const [key,n] of [['lit',s.marks.length],['chopped',s.trees.length],['opened',s.caches.length],['seen',W*H/64],['killed',s.roosts.length]]){
        if(Array.isArray(r[key]))for(const i of r[key])if(num(i,n))s[key].add(i)
      }
      if(r.camp&&num(r.camp.x,W)&&num(r.camp.y,H)&&!campSite(s,r.camp.x,r.camp.y))s.camp=r.camp;
      if(s.lit.has(r.checkpoint)||r.checkpoint===-1&&s.camp)s.checkpoint=r.checkpoint;
      if(Number.isFinite(r.clockOffset))s.clockOffset=clamp(r.clockOffset,0,240);
      if(Number.isFinite(r.huntAt))s.huntAt=clamp(r.huntAt,0,1e8);
      if(num(r.trophies,1e6))s.trophies=r.trophies;
      if(Array.isArray(r.inv)&&r.inv.length===4&&r.inv.every(n=>num(n,10000000)))s.inv=r.inv;
      if(num(r.herbs,100000))s.herbs=r.herbs;
      if(num(r.dead,1000000))s.dead=r.dead;
      if(r.waypoint&&num(r.waypoint.x,W)&&num(r.waypoint.y,H))s.waypoint=r.waypoint;
      for(const key of ['upgrades','found'])s[key]=s[key].map((_,i)=>r[key]?.[i]===true);
      s.echo=r.echo===true;s.t=Number.isFinite(r.t)?clamp(r.t,0,1e8):0;
      if(r.hp>0&&Number.isFinite(r.x)&&Number.isFinite(r.y)&&r.x>=T&&r.x<=(W-1)*T&&r.y>=3*T&&r.y<=(H-2)*T&&isFree(s,r.x,r.y)){
        s.hero.x=r.x;s.hero.y=r.y;s.hp=num(r.hp,8)?min(r.hp,hpMax(s)):hpMax(s);
        if(!ground(s,xTile(s.hero),floor(r.y/T)))s.hero.stand=-1
      }else safeBell(s,s.checkpoint);
      s.hero.shield=1.4;s.lastArea=region(s);return s
    }catch{return create(seed)}
  }
  return {W,H,T,MID,HOME,dt,AIR,SOIL,ROCK,ORE,BRICK,BOARD,ECHO,VEIL,ROOT,BASE,LAMP,ROPE,
    names,relics,boons,goods,tools,voices,ways,tuned,recipes,time,daylight,dark,hour,rest,campSite,atCamp,markAt,routes,create,generate,read,save,tick,toggle,edit,target,craft,drink,cell,wall,
    ledge,region,skyType,noise,hpMax,idx,isFree,ground,safeBell,destination,discover,tell,bossReady}
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Hollows;
