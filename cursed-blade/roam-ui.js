/* Field kit. Coordinates in the survey and in-world targeting use the same
   tile convention, with the player standing on the first solid row. */
const RoamUI=(()=>{
  'use strict';
  const B=Hollows,{min,max,round}=Math,{type,stamp,plate,tool,cream,honey,print,paper}=Cut;
  const ice='#93ebd4',coral='#ff8969',night='#100e19',ash='#beb6b3';
  const icons=['pick','brick','board','torch','cord','plant','bell'];
  const heading=(t,x,y,size,c=cream,align='center',limit=W-2*pad)=>label(t,x,y,size,c,align,'head',limit);
  const px=s=>floor(s.hero.x/B.T),py=s=>round(s.hero.y/B.T);
  function distance(s,d){
    const dx=d.x-px(s),dy=d.y-py(s);
    return [dx&&abs(dx)+(dx>0?' вправо':' влево'),dy&&abs(dy)+(dy>0?' вниз':' вверх')].filter(Boolean).join(' · ')||'рядом'
  }
  function bar(id,title,cx,cy,w,h=47,red=false){
    const hot=button(id,title,cx-w/2,cy-h/2,w,h);
    plate(cx,cy,w-3,h-5,hot,red);type(title,cx,cy-1,portrait?12:14,red||hot?cream:honey,'center',w-25)
  }
  function padButton(id,text,x,y,icon,n,red=false){
    const hot=button(id,text,x-n/2,y-n/2,n,n)||A.crossHeld?.has(id);
    plate(x,y,n-5,n-6,hot,red);stamp(icon,x,y-1,(icon==='blade'?1.91:2.06)*n/55,'',id==='goL')
  }
  function hotbar(s){
    const t=A.touch,p=portrait;
    const bw=p?min((W-pad*2)/7,58):short?49:60;
    const cy=H-A.safe.b-(t?(p?121:short?38:55):short?51:65),a=W/2;
    const x0=a-3*bw,iconSize=p?1.67:short?1.7:2.13;
    const counts=[null,s.inv[0],s.inv[1],s.inv[3],s.inv[1],s.herbs,null];
    const c=s.echo?ice:honey;
    const titles=B.tools.concat(['Лечение','Звон клинка']);
    let hover=s.tool;
    for(let i=0;i<7;i++){
      const id=i===6?'ring':i===5?'heal':'kit'+i,x=x0+i*bw;
      const hot=button(id,titles[i],x-bw/2,cy-bw/2,bw,bw);
      if(hot)hover=i;
      const active=i===s.tool;
      const q=counts[i],grade=i===6&&s.echo?'ice':q===0?'dim':'';
      plate(x,cy,bw-4,bw-4,hot||active,active,i===6&&s.echo);
      stamp(icons[i],x,cy-(q===null?1:6),iconSize,grade);
      if(q!==null)type(q,x,cy+bw*.24,11,q?cream:coral,'center',bw-15);
      if(active){
        box(round(x-8),round(cy-bw/2+1),16,2,cream);
        stamp('shard',x,cy-bw/2,1.08)
      }
      if(!t)type(i===6?'Q':i===5?'H':i+1,x,cy+bw/2+11,11,i===6?ice:active?cream:ash,'center')
    }
    const y=cy-bw/2-19;
    const start=s.t<12&&!s.found[0]&&abs(px(s)-B.MID)<17&&py(s)<=B.HOME+3;
    const shrine=s.marks.slice(B.ways).find(a=>abs(a.x-px(s))<10&&abs(a.y-py(s))<9);
    const hint=shrine&&!B.tuned(s,shrine.voice)?(t?'Колокол · ':'Q · ')+B.voices[shrine.voice][2]:start&&!s.echo?(t?'Колокол справа откроет мост':'Q   ·   Позвони, чтобы проявить мост'):
      start&&s.echo?(t?'Прыжок и стрелка вниз на канате':'W и S   ·   Подъём и спуск по канату'):
      (!s.found[0]&&abs(px(s)-B.MID-15)<6&&abs(py(s)-79)<6&&!s.echo?(t?'Колокол откроет печать':'Q   ·   Пройди сквозь печать'):'');
    const guard=s.enemies.find(a=>a.boss&&abs(a.x-s.hero.x)<405&&abs(a.y-s.hero.y)<250);
    const ward=guard&&s.echo!==guard.echo?('Звонарь ушёл в '+(guard.echo?'Изнанку':'Явь')+' · '+(t?'позвони':'нажми Q')):'';
    const home=B.atCamp(s)?(t?'Отдых у огня · открой мастерскую':'B   ·   Отдых у огня'):'';
    const text=s.respawn?'Колокол зовёт тебя обратно':ward||(s.textT?s.notes:home||hint||titles[hover]);
    const width=min(W-2*pad,max(135,text.length*10+62));
    box(a-width/2,y-17,width,34,gradient(a-width/2,0,a+width/2,0,'#09081500','#090815eb','#090815ef','#090815eb','#09081500'));
    heading(text,a,y,p?19:short?19:22,ward?ice:s.textT?cream:hint?ice:c,'center',width-18);
    if(!t&&!p&&W-pad*2>7*bw+346){
      const limit=x0-bw/2-pad-16;
      type('A D  ·  Ходьба',pad,cy-12,12,cream,'left',limit);
      type('W S  ·  Вверх и вниз',pad,cy+13,11,ash,'left',limit);
      type('J  ·  Меч    Shift  ·  Рывок',W-pad,cy-12,12,cream,'right',limit);
      type('ЛКМ  ·  Инструмент',W-pad,cy+13,11,ash,'right',limit)
    }
    if(t){
      const n=p?min(56,(W-2*pad)/6):short?51:62;
      const left=pad+n/2,right=W-left,y=H-A.safe.b-(p?46:short?38:55);
      padButton('goL','Влево',left,y,'go',n);padButton('goR','Вправо',left+n,y,'go',n);
      padButton('sink','Спуск',left+n*2,y,'sink',n);
      padButton('chop','Меч',right,y,'blade',n,true);padButton('leap','Прыжок и подъём',right-n,y,'step',n);
      padButton('rush','Рывок',right-2*n,y,'rush',n)
    }
  }
  function hud(s){
    const p=portrait,t=A.touch,top=A.safe.t+(short?29:36),right=W-pad;
    box(0,0,W,top+90,gradient(0,0,0,top+90,'#080711ed','#08071191','#08071100'));
    const foot=A.safe.b+(t&&p?196:short?108:143);
    box(0,H-foot,W,foot,gradient(0,H-foot,0,H,'#08071100','#08071192','#080711f7'));
    const maxHP=B.hpMax(s),size=p?1.77:2.17;
    for(let i=0;i<maxHP;i++)stamp('heart',pad+(i+.5)*size*13,top-5,size,i<s.hp?'':'hollow');
    const strip=13*maxHP*size;
    box(pad+3,top+10,strip-6,4,'#221d28');
    box(pad+3,top+10,(strip-6)*(1-s.hero.dashCD/(s.found[1]?.39:.78)),3,s.hero.dashCD?'#776485':ice);
    const n=p?47:short?46:54;
    for(const [i,[id,text,ic,k]] of [['roamPause','Пауза','pause','Esc'],['workshop','Мастерская','hammer','B'],['worldMap','Карта мира','map','M']].entries()){
      const x=right-n*(i+.5);
      tool(id,text,x,top,ic,n);
      if(!t)type(k,x,top+n/2+9,11,ash,'center')
    }
    const goal=B.destination(s);
    const title=(s.echo?'Изнанка · ':'')+B.names[s.lastArea]+(s.lastArea<5||s.lastArea===8?' · '+B.hour(s):'');
    const areaX=p?pad:pad+strip+23;
    if(!p||s.displayT>0)heading(title,areaX,p?top+39:top-4,p?25:29,s.echo?ice:cream,'left',p?W-pad*2:W-2*pad-strip-3*n-36);
    const gy=top+(p&&s.displayT>0?69:short?32:40);
    stamp(s.waypoint?'mark':s.found[4]?'crown':'shard',pad+7,gy,1.62,s.waypoint?'ice':'');
    const d=goal?goal.name+'   ·   '+distance(s,goal):'Крылья звонаря   ·   Удерживай прыжок';
    label(d,pad+24,gy,p?15:17,goal?bone:ice,'left','text',p?W-2*pad-25:W-2*pad-3*n-60);
    if(A.roamSaved===false)label('Нет доступа к сохранению',pad,gy+20,15,coral);
    hotbar(s)
  }
  function layout(){
    const d=H-A.safe.b-A.safe.t;
    const w=min(W-2*pad,portrait?510:1000),h=min(d-12,portrait?780:665);
    const x=(W-w)/2,y=A.safe.t+(d-h)/2;
    return {x,y,w,h,cx:W/2,b:y+h,tight:h<540}
  }
  function headingRow(title,tag,l){
    const {x,y,w,tight}=l,yy=y+(tight?25:42);
    box(0,0,W,H,'#0c0914e6');
    heading(title,x+3,yy,tight?36:portrait?36:53,cream,'left',w-(portrait?62:295));
    if(!portrait)type(tag,x+w-68,yy,13,honey,'right',232);
    tool('roam','Вернуться в мир',x+w-24,yy,'back');
    Cut.quillon(x+1,yy+(tight?30:41),w-2,'#94644b')
  }

  // The wide strip is a complete geological survey. Its inset shows each
  // block individually. Lit stone, seams and caches require a nearby visit.
  let atlas,source,chart;
  function survey(s){
    if(source===s&&atlas&&!s.redraw)return atlas;
    source=s;s.redraw=false;atlas=paper(B.W,B.H);
    const m=atlas.getContext('2d'),img=m.getImageData(0,0,B.W,B.H);
    const palette=[0x675479,0x35646a,0x675464,0x814237,0x38556b,0x336368,0x65415d,0x833f3a,0x657480];
    for(let y=0,k=0;y<B.H;y++)for(let x=0;x<B.W;x++,k++){
      const a=s.land[k],v=s.seen.has((y>>3)*256+(x>>3));
      const sky=y<=s.sky[x];
      let c=a===B.BASE?0x92755f:B.wall(a,false)?palette[B.region(s,x,y)]:sky?0x293049:0x100f20;
      if(a===B.SOIL&&sky)c=0xcd9951;
      if(a===B.VEIL)c=0xac70cf;
      if(a===B.BRICK)c=0x9a8672;
      if(a===B.ECHO||a===B.ROOT)c=0x6cb6b3;
      if(v){
        if(a===B.ORE)c=0xff794d;
        if(a===B.BOARD||a===B.ROPE)c=0xbc874a;
        if(a===B.LAMP)c=0xffed90
      }
      const z=(v?1.52:sky?.92:.72)*(.9+.21*B.noise(x,y,13));
      img.data[k*4]=(c>>16)*z;
      img.data[k*4+1]=(c>>8&255)*z;
      img.data[k*4+2]=(c&255)*z;
      img.data[k*4+3]=255
    }
    m.putImageData(img,0,0);
    for(const [i,a] of s.caches.entries())if(!s.opened.has(i)&&s.seen.has((a.y>>3)*256+(a.x>>3))){
      m.fillStyle='#ffcd62';m.fillRect(a.x-1,a.y-2,3,2)
    }
    return atlas
  }
  function mapPane(s,p,local){
    const {x,y,w,h,u,v,d,e}=p;
    const pos=a=>[round(x+(a.x+.5-u)*w/d),round(y+(a.y-v)*h/e)];
    const visible=a=>a.x>=u&&a.y>=v&&a.x<u+d&&a.y<v+e;
    const hit=button(local?'survey':'globe',local?'Поставить отметку':'Выбрать участок',x,y,w,h);
    box(x-3,y-3,w+6,h+6,hit?honey:'#705448');box(x-2,y-2,w+4,h+4,night);
    g.save();g.imageSmoothingEnabled=false;
    g.drawImage(survey(s),u,v,d,e,x,y,w,h);
    if(!local){
      const r=chart.survey;
      const left=x+w*r.u/d,right=left+w*r.d/d,top=y+h*r.v/e,bt=top+h*r.e/e;
      for(const xn of [left,right])box(xn,top,1,bt-top,honey);
      for(const yy of [top,bt])box(left,yy,right-left,1,honey)
    }
    for(const [i,a] of s.marks.entries())if(visible(a)){
      const [x,y]=pos(a);
      if(a.voice!=null){
        const c=B.voices[a.voice][4];
        glow(x,y,16,c,.75);stamp('bind',x,y,local?1.7:.97,s.lit.has(i)?'dim':'')
      }else if(local||s.lit.has(i))stamp('bell',x,y-8,local?1.6:1,s.lit.has(i)?'':'dim');
      else box(x,y-4,2,4,ash)
    }
    if(s.camp&&visible(s.camp)){
      const [x,y]=pos(s.camp);stamp('torch',x,y-9,local?1.9:1)
    }
    for(const [i,a] of s.vaults.entries())if(visible(a)){
      const [x,y]=pos(a),size=local?1.9:portrait?.92:1.2;
      if(!s.found[i])glow(x,y-5,16,honey,.58);
      stamp(i===4?'crown':'shard',x,y-5,size,s.found[i]?'dim':'')
    }
    if(s.waypoint&&visible(s.waypoint))stamp('mark',...pos(s.waypoint),2,'ice');
    const hero={x:px(s),y:py(s)};
    if(visible(hero)){
      const [x,y]=pos(hero),k=local?5:3;
      glow(x,y,18,'#ff5538',.8);
      diamond(x,y,k+3,night);diamond(x,y,k+1,'#ff7450');diamond(x,y,k-1,'#fffada')
    }
    g.restore()
  }
  function mapClick(s,id,x,y){
    const p=chart?.[id];if(!p||!Number.isFinite(x)||!Number.isFinite(y))return;
    const u=clamp(floor(p.u+p.d*(x-p.x)/p.w),1,B.W-2),v=clamp(round(p.v+p.e*(y-p.y)/p.h),3,B.H-2);
    const d=a=>Math.hypot((a.x-u)*p.w/p.d,(a.y-v)*p.h/p.e);
    const spot=[...s.marks.slice(B.ways),...s.vaults].sort((a,b)=>d(a)-d(b))[0];
    const point=d(spot)<(id==='globe'?10:22)?{x:spot.x,y:spot.y}:{x:u,y:v};
    if(id==='globe')s.focus=point;
    else s.waypoint=point
  }
  function map(s,l){
    const {x,y,w,h,cx,b,tight}=l,p=portrait;
    headingRow('Край Немоты','2048 на 288 клеток',l);
    const top=y+(tight?74:109),footer=b-(tight?110:p?188:145);
    const gh=round(min(w*.152,(footer-top)*.34));
    const localY=top+gh+(tight?32:47),lh=footer-localY,d=p?108:238;
    const e=clamp(round(d*lh/w),50,B.H);
    const fx=s.focus?.x??px(s),fy=s.focus?.y??py(s);
    chart={globe:{x,y:top,w,h:gh,u:0,v:0,d:B.W,e:B.H},
      survey:{x,y:localY,w,h:lh,u:clamp(fx-d/2,0,B.W-d),v:clamp(fy-floor(e/2),0,B.H-e),d,e}};
    mapPane(s,chart.globe,false);
    const yy=(localY+top+gh)/2;
    label('Выбери участок вверху, поставь метку внизу',x,yy,p||tight?14:17,cream,'left','text',p?w:w*.67);
    if(!p)type('Тайники  '+s.opened.size+' / '+s.caches.length,x+w,yy,12,honey,'right',w*.3);
    mapPane(s,chart.survey,true);
    const info=footer+(tight?17:24),goal=B.destination(s);
    const note=goal?goal.name+'   ·   '+distance(s,goal):'Весь хор пробуждён';
    label(note,x,info,p?15:17,ice,'left','text',p?w:w*.52);
    const bells=B.routes(s);
    const n=s.travel??s.checkpoint,loc=B.markAt(s,n);
    const txt='Пути '+bells.length+'/'+(s.marks.length+Number(!!s.camp))+'   Реликвии '+s.found.slice(0,4).filter(Boolean).length+'/4   Голоса '+s.marks.slice(B.ways).filter(a=>B.tuned(s,a.voice)).length+'/6';
    type(txt,p?x:x+w,p?info+30:info,p?11:12,honey,p?'left':'right',p?w:w*.46);
    const row=b-(tight?32:p?40:46);
    const size=p?45:50,xx=p?x:x+w*.53,ww=x+w-xx;
    tool('prevBell','Предыдущий колокол',xx+size/2,row,'back',size);
    padButton('nextBell','Следующий колокол',xx+ww-size/2,row,'go',size);
    const title=n===-1?'В лагерь':n===0?'К истоку':loc.voice!=null?B.voices[loc.voice][2]:B.names[B.region(s,loc.x,loc.y-1)]+' '+(loc.x-B.MID>0?'+':'')+(loc.x-B.MID);
    bar('travel',title,xx+ww/2,row,ww-2*size,48,true);
    const rw=p?w:w*.49,r=p?row-56:row;
    bar('center','К герою',x+rw*.21,r,rw*.42-2);
    bar('clearMark','Снять метку',x+rw*.71,r,rw*.58-2)
  }
  function workshop(s,l){
    const {x,y,w,h,b,tight}=l,p=portrait;
    headingRow('Мастерская','Камень · дерево · жилы',l);
    const top=y+(tight?80:118),footer=b-(tight?44:p?100:75);
    for(let i=0;i<3;i++){
      const sx=x+w/3*i;
      stamp(['brick','board','shard'][i],sx+20,top,2);
      type(B.goods[i]+' '+s.inv[i],sx+43,top,p?11:14,cream,'left',w/3-48)
    }
    const start=top+(tight?23:42),gap=(footer-start)/B.recipes.length;
    for(const [i,recipe] of B.recipes.entries()){
      const sleep=i===4&&B.atCamp(s),yy=start+(i+.5)*gap;
      const [name,desc,cost]=sleep?['До рассвета','Силы и метка тайника',[0,0,0]]:recipe;
      const done=s.upgrades[i],ok=cost.every((n,i)=>s.inv[i]>=n);
      const hot=button('forge'+i,name,x,yy-gap/2,w,gap);
      const price=sleep?'У костра':cost.map((n,j)=>n?n+' '+['кам.','дер.','жил.'][j]:'').filter(Boolean).join('  ·  ');
      box(x,yy-gap/2,w,1,'#644637');
      if(hot)box(x,yy-gap/2+2,w,gap-4,'#42303a66');
      const sx=x+(p?50:77),n=p?w*.33:w*.235;
      stamp(['torch','pick','blade','plant','camp'][i],x+(p?21:34),yy,p||tight?2.54:3.3,done?'ice':'');
      heading(name,sx,yy-(p?24:tight?10:17),p?22:tight?24:32,cream,'left',p?w-n-54:w*.39);
      label(desc,sx,yy+(p?0:tight?14:17),p||tight?15:18,ash,'left','text',p?w-n-56:w*.37);
      label(price,p?sx:x+w-n-18,p?yy+25:yy,p?14:tight?15:18,ok||done?gold:coral,p?'left':'right','text',p?w-n-55:w*.26);
      plate(x+w-n/2,yy,n-4,min(gap-12,44),hot,ok&&!done,done);
      const verb=sleep?'Отдохнуть':i===4?(s.camp?'Перенести':'Поставить'):'Создать';
      type(done?'Готово':ok?verb:'Не хватает',x+w-n/2,yy-1,p?11:13,done?ice:ok?cream:ash,'center',n-16)
    }
    const line=footer+(tight?20:34);
    label('Светильники   '+s.inv[3]+'       Травы   '+s.herbs,x,line,16,honey,'left','text',p?w:w*.38);
    label(s.workText||(s.camp?'Возвращайся к костру через карту.':'Для лагеря нужен ровный пол в три клетки.'),p?x:x+w,p?line+30:line,16,ice,p?'left':'right','text',p?w:w*.58)
  }
  function pause(s,l){
    const {x,y,w,h,cx,b,tight}=l,p=portrait;
    headingRow('Край Немоты','Пауза',l);
    const start=y+(tight?80:118),bot=b-(p?190:tight?105:140);
    const tips=A.touch?[
      'Стрелка вверх прыгает и тянет по канату.',
      'Стрелка вниз спускает сквозь настил.',
      'Удерживай меч для серии ударов.',
      'Выбери кирку и коснись земли или ствола.',
      'Строй вплотную к скале или к постройке.',
      'Звон открывает мосты и лиловые печати.',
      'Четыре реликвии разбудят Звонаря внизу.'
    ]:[
      'A D   Ходьба       W   Прыжок и подъём по канату       S   Спуск',
      'J   Серия ударов       Shift   Рывок       H   Съесть траву',
      '1–5   Инструменты       ЛКМ   Копать, рубить или строить       ПКМ   Камень',
      'B   Мастерская       M   Карта и переходы между открытыми колоколами',
      'Q   Звон клинка. На Изнанке проступают мосты и тают лиловые печати.',
      'Четыре реликвии пробудят Звонаря. Ищи его под первым колоколом.'
    ];
    const step=(bot-start)/tips.length;
    for(const [i,t] of tips.entries())label(t,cx,start+(i+.45)*step,p||tight?16:21,i>=tips.length-2?ice:bone,'center','text',w-10);
    const note=A.roamSaved===false?'Сохранение недоступно':'Мир '+s.seed+'   ·   '+s.changes.size+' изменённых клеток';
    type(note,cx,bot+10,11,A.roamSaved===false?coral:honey,'center',w);
    const strip=p?w:w*.43,yy=b-(p?129:tight?27:44);
    const sx=p?x:x+w*.57;
    bar('sound',A.sound?'Звук вкл.':'Звук выкл.',sx+strip*.245,yy,strip*.48);
    bar('gore',A.blood?'Кровь вкл.':'Кровь выкл.',sx+strip*.755,yy,strip*.48);
    bar('chapters','Четыре главы',p?cx:x+w*.4,p?yy+53:yy,p?w:w*.26);
    bar('resumeWorld','В мир',p?cx:x+w*.12,p?yy+106:yy,p?w:w*.24,47,true)
  }
  function render(s){
    const w=clamp(round(W/H*324),282,656),h=round(w*H/W);
    print(Underworld.paint(s,w,h,A.touch),0,0,W,H);
    if(A.page==='roam')hud(s);
    else if(A.page==='worldMap')map(s,layout());
    else if(A.page==='workshop')workshop(s,layout());
    else pause(s,layout())
  }
  return {render,mapClick}
})();
