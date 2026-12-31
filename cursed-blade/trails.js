/* Secret routes use the same feet coordinates as the main arena. The only
   mutable parts are in the save. The walk-through and campaign share the rules. */
const Trails=(()=>{
  'use strict';
  const size=1800,unit=size/627, clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi));
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const at=(x,y)=>({x:x*unit,y:y*unit});
  const exit=at(313,564),start=at(313,493);
  // One connected floor interval at each height, in source pixels (y, left, right).
  const routes=[
    {name:'Переулок звонаря',color:'#ffbd65',reward:'Сердце башни',bonus:'+12 здоровья каждому носителю',
      door:at(313,105),boxes:[[111,264,'barrel'],[442,388,'crate'],[262,475,'barrel']],
      walls:[[163,231,440],[200,232,452],[243,225,409],[281,188,362],[324,170,380],
        [382,176,410],[440,223,440],[488,249,407],[548,238,394],[579,233,401]],
      spots:[[263,463],[362,323],[239,227]],kind:'lamp',chest:at(330,181)},
    {name:'Ручей светляков',color:'#73ffe3',reward:'Крыло ручья',bonus:'Умение и рывок готовы на 10% быстрее',
      door:at(311,105),boxes:[[210,254,'crate'],[442,350,'barrel'],[351,450,'crate']],
      walls:[[140,218,402],[181,165,406],[224,157,423],[248,212,454],[285,313,452],
        [320,321,389],[347,275,371],[380,254,321],[412,220,317],[455,208,382],[505,245,391],[549,242,383],[579,248,367]],
      spots:[[347,451]],kind:'cage',chest:at(251,156)},
    {name:'Мост забвения',color:'#e4aeff',reward:'Сосуд памяти',bonus:'Ещё одна душа и четвёртая ячейка',
      door:at(83,303),boxes:[[206,195,'urn'],[416,272,'urn'],[356,451,'urn']],
      walls:[[113,171,492],[134,200,534],[167,277,496],[206,365,466],[235,311,440],
        [267,219,362],[300,181,300],[335,150,290],[363,193,330],[397,270,386],[438,284,430],
        [465,268,419],[500,237,381],[535,209,362],[579,195,350]],
      spots:[[377,448],[222,319],[408,194]],kind:'rune',chest:at(313,129)},
    {name:'Сокровищница',color:'#ffcd72',reward:'Оберег короны',bonus:'Переживи один смертельный удар',
      door:at(546,303),boxes:[[213,221,'urn'],[182,390,'crate'],[413,363,'urn']],
      walls:[[143,212,447],[175,245,490],[213,274,486],[252,275,448],[292,226,408],
        [329,172,349],[372,144,332],[416,166,382],[455,210,413],[498,248,412],[544,201,383],[579,181,375]],
      spots:[[366,483],[205,365],[415,238]],kind:'gold',chest:at(295,165)}
  ];
  for(const z of routes){
    z.objects=[{...z.door,i:0,kind:'boards'},...z.boxes.map(([x,y,kind],i)=>({...at(x,y),i:i+1,kind}))];
    z.nodes=z.spots.map(([x,y],i)=>({...at(x,y),kind:z.kind,i}))
  }
  const route=s=>routes[s.zone],state=s=>s.rooms[s.zone].path;
  const fresh=()=>({broken:0,lit:0,flight:0,claimed:false});
  const has=(s,id)=>s.rooms[id].path.claimed;
  const count=s=>s.rooms.filter(r=>r.path.claimed).length;
  const opened=s=>!!(state(s).broken&1);
  const capacity=s=>has(s,2)?4:3;
  const mapName=s=>s.side?route(s).name:null;
  function bounds(y,z){
    const row=routes[z].walls;
    const v=clamp(y/unit,row[0][0],row[row.length-1][0]);
    let j=1;while(row[j][0]<v)j++;
    const [y0,l,r]=row[j-1],[y1,a,b]=row[j],k=(v-y0)/(y1-y0);
    return {y:v*unit,l:(l+(a-l)*k)*unit,r:(r+(b-r)*k)*unit}
  }
  function move(h,dx,dy,z){
    const edge=bounds(h.y+dy,z),x=clamp(h.x+dx,edge.l,edge.r);
    // Keep speed along diagonal walls close to the actual stride length.
    const d=Math.hypot(dx,dy),k=Math.min(1,d/Math.max(.0001,Math.hypot(x-h.x,edge.y-h.y)));
    const b=bounds(h.y+(edge.y-h.y)*k,z);
    h.x=clamp(h.x+(x-h.x)*k,b.l,b.r);h.y=b.y
  }
  const flight=[[347,451],[281,409],[285,375],[353,323],[358,287],[265,224],[274,183],[251,156]].map(a=>at(...a));
  const end=flight.length-1;
  function guide(s){
    const p=state(s).flight,i=Math.min(end-1,Math.floor(p)),a=flight[i],b=flight[i+1];
    return {x:a.x+(b.x-a.x)*(p-i),y:a.y+(b.y-a.y)*(p-i)}
  }
  const lit=(s,i)=>!!(state(s).lit&(1<<i));
  const ready=s=>s.zone===1?state(s).flight>=end:state(s).lit===7;
  const done=s=>route(s).nodes.filter(a=>lit(s,a.i)).length;
  function targets(s){
    const r=route(s),p=state(s);
    if(!s.side)return r.objects.filter(a=>!(p.broken&(1<<a.i)));
    return r.kind==='gold'||r.kind==='cage'?r.nodes.filter(a=>!lit(s,a.i)):[]
  }
  function aim(s){
    if(!s.side)return {...route(s).door,title:opened(s)?'Проход':'Доски'};
    if(state(s).claimed)return {...exit,title:'Выход'};
    if(ready(s))return {...route(s).chest,title:'Сундук'};
    if(s.zone===1&&lit(s,0))return {...guide(s),title:'Светляк'};
    const nodes=route(s).nodes.filter(a=>!lit(s,a.i));
    const a=s.zone===2?nodes[0]:nodes.reduce((p,n)=>dist(p,s.hero)<dist(n,s.hero)?p:n);
    return {...a,title:['Фонарь','Клетка','Руна','Кувшин'][s.zone]}
  }
  function goal(s){
    if(!s.side)return opened(s)?state(s).claimed?'Тайник уже открыт':'Встань на люк, чтобы спуститься':'Разбей мечом доски со знаком луны';
    if(state(s).claimed)return 'Тайник открыт. Можно вернуться';
    if(ready(s))return 'Открой сундук на севере';
    const progress='  ·  '+done(s)+'/3';
    if(s.zone===1)return lit(s,0)?dist(guide(s),s.hero)>184?'Подойди к светляку, он ждёт':'Следуй за светляком':'Разбей клетку и выпусти светляка';
    return ['Подойди к каждому фонарю','','Наступи на светящуюся руну','Разбей золотые кувшины'][s.zone]+progress
  }
  function restore(s){
    s.side=s.side===true;s.ward=s.ward===true;s.pathHold=0;
    for(const [i,r] of s.rooms.entries()){
      const a=r.path||{},p=r.path=fresh();
      p.broken=(a.broken|0)&15;p.lit=(a.lit|0)&(i===1?1:7);
      if(i===1&&p.lit&&Number.isFinite(a.flight))p.flight=clamp(a.flight,0,end);
      p.claimed=a.claimed===true&&(i===1?p.flight===end:p.lit===7);
      if(p.claimed||p.lit)p.broken|=1
    }
    if(s.side){
      if(!opened(s))return false;
      const b=bounds(s.hero.y,s.zone);
      s.hero.x=clamp(s.hero.x,b.l,b.r);s.hero.y=b.y
    }
    return true
  }
  return {size,routes,route,state,start,exit,opened,capacity,has,count,mapName,fresh,restore,bounds,move,
    flight,end,guide,lit,ready,targets,aim,goal}
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Trails;
