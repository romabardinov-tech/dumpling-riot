/* HUD and controls share the same logical coordinates as the canvas. */
const A={pixel:true,page:'home',s:null,back:'home',buttons:[],hot:'',press:'',slot:null,sound:true,
  effects:[],touch:false,stick:null,records:[],saved:false,safe:{t:0,b:0,l:0,r:0}};
const icons={
  audio:'M-12 -4 L-7 -4 L0 -10 L0 10 L-7 4 L-12 4Z M5 -6 Q12 0 5 6 M8 -10 Q19 0 8 10',
  quiet:'M-12 -4 L-7 -4 L0 -10 L0 10 L-7 4 L-12 4Z M5 -4 L13 4 M5 4 L13 -4',
  pause:'M-6 -9 L-6 9 M5 -9 L5 9',
  map:'M-12 -8 L-4 -11 L4 -8 L12 -11 L12 8 L4 11 L-4 8 L-12 11Z M-4 -11 L-4 8 M4 -8 L4 11',
  back:'M-10 0 L11 0 M-1 -9 L-10 0 L-1 9',
  crown:'M-14 -7 L-7 0 L0 -11 L7 0 L14 -7 L10 8 L-10 8Z M-10 12 L10 12',
  book:'M0 -7 Q-5 -12 -13 -10 L-13 8 Q-6 6 0 11 Q6 6 13 8 L13 -10 Q5 -12 0 -7 L0 11',
  blade:'M-11 12 L-3 4 M-11 0 L1 12 M-5 2 L7 -10 L13 -12 L11 -6 L-1 6Z',
  dodge:'M-14 -8 L-3 0 L-14 8 M-4 -8 L7 0 L-4 8 M5 -8 L16 0 L5 8',
  soul:'M0 -14 L10 -1 L0 13 L-10 -1Z M0 -5 L4 0 L0 5 L-4 0Z M-14 -9 Q-21 0 -14 9 M14 -9 Q21 0 14 9',
  star:'M0 -16 L4 -5 L14 -7 L7 1 L11 12 L0 6 L-11 12 L-7 1 L-14 -7 L-4 -5Z M0 -6 L4 1 L-4 1Z',
  skull:'M-6 10 L-6 5 Q-12 4 -11 -3 Q-9 -13 0 -12 Q9 -13 11 -3 Q12 4 6 5 L6 10Z M-6 -2 L-2 0 M6 -2 L2 0 M0 6 L0 10'
};
function icon(name,x,y,r=1,c=gold){
  g.save();g.translate(x,y);g.scale(r,r);g.lineJoin='round';g.lineCap='round';
  path(icons[name],null,c,name==='pause'?4:1.75);g.restore()
}
function button(id,title,x,y,w,h){
  A.buttons.push({id,title,x,y,w,h});
  return A.hot===id||A.press===id
}
function roundBtn(id,title,x,y,key=id){
  const hot=button(id,title,x-22,y-22,44,44);
  dot(x,y,20,hot?'#5c3229e8':'#101016dc',hot?bone:'#b8a17eae');
  icon(key,x,y,.81,hot?bone:gold)
}
function rule(x,y,w,c=gold){
  line(x-w/2,y,x-9,y,gradient(x-w/2,y,x,y,c+'00',c));
  line(x+9,y,x+w/2,y,gradient(x,y,x+w/2,y,c,c+'00'));
  diamond(x,y,5,c);diamond(x,y,8,null,c+'66')
}
function action(id,text,cx,cy,w=278,h=55,main=false){
  const x=cx-w/2,y=cy-h/2,hot=button(id,text,x,y,w,h),accent=hot?'#fff5cf':main?'#f0c482':'#b79a72';
  const fill=main?gradient(x,y,x,y+h,hot?'#e34236':'#ac262a',hot?'#ac191e':'#78141d','#4e0a13'):hot?'#42332bf2':'#14131bea';
  path(bevel(x,y,w,h,9),fill,accent,1.3);
  path(bevel(x+4,y+4,w-8,h-8,6),null,accent+'72');
  for(const side of [-1,1]){
    diamond(cx+side*(w/2-18),cy,3.8,accent);line(cx+side*(w/2-23),cy,cx+side*(w/2-33),cy,accent+'88')
  }
  label(text,cx,cy+1,clamp(h*.425,18,27),main?'#fff1d2':bone,'center','head',w-71)
}
function wrapText(text,x,y,w,fs=16,step=22,c=bone,align='center'){
  g.font=fs+'px Cabin, sans-serif';
  let row='';
  for(const part of text.split(' ')){
    const trial=row?row+' '+part:part;
    if(g.measureText(trial).width>w&&row){label(row,x,y,fs,c,align,'text',w);row=part;y+=step}
    else row=trial
  }
  if(row)label(row,x,y,fs,c,align,'text',w);
  return y
}
function pageBg(dim=false){
  box(0,0,W,H,'#0c0d13');
  if(portrait){
    const dh=H*.71;cover(art.cover,0,0,W,dh,.886,.5,1.01);
    box(0,0,W,dh,gradient(0,0,0,dh,'#0506114d','#0c0d1300','#0c0d1311','#0c0d13a1','#0c0d13'));
  }else{
    cover(art.cover,0,0,W,H,.81,.41,1.003);
    box(0,0,W,H,gradient(0,0,W*.74,0,'#0506106e','#08081180','#09091000'));
  }
  box(0,H*.76,W,H*.24,gradient(0,H*.76,0,H,'#07070d00','#07070d99'));
  dust(clock,true);
  if(dim)box(0,0,W,H,'#09080fe6')
}
function home(){
  pageBg();
  const x=portrait?W/2:Math.max(A.safe.l+204,Math.min(W*.267,430)),center=portrait?Math.min(H*.57,H-A.safe.b-(A.slot?296:249)):H*.413;
  const maxW=portrait?Math.min(W-29,441):Math.min(W*.46,H*.94);
  const ts=portrait?Math.min(83,maxW*.186):Math.min(maxW*.158,H*.128);
  const ty=center-ts*.43;
  g.save();g.shadowBlur=13;g.shadowColor='#080509';
  rule(x,ty-ts*.85,maxW*.62,'#cc9f62');
  const cream=gradient(x,ty-ts*.44,x,ty+ts*.43,'#fffde9','#ffefd3','#bda983');
  label('ПРОКЛЯТЫЙ',x,ty,ts,cream,'center','head',maxW);
  const by=ty+ts*.98;
  label('КЛИНОК',x,by,ts*1.14,gradient(x,by-ts*.44,x,by+ts*.48,'#fff9e0','#ffd798','#b78a54'),'center','head',maxW*.95);
  g.restore();
  const y=by+ts*.84;
  label('Тело смертно. Меч выбирает следующего.',x,y,portrait?15:short?14:18,'#e1d4c3','center','text',maxW*.96);
  const bw=Math.min(306,maxW*.81),bh=short?47:portrait?56:59;
  const by1=Math.min(y+(short?49:portrait?65:76),H-A.safe.b-(A.slot?(short?102:125):93));
  action('start',A.slot?'Продолжить':'Пробудить клинок',x,by1,bw,bh,true);
  const linkY=by1+bh*.5+(short?25:33);
  for(const [id,name,ic,side] of [['help','Правила','book',-1],['cast','Носители','crown',1]]){
    const bx=x+side*bw*.252,hot=button(id,name,bx-bw*.242,linkY-22,bw*.484,44);
    icon(ic,bx-43,linkY,.7,hot?bone:gold);
    label(name,bx+10,linkY,15,hot?'#fff3d4':'#e0cba6','center','text',bw*.33)
  }
  line(x,linkY-8,x,linkY+8,'#826845');
  if(A.slot){
    const yy=linkY+(short?36:43);
    const hover=button('fresh','Начать заново',x-92,yy-18,184,36);
    label('Начать заново',x,yy,14,hover?bone:muted,'center')
  }
  mapChip('tour','Прогулка',pad+61,A.safe.t+34,122,'map');
  mapChip('crossGo','Вид сбоку',pad+(portrait?61:192),A.safe.t+(portrait?83:34),122,'dodge');
  Reel.link(W-pad-117,A.safe.t+34);
  roundBtn('sound','Звук',W-pad-20,A.safe.t+34,A.sound?'audio':'quiet');
  if(!portrait&&!(short&&A.slot)){
    const left=pad+10,bot=H-A.safe.b-26;
    spaced('I  /  БАГРОВЫЙ ВЕНЕЦ',left,bot,11,'#ccad7e',1.45);
    spaced('КОНЦОВКИ  '+A.records.length+' / 3',W-left,bot,11,'#ccad7e',1.35,'right')
  }else if(!A.slot&&linkY<H-A.safe.b-60)spaced('КОНЦОВКИ  '+A.records.length+' / 3',W/2,H-A.safe.b-27,11,'#ccad7e',1.5,'center')
}
function heading(t,y,fs=42){
  label(t,W/2,y,fs,bone,'center','head',W-pad*2-5);
  rule(W/2,y+fs*.76,Math.min(W*.72,428))
}
function backBtn(){roundBtn('back','Назад',pad+18,A.safe.t+32)}
function manual(){
  pageBg(true);backBtn();
  const top=A.safe.t+(short?38:portrait?69:84),cw=Math.min(632,W-pad*2-14),x=(W-cw)/2;
  heading('Закон клинка',top,short?34:42);
  const tips=[
    ['blade','Сражайся',A.touch?'Левым пальцем двигайся. Удерживай меч для атак по ближайшей цели.':'WASD или стрелки для движения. Удерживай пробел или левую кнопку мыши для ударов.'],
    ['soul','Отдай тело','Рядом с целью нажми '+(A.touch?'«Душа»':'E')+'. Смерть тоже передаёт меч. Нужна живая цель и одна душа. Два убийства вернут душу.'],
    ['dodge','Уклоняйся',A.touch?'Стрелки дают быстрый рывок. Звезда активирует умение тела.':'Shift даёт быстрый рывок. Q активирует умение носителя. M открывает карту.'],
    ['map','Сними печати','В роще и склепе одолей стражей. Чтобы получить их тела, снизь здоровье до 50%. Задержись в круге для перехода.'],
    ['crown','Свергни короля','При 35% здоровья король уязвим для захвата. Передай ему меч или отпусти удар и нажми снова.']
  ];
  let yy=top+(short?51:63);
  const dh=Math.min(100,(H-yy-A.safe.b-(short?53:78))/tips.length);
  for(const [ic,t,d] of tips){
    icon(ic,x+17,yy+11,.95,gold);label(t,x+50,yy,short?20:22,gold,'left','head');
    wrapText(d,x+50,yy+(short?19:24),cw-53,short?13.5:portrait?14:16,short?16:portrait?18:22,'#eee4d8','left');yy+=dh
  }
  action('backBottom','Понятно',W/2,H-A.safe.b-(short?29:44),226,short?42:49,true)
}
function castPage(){
  pageBg(true);backBtn();Reel.link(W-pad-63,A.safe.t+31);
  const top=A.safe.t+(short?36:portrait?68:75);
  heading('Носители',top,short?33:43);
  const dw=Math.min(W-pad*2,880)/3,dh=Math.min(172,(H-top-A.safe.b-(short?112:172))/3);
  const ry=top+(short?55:78);
  roles.forEach((r,i)=>{
    const x=W/2+(i%3-1)*dw,y=ry+floor(i/3)*dh;
    const active=A.selected===i;
    const hover=button('role'+i,r.name,x-dw*.48,y-8,dw*.96,dh-3);
    const rad=Math.min(portrait?40:48,dh*.305);
    if(active||hover)path(bevel(x-dw*.48,y-6,dw*.96,dh-5,8),'#c9a27514',active?gold:'#8f7561');
    badge(i,x,y+rad+1,rad,active?gold:r.color);
    label(r.name,x,y+rad*2+21,short?16:portrait?19:23,active?gold:bone,'center','head',dw-12)
  });
  const a=roles[A.selected||0],y=ry+dh*3+(short?6:23);
  label(a.skill+'  ·  '+a.hp+' ОЗ',W/2,y,short?18:24,gold,'center','head');
  wrapText(a.info,W/2,y+(short?22:31),Math.min(640,W-38),short?14:16,20,muted)
}
function directions(s){
  const h=s.hero,px=(h.x-cam.x)*zoom,py=(h.y-cam.y)*zoom;
  const top=A.safe.t+(portrait?218:short?129:142),bottom=H-A.safe.b-(portrait?238:short?121:136);
  const points=Blade.gates(s).filter(d=>!d.locked).map(d=>({...d,kind:'door',title:['Назад','Роща','Склеп','Трон'][d.id]}));
  const boss=Blade.enemies(s).find(e=>e.rank);
  if(boss)points.push({...boss,kind:'mark',title:boss.rank===2?'Король':'Страж'});
  if(!Trails.state(s).claimed&&(s.visit||s.side||Trails.opened(s)))points.push({...Trails.aim(s),kind:'trail'});
  if(!s.side&&s.kingTaken&&!Blade.enemies(s).length&&s.zone===3)points.push({...Blade.throne,kind:'door',title:'Трон'});
  for(const d of points){
    const tx=(d.x-cam.x)*zoom,ty=(d.y-cam.y)*zoom;
    if(d.kind==='door'?ty>157+A.safe.t&&ty<H-146-A.safe.b&&tx>95&&tx<W-95:tx>50&&tx<W-50&&ty>top&&ty<bottom+28)continue;
    if(d.kind==='trail'&&dist(h,d)<166)continue;
    const a=angle(h,d),mx=clamp(tx,pad+36,W-pad-36);
    const avoidButtons=A.touch&&!portrait&&mx>W-pad-214;
    const my=clamp(ty,top,avoidButtons?Math.min(bottom,H-A.safe.b-227):bottom);
    if(Math.hypot(mx-px,my-py)<48)continue;
    const c=d.kind==='mark'?red:d.kind==='trail'?'#95fff4':gold;
    g.save();g.translate(mx,my);
    path(bevel(-37,-12,74,25,4),'#0a080fe8',c+'82');
    label(d.title,0,0,13,c,'center');g.rotate(a);
    const w=17+24*abs(cos(a));g.translate(w,0);path('M6 0 L-3 -5 L-1 0 L-3 5Z',c);
    g.restore()
  }
}
function controls(s){
  const by=H-A.safe.b,compact=portrait||short,bx=W-pad-6;
  const link=s.spirits>0&&Blade.target(s),r=roles[s.hero.k];
  const stickX=A.safe.l+(portrait?75:short?86:111),stickY=by-(short?78:94);
  if(A.touch){
    const base=A.stick||{x:stickX,y:stickY,dx:0,dy:0};
    dot(base.x,base.y,51,'#0b0d17a6','#faf0cb6e',1.5);dot(base.x,base.y,43,null,'#ebc8925d');
    for(let i=0;i<4;i++){const a=i*PI/2;diamond(base.x+cos(a)*42,base.y+sin(a)*42,3,'#e7d5aeaa')}
    dot(base.x+base.dx*32,base.y+base.dy*32,21,'#aa87536b','#f2d89e',1.2)
  }else{
    const x=pad+4,bot=by-44;
    for(const [i,t] of ['A','S','D','W'].entries()){
      const px=x+(i===3?1:i)*31,py=bot-(i===3?31:0);
      path(bevel(px,py-13,26,26,4),'#111018d6','#b79b70bc');
      label(t,px+13,py,13,bone,'center','mono')
    }
    label('Движение',x+103,bot-14,15,muted);
    label(s.visit?'1–4  ·  Локации':'M  ·  Карта',x+103,bot+8,12,gold)
  }
  function orb(id,x,y,rad,ic,text,key,t,cd,c=gold,enabled=true){
    const title=[text,key].join(' ');
    const hot=button(id,title,x-rad-4,y-rad-4,rad*2+8,rad*2+8);
    const active=hot&&enabled&&t<=0;
    g.save();
    if(!enabled)g.globalAlpha=.6;
    if(id==='take'&&link)glow(x,y,rad*1.75,'#7bf9ea',.67);
    dot(x,y,rad+2,'#0c0a10e8','#241c19',2);
    dot(x,y,rad,active?'#785832':id==='attack'?gradient(x,y-rad,x,y+rad,'#812631','#410f19'):'#15131de3',active?bone:c,1.5);
    dot(x,y,rad-4,null,c+'68');
    if(t>0){arc(x,y,rad-3,1-t/cd,c,3);label(t.toFixed(1),x,y,14,bone,'center','mono')}
    else icon(ic,x,y,rad/24,c);
    if(!A.touch){
      const kw=key.length>1?62:28;path(bevel(x-kw/2,y+rad-12,kw,21,3),'#151017',c+'bb');label(key,x,y+rad-1,12,bone,'center','text')
    }
    g.shadowColor='#030307';g.shadowBlur=5;
    label(text,x,y+rad+(A.touch?14:22),id==='attack'&&!A.touch?13:12.5,bone,'center','text',portrait?62:93);
    g.restore()
  }
  if(s.visit||s.side){
    const y=by-(short?68:77);
    if(s.side&&Trails.state(s).claimed)orb('shortcut',bx-44,y-94,29,'map','Обратно','E',0,1,'#93ffdc');
    orb('dash',bx-139,y+4,30,'dodge','Рывок','Shift',s.dashCD,1.45*Blade.energy(s));
    orb('attack',bx-44,y,39,'blade','Удар','Пробел',0,1,'#ffcb94');
    return
  }
  if(A.touch){
    const x=bx-46,y=by-(short?68:77);
    orb('attack',x,y,40,'blade','Удар','',0,1,'#ffcb94');
    orb('skill',x-90,y+6,30,'star','Умение','',s.skillCD,r.cool*Blade.energy(s),r.color);
    orb('dash',x+5,y-94,28,'dodge','Рывок','',s.dashCD,1.45*Blade.energy(s));
    orb('take',x-79,y-88,28,'soul','Душа','',0,1,'#99f5ed',!!link)
  }else{
    const y=by-73;
    orb('take',bx-322,y,30,'soul','Передать','E',0,1,'#99f5ed',!!link);
    orb('skill',bx-221,y,30,'star',r.skill,'Q',s.skillCD,r.cool*Blade.energy(s),r.color);
    orb('dash',bx-129,y,30,'dodge','Рывок','Shift',s.dashCD,1.45*Blade.energy(s));
    orb('attack',bx-38,y-4,39,'blade','Удар','Пробел',0,1,'#ffcf91')
  }
}
function hud(s){
  const h=s.hero,r=roles[h.k],top=A.safe.t;
  box(0,0,W,top+146,gradient(0,0,0,top+146,'#080810f2','#08081094','#08081000'));
  box(0,H-148,W,148,gradient(0,H-148,0,H,'#08081000','#080810aa'));
  const x=pad+(portrait?24:35),y=top+(portrait?46:57),rad=portrait?26:short?27:33;
  const xx=x+rad+11,bw=portrait?Math.min(W-xx-121,174):short?172:216;
  badge(h.k,x,y,rad);
  label(r.name,xx,y-19,portrait?21:24,bone,'left','head',bw-68);
  label(h.hp+' / '+h.maxHp,xx+bw,y-18,12,muted,'right','mono');
  path(bevel(xx,y-4,bw,10,3),'#24191c','#c2986b',1);
  if(h.hp>0)box(xx+2,y-2,(bw-4)*h.hp/h.maxHp,6,gradient(xx,y-2,xx,y+4,'#ff7365','#9d1928'));
  for(let i=0;i<Trails.capacity(s);i++)diamond(xx+7+i*18,y+21,6.6,i<s.spirits?'#7ce4d9':'#101015',i<s.spirits?'#eafff8':'#a78862');
  if(!short)label('Души',xx+Trails.capacity(s)*18+9,y+21,12.5,'#c7e6df');
  if(!portrait)label('Печати  '+s.seals.length+'/2',xx+bw,y+21,13,gold,'right');
  const cx=portrait?W*.5:W*.55,cy=top+(portrait?99:short?29:38);
  label(Trails.mapName(s)||zones[s.zone].name,cx,cy,portrait?23:short?25:31,gold,'center','head',portrait?W-30:W*.36);
  label(Blade.objective(s)+(portrait&&!s.side?'  ·  '+s.seals.length+'/2':''),cx,cy+(portrait?24:27),portrait||short?14:16,bone,'center','text',portrait?W-26:W*.37);
  roundBtn('map','Карта',W-pad-71,top+40);
  roundBtn('pause','Пауза',W-pad-19,top+40);
  directions(s);controls(s);
  const grip=s.spirits>0&&Blade.target(s);
  const trailHint=Blade.hint(s);
  const hint=s.state==='taking'?'Клинок ищет нового хозяина…':
    trailHint?trailHint:s.gateHold?'Переход…':s.comboLock&&grip&&grip.rank?
    (A.touch?'«Душа»':'E')+' заберёт тело. Для добивания отпусти удар и нажми снова.':
    s.comboLock?'Отпусти удар. Нажми снова, чтобы добить.':
    grip&&(!s.noticeT||s.time<6)?(A.touch?'Душа':'E')+'  ·  '+roles[grip.k].name+'  ·  '+roles[grip.k].skill:
    s.noticeT?s.notice:'';
  if(hint){
    const maxW=portrait?W-34:Math.min(W*.68,643),fs=portrait?14:short?14:16;
    const y=portrait?A.safe.t+169:short?A.safe.t+96:A.safe.t+113;
    g.font=fs+'px Cabin, sans-serif';
    const ww=Math.min(g.measureText(hint).width+44,maxW);
    const two=portrait&&g.measureText(hint).width>ww-20;
    path(bevel((W-ww)/2,y-(two?27:19),ww,two?54:38,7),'#0e0b13de','#b68e627d');
    if(two)wrapText(hint,W/2,y-10,ww-17,fs,19,bone);
    else label(hint,W/2,y,fs,grip?'#aff7ef':bone,'center','text',ww-22)
  }
}
function pausePage(s){
  const h=s.hero,r=roles[h.k];
  const y=H*.5+(A.safe.t-A.safe.b)*.5;
  box(0,0,W,H,'#080810db');
  const cx=W*.5;
  if(!short)badge(h.k,cx,y-209,48);
  heading('Пауза',y-(short?156:122),short?38:46);
  label(r.name+'  ·  '+r.skill,cx,y-(short?104:54),23,gold,'center','head');
  wrapText(r.info,cx,y-(short?76:24),Math.min(520,W-56),15,21,bone);
  action('resume','Продолжить',cx,y+(short?-16:56),278,short?43:53,true);
  action('help','Правила',cx,y+(short?38:121),278,short?43:50);
  action('home','В меню',cx,y+(short?92:183),278,short?43:50);
  label(A.saved?'Забег сохранён':'Сохранение доступно в этой вкладке',cx,y+(short?142:241),13,muted,'center');
  roundBtn('sound','Звук',W-pad-20,A.safe.t+34,A.sound?'audio':'quiet');
  displayChip(pad+66,A.safe.t+34)
}
function mapChip(id,title,x,y,w,ic,hot=false){
  const light=button(id,title,x-w/2,y-21,w,42);
  path(bevel(x-w/2,y-19,w,38,5),hot?'#742329e6':light?'#463830':'#0e0a16e6',light?bone:'#b89463',1);
  if(ic)icon(ic,x-w/2+21,y,.72,gold);
  label(title,x+(ic?13:0),y,14,bone,'center','text',w-(ic?42:12))
}
function displayChip(x,y){
  mapChip('pixel',A.pixel?'Пиксели вкл.':'Пиксели выкл.',x,y,132,null,A.pixel)
}
function strollHud(s,full){
  const cx=W*.5,bot=H-A.safe.b,top=A.safe.t;
  const nameY=top+(portrait?93:short?34:42),gap=portrait?138:short?154:180;
  const span=portrait?102:60;
  box(0,0,W,top+span+54,gradient(0,0,0,top+span+54,'#050611fc','#07071bb3','#06061100'));
  box(0,bot-172,W,172+A.safe.b,gradient(0,bot-172,0,H,'#0a091400','#080812c4'));
  backBtn();
  const barY=top+33;
  displayChip(W-pad-66,barY);
  if(portrait)mapChip('view',full?'К герою':'Вся карта',pad+113,barY,115,'map');
  else mapChip('view',full?'К герою':'Вся карта',pad+133,barY,135,'map');
  const title=Trails.mapName(s)||zones[s.zone].name;
  g.save();g.shadowColor='#080812';g.shadowBlur=6;
  label(title,cx,nameY,portrait||short?26:34,bone,'center','head',gap*2-61);
  g.restore();
  for(let i=0;i<4;i++)diamond(cx+(i-1.5)*15,nameY+(short?23:27),i===s.zone?4:2.7,i===s.zone?gold:'#846959','#eac98e',.7);
  for(const dir of [-1,1]){
    const x=cx+gap*dir;
    const hot=button(dir===-1?'prevMap':'nextMap',dir===-1?'Предыдущая локация':'Следующая локация',x-24,nameY-24,48,48);
    dot(x,nameY,19,hot?'#633020':'#0b0b16d9',gold+'ab');
    g.save();g.translate(x,nameY);g.scale(dir,1);
    path('M-3 -7 L4 0 L-3 7',null,gold,2);g.restore()
  }
  if(full){
    const start=top+(portrait?141:short?68:91);
    const d=Math.min(W-pad*2,bot-start-(short?60:portrait?124:111),861);
    const x=cx-d*.5,y=start+(bot-start-d-(short?60:portrait?124:111))*.5;
    path(bevel(x-6,y-6,d+12,d+12,9),'#120e17','#b39260',1);
    g.save();g.imageSmoothingEnabled=!A.pixel;
    g.drawImage(Lands.paint(s,A.effects,clock),x,y,d,d);g.restore();
    trailMap(s,x,y,d);
    const px=x+d*s.hero.x/Blade.SIZE,py=y+d*s.hero.y/Blade.SIZE;
    dot(px,py,9+sin(clock*3)*1.5,'#050510bc',gold,1.5);diamond(px,py,4,'#ffffc8');
    label(Trails.goal(s),cx,y+d+25,short?14:15,bone,'center','text',W-2*pad-12);
    if(!short)mapChip('walk','Продолжить прогулку',cx,bot-36,202,null,true)
  }else{
    directions(s);controls(s);
    const y=bot-(portrait?(s.side&&Trails.state(s).claimed?246:174):short?41:53);
    const hint=s.pathHold?'Переход…':s.side&&s.noticeT?Trails.route(s).bonus:Trails.goal(s);
    const w=portrait?W-32:Math.min(460,W-pad*2-460);
    path(bevel(cx-w/2,y-31,w,59,6),'#0a0a18de','#997852b3');
    label((s.side&&s.noticeT?Trails.route(s).reward:'Прогулка')+'   ·   Тайники  '+Trails.count(s)+'/4',cx,y-14,13,gold,'center');
    label(hint,cx,y+9,15,bone,'center','text',w-18)
  }
}
function trailMap(s,x,y,d){
  const r=Trails.route(s),a=Trails.aim(s),c='#9affef';
  const mark=(a,c,title)=>{
    const u=x+d*a.x/Blade.SIZE,v=y+d*a.y/Blade.SIZE;
    dot(u,v,10,'#090819',c,1.3);
    dot(u,v,5,c);dot(u+2,v-2,4.7,'#090819');
    const tx=clamp(u+(u>x+d*.67?-52:52),x+38,x+d-38);
    const ty=v+(abs(tx-x-d*s.hero.x/Blade.SIZE)<44&&abs(v-y-d*s.hero.y/Blade.SIZE)<22?(v<y+d/2?25:-25):0);
    path(bevel(tx-37,ty-10,74,21,4),'#090818eb',c+'8b');
    label(title,tx,ty,13,c,'center','text',69)
  };
  if(s.side){
    if(!Trails.state(s).claimed)mark(Trails.exit,gold,'Назад');
    for(const node of r.nodes){
      if(a.i===node.i||Trails.lit(s,node.i))continue;
      diamond(x+d*node.x/Blade.SIZE,y+d*node.y/Blade.SIZE,5,'#090819',r.color,1.5)
    }
  }
  mark(a,Trails.state(s).claimed?gold:c,a.title)
}
function tourMap(s){
  const l=Lands.paint(s,A.effects,clock);
  const w=Math.max(W,H)*1.12;
  box(0,0,W,H,'#090810');g.save();g.globalAlpha=.33;
  g.drawImage(l,(W-w)*.5,(H-w)*.5,w,w);g.restore();
  box(0,0,W,H,'#0a061466');strollHud(s,true)
}
function fieldMap(s){
  const layer=Lands.paint(s,A.effects,clock);
  const c=W*.5,bot=H-A.safe.b,top=A.safe.t;
  box(0,0,W,H,'#0d0a15');
  const w=Math.max(W,H)*1.13;
  g.save();g.globalAlpha=.16;g.drawImage(layer,c-w*.5,(H-w)*.5,w,w);g.restore();
  box(0,0,W,H,gradient(0,0,0,H,'#090815b0','#09081033','#080711dd'));
  backBtn();roundBtn('resume','Вернуться в бой',W-pad-20,top+32,'blade');
  const start=top+(short?61:portrait?93:84),space=bot-start-(short?49:portrait?139:114);
  const d=Math.min(W-pad*2,space,879),x=c-d/2,y=start+(space-d)*.5;
  label(Trails.mapName(s)||zones[s.zone].name,c,top+(short?28:40),short?26:portrait?28:36,bone,'center','head',W-pad*2-104);
  path(bevel(x-6,y-6,d+12,d+12,9),'#120e17','#b39260',1);
  g.save();g.imageSmoothingEnabled=!A.pixel;
  g.drawImage(layer,x,y,d,d);g.restore();
  const here='#ffe49c',gate='#8affeb',locked='#bebac7',foe='#ff5356';
  const ax=a=>x+d*a.x/Blade.SIZE,ay=a=>y+d*a.y/Blade.SIZE;
  trailMap(s,x,y,d);
  for(const door of Blade.gates(s)){
    const px=ax(door),py=ay(door),tint=door.locked?locked:gate;
    const k=door.id,name=['Развилка','Роща','Склеп','Трон'][k];
    const side=abs(door.x-Blade.center.x)>abs(door.y-Blade.center.y);
    const tx=px+(side?(door.x>Blade.center.x?-50:50):0),ty=py+(side?0:door.y>Blade.center.y?-23:23);
    path(bevel(tx-35,ty-10,70,21,4),'#090818eb',tint+'a3');
    label(name,tx,ty,13,tint,'center','text',65);
    diamond(px,py,12,'#100d1c',tint,1.7);
    if(door.locked){box(px-4,py-1,8,6,locked);arc(px,py-1,3,.5,locked,1.5,PI)}
    else diamond(px,py,5,gate)
  }
  for(const e of Blade.enemies(s)){
    if(!e.awake&&!e.rank)continue;
    const px=ax(e),py=ay(e);
    dot(px,py,e.rank?10:4,'#200c19',foe,1.7);
    if(e.rank)icon('crown',px,py,.49,foe)
  }
  if(!s.side&&s.kingTaken&&!Blade.enemies(s).length&&s.zone===3)icon('crown',c,y+d*.2,.78,here);
  const a=ax(s.hero),b=ay(s.hero);
  dot(a,b,10+1.6*sin(clock*4),'#100d1cea',here,1.5);diamond(a,b,5.6,here);
  const gy=y+d+(short?25:32),pitch=Math.min((W-2*pad)/4,117);
  if(s.side)label(Trails.goal(s),c,gy,15,bone,'center','text',W-pad*2);
  else for(const [j,[txt,col]] of [['Ты',here],['Враг',foe],['Проход',gate],['Закрыто',locked]].entries()){
    const px=c+(j-1.5)*pitch;
    if(j===1)dot(px-31,gy,4,'#200c19',col,1.5);
    else diamond(px-31,gy,5,col);
    label(txt,px+9,gy,14,col,'center','text',pitch-26)
  }
  if(!short)mapChip('resumeBottom','Вернуться в бой',c,bot-34,206,'blade',true)
}
function mapPage(s){
  pageBg(true);backBtn();
  mapChip('local','Где я?',W-pad-52,A.safe.t+32,104,'map');
  const cy=H*.5+(A.safe.t-A.safe.b)*.5,hh=short?87:portrait?115:144;
  const dx=portrait?W*.224:142,dy=hh*.65,w=dx*1.72;
  heading('Земли венца',cy-hh*1.31-(short?53:77),short?34:42);
  const c=cy-(short?9:0);
  for(const [a,b] of [[0,1],[0,2],[1,3],[2,3]]){
    const from={x:W/2+(a%2?dx:-dx),y:c+(a<2?-dy:dy)};
    const to={x:W/2+(b%2?dx:-dx),y:c+(b<2?-dy:dy)};
    const color=b===3&&s.seals.length<2?'#7b4f4e':gold;
    line(from.x,from.y,to.x,to.y,color,1.3);
    const live=color===gold&&(a===s.zone||b===s.zone);
    const u=.5+(live?.06*sin(2.6*clock):0);
    diamond(from.x+(to.x-from.x)*u,from.y+(to.y-from.y)*u,live?5:3.5,live?bone:color)
  }
  zones.forEach((z,i)=>{
    const x=W/2+(i%2?dx:-dx)-w*.5,y=c+(i<2?-dy:dy)-hh/2;
    const active=s.zone===i,locked=i===3&&s.seals.length<2;
    g.save();const frame=bevel(x,y,w,hh,9);g.clip(frame);
    if(active){
      const live=Lands.paint(s,A.effects,clock);
      g.drawImage(live,0,live.height*.048,live.width,live.height*.7,x,y,w,hh);
      button('inspect','Рассмотреть локацию',x,y,w,hh)
    }else g.drawImage(art.lands,(i%2)*627+2,floor(i/2)*627+31,623,435,x,y,w,hh);
    box(x,y,w,hh,gradient(x,y,x,y+hh,locked?'#0c0b1099':'#15121108','#0a091068','#07060af9'));
    g.restore();path(frame,null,active?gold:'#756457',active?2:1);
    g.save();g.shadowColor='#080819';g.shadowBlur=6;
    label(active&&s.side?Trails.mapName(s):z.name,x+w/2,y+hh*.56,portrait?17:23,bone,'center','head',w-10);g.restore();
    if(Trails.has(s,i))diamond(x+w-16,y+16,7,gold,ink,1.7);
    label(active?'Ты здесь':locked?'Печати  '+s.seals.length+'/2':s.seals.includes(i)?'Печать снята':i===0?'Развилка':i===3?'Открыто':'Страж жив',x+w/2,y+hh*.82,13,active?gold:muted,'center','text',w-8);
  });
  const y=c+hh*1.3+13;
  label(Blade.objective(s),W/2,y,short?20:25,gold,'center','head',W-38);
  const badge='Тайники  '+Trails.count(s)+'/4';
  const clue=s.side?Trails.state(s).claimed?Trails.route(s).reward+'  ·  '+Trails.route(s).bonus:'На карте «Где я?» отмечена следующая цель':
    Trails.state(s).claimed?Trails.route(s).reward+'  ·  '+Trails.route(s).bonus:
    Trails.opened(s)?'Задержись на люке со знаком луны':'Разбей доски со знаком луны';
  label(badge+'     '+clue,W/2,y+29,15,muted,'center','text',W-pad*2);
  if(!short)action('backBottom','Вернуться',W/2,Math.min(y+105,H-A.safe.b-38),226,49,true)
}
function giftPage(s){
  box(0,0,W,H,'#090910da');
  const list=gifts.map((a,i)=>i).filter(i=>!s.gifts.includes(i));
  const hh=short?70:portrait?105:98,wi=Math.min(570,W-2*pad-12);
  const y=(H+A.safe.t-A.safe.b)/2-list.length*(hh+11)/2+42;
  heading('Печать снята',y-(short?74:112),short?36:48);
  label('Выбери дар клинка',W*.5,y-(short?28:44),17,gold,'center');
  list.forEach((i,j)=>{
    const x=(W-wi)/2,t=y+j*(hh+11),hover=button('gift'+i,gifts[i][0],x,t,wi,hh);
    path(bevel(x,t,wi,hh,10),hover?'#4e2d28ed':'#18161de8',hover?bone:'#a88860');
    const mid=t+hh/2;
    diamond(x+39,mid,24,'#290d18',gold);
    icon(['soul','blade','dodge'][i],x+39,mid,.82);
    label(gifts[i][0],x+82,t+(short?21:28),short?22:26,gold,'left','head',wi-100);
    wrapText(gifts[i][1],x+82,t+(short?47:57),wi-98,short?14:15,20,bone,'left')
  })
}
function confirmPage(){
  pageBg(true);const y=H*.5;
  heading('Начать заново?',y-112,41);
  wrapText('Текущий забег будет потерян. Открытые концовки сохранятся.',W/2,y-36,Math.min(476,W-54),16,22,bone);
  action('reset','Новый забег',W/2,y+51,272,52,true);
  action('back','Назад',W/2,y+118,272,52)
}
function results(s){
  pageBg(true);
  const won=s.state==='won',y=(H+A.safe.t-A.safe.b)*.5;
  const info=won?endings[s.ending]:['Клинок угас',s.deadReason];
  const story=s.ending===2&&s.hero.k!==7?
    'Король пал, но его последний слуга надел венец. Из-под короны раздался прежний голос клинка.':info[1];
  const sub=won?'КОНЦОВКА  '+(s.ending+1)+' / 3':'ПОРАЖЕНИЕ';
  spaced(sub,W/2,y-(short?164:222),13,won?gold:red,2,'center');
  heading(info[0],y-(short?121:163),short?41:50);
  wrapText(story,W*.5,y-(short?64:88),Math.min(554,W-50),short?15:16,22,bone);
  const row=s.owners.slice(-7),gap=Math.min(62,(W-46)/row.length);
  row.forEach((k,i)=>badge(k,W/2+(i-(row.length-1)/2)*gap,y+(short?5:38),Math.min(short?19:25,gap*.38)));
  label('Враги  '+s.kills+'     Смена тел  '+s.transfers+ '     Печати  '+s.seals.length+'/2     Тайники  '+Trails.count(s)+'/4',W/2,y+(short?51:101),14,muted,'center','text',W-40);
  action('reset','Ещё один забег',W/2,y+(short?106:168),272,short?45:53,true);
  action('home','В меню',W/2,y+(short?164:234),272,short?45:50)
}
function render(){
  A.buttons=[];g.lineJoin='round';g.lineCap='round';
  switch(A.page){
    case 'cross':case 'crossPause':SideUI.render(A.cross);break;
    case 'home':home();break;
    case 'cast':castPage();break;
    case 'reel':Reel.show();break;
    case 'help':manual();break;
    case 'map':mapPage(A.s);break;
    case 'local':fieldMap(A.s);break;
    case 'atlas':tourMap(A.s);break;
    case 'confirm':confirmPage();break;
    case 'result':results(A.s);break;
    case 'pause':battlefield(A.s,A.effects);pausePage(A.s);break;
    case 'run':battlefield(A.s,A.effects);if(A.s.visit)strollHud(A.s,false);else if(A.s.state==='gift')giftPage(A.s);else hud(A.s);break
  }
}
