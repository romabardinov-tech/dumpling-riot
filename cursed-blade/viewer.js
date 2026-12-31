/* Same animation exposures as the game. The gallery never advances a saved run. */
const Reel=(()=>{
  const {names,clips}=Poses,speeds=[1,.5,.25];
  const v={which:2,frame:0,back:false,dir:1,playing:true,speed:0,origin:'home'};
  function open(origin){
    v.origin=origin;v.frame=0;v.playing=!reduced;
    if(origin==='home')A.selected=0
  }
  function update(dt){
    if(!v.playing)return;
    const [,count,time]=clips[names[v.which]];
    const repeat=v.which<3?time:time+.36;
    v.frame=(v.frame+dt*speeds[v.speed]*count/time)%(repeat*count/time)
  }
  const index=()=>minFrame(v.frame,clips[names[v.which]][1]);
  const minFrame=(x,n)=>Math.min(n-1,Math.floor(x));
  function handle(id){
    const n=clips[names[v.which]][1];
    if(id==='play')v.playing=!v.playing;
    if(id==='angle')v.back=!v.back;
    if(id==='mirror')v.dir*=-1;
    if(id==='speed')v.speed=(v.speed+1)%speeds.length;
    if(id==='prev'||id==='next'||id.startsWith('cell')){
      v.frame=id.startsWith('cell')?Number(id.slice(4)):(index()+n+(id==='prev'?-1:1))%n;
      v.playing=false
    }
    if(id.startsWith('choose')){
      v.which=Number(id.slice(6));v.frame=0
    }
    if(id==='clipUp'||id==='clipDown'){
      v.which=(v.which+names.length+(id==='clipDown'?1:-1))%names.length;v.frame=0
    }
    if(id.startsWith('role'))A.selected=Number(id.slice(4))
  }
  function key(k){
    const id=({Space:'play',ArrowRight:'next',ArrowLeft:'prev',ArrowDown:'clipDown',ArrowUp:'clipUp',
      KeyR:'angle',KeyF:'mirror',KeyV:'speed'})[k];
    if(id)handle(id);
    if(/^Digit[1-9]$/.test(k))A.selected=Number(k.at(-1))-1
  }
  function chip(id,title,xx,yy,w,h,active=false,symbol=null){
    const hot=button(id,title,xx-w/2,yy-h/2,w,h);
    path(bevel(xx-w/2,yy-h/2,w,h,6),active?'#791b25':hot?'#47342a':'#110e18df',active||hot?gold:'#947656',1);
    if(symbol)symbol(xx,yy);else label(title,xx,yy,14,active?bone:gold,'center','text',w-10)
  }
  const arrow=(sign,bar=false)=>(x,y)=>{
    g.save();g.translate(x,y);g.scale(sign,1);
    path('M-5 -7 L4 0 L-5 7 Z',gold,null);
    if(bar)line(6,-7,6,7,gold,2);g.restore()
  };
  function link(x,y){
    chip('reel','Флипбуки',x,y,126,37,false,(a,b)=>{
      g.save();g.translate(a-43,b);
      path('M-9 -8 H10 V7 H-9Z M-5 -8 V7 M6 -8 V7 M-9 -3 H-5 M-9 2 H-5 M6 -3 H10 M6 2 H10',null,gold,1.25);
      g.restore();label('Флипбуки',a+12,b,14,bone,'center')
    })
  }
  function show(){
    const k=A.selected,name=names[v.which],[title,n,,contact]=clips[name],current=index();
    const top=A.safe.t,bottom=H-A.safe.b,side=portrait?0:short?157:190;
    const cx=(W+side)/2,cy=(top+bottom)/2;
    const lens={back:v.back,vertical:v.back};
    const left=pad+4;
    const topBar=top+(short?33:portrait?30:44);
    const wide=Math.min(W-pad*2-(portrait?4:175),short?420:568),pitch=wide/9;
    const badgesY=portrait?top+91:topBar;
    const floorY=bottom-(portrait?274:short?126:217);
    const titleY=portrait?top+149:topBar+(short?52:80);
    const stripY=bottom-(portrait?108:short?83:117);
    // Allow room for the lifted sword and the legs on the downhill stride.
    const moving=v.which<3||name==='dash';
    const extra=name==='lift'?26:moving?14:0;
    const spriteScale=Math.min((W-side-pad*2)/(moving?178:232),
      (floorY-titleY-(short?17:29))/(moving?116:165),3.8);
    const ground=floorY-Math.max(0,extra*spriteScale-(short?6:portrait?30:28));
    const zone=[0,2,1,1,2,1,2,3,0][k];
    box(0,0,W,H,'#0a0a11');
    const sz=Math.max(W,H)*1.48;
    g.save();g.globalAlpha=.74;
    g.drawImage(art.lands,(zone%2)*627+2,floor(zone/2)*627+2,623,623,cx-sz*.5,floorY-sz*.5,sz,sz);
    g.restore();
    const vignette=g.createRadialGradient(cx,cy,30,cx,cy,Math.max(W,H)*.65);
    vignette.addColorStop(0,'#07081344');vignette.addColorStop(.71,'#090911c0');vignette.addColorStop(1,'#0b0910ff');
    box(0,0,W,H,vignette);
    box(0,0,W,topBar+117,gradient(0,0,0,topBar+117,'#0b0910f7','#09091198','#09091100'));
    box(0,floorY+5,W,H-floorY,gradient(0,floorY,0,bottom,'#09091100','#0a0911ec','#090811'));
    dust(clock,false,zone);
    roundBtn('back','Назад',pad+19,topBar);
    roundBtn('sound','Звук',W-pad-19,topBar,A.sound?'audio':'quiet');
    if(portrait)spaced('ФЛИПБУКИ',W/2,topBar,14,gold,3,'center');
    else if(W>1090)spaced('ФЛИПБУКИ',pad+61,topBar,13,gold,2);
    roles.forEach((role,j)=>{
      const x=W/2+(j-4)*pitch;
      const hot=button('role'+j,role.name,x-pitch*.5,badgesY-pitch*.49,pitch,pitch*.98);
      if(k===j)glow(x,badgesY,pitch*.8,'#ffb35a',.6);
      badge(j,x,badgesY,pitch*(j===k?.403:.336)-2,k===j||hot?gold:'#8f8372');
      if(j===k)diamond(x,badgesY+pitch*.45+3,4,gold)
    });
    if(!portrait){
      const h=Math.min((stripY-titleY-(short?22:47))/10.5,43),w=side+(short?4:16);
      const start=titleY-3;
      names.forEach((name,j)=>{
        const y=start+j*h,active=v.which===j;
        const hot=button('choose'+j,clips[name][0],left,y-h*.5,w,h);
        if(hot||active)path(bevel(left,y-h*.46,w,h*.92,6),active?'#6a1723cc':'#463631a3',active?gold:'#ad9270');
        label(String(j+1).padStart(2,'0'),left+13,y,short?11:13,active?gold:'#c0a789','left','mono');
        label(clips[name][0],left+43,y,short?14:16,active?bone:'#e2d9cf','left','text',w-53)
      })
    }
    label(roles[k].name,cx,titleY,short?28:portrait?35:42,bone,'center','head');
    g.save();g.translate(cx,ground);
    const unit=spriteScale*(k===7?1.035:1);
    g.scale(unit,unit);
    oval(0,0,49,10,'#09070ae6',gold+'55',.42);
    oval(0,0,45,8,null,gold+'66',.38);
    if(name==='fall')oval(-12,0,52,6,'#0b090f66');
    if(contact===current)glow(22*v.dir,-45,72,roles[k].color,.3);
    frameSprite(k,name,current,1,v.dir,lens,true);g.restore();
    const info=name==='skill'?roles[k].skill:title;
    if(portrait){
      const y=bottom-209;
      chip('clipUp','Предыдущее действие',cx-125,y,47,44,false,arrow(-1));
      chip('clipDown','Следующее действие',cx+125,y,47,44,false,arrow(1));
      label(info,cx,y,24,gold,'center','head',188)
    }
    const barText=(portrait?'':info+'    ·    ')+'Кадр '+(current+1)+' / '+n;
    label(barText,cx,stripY-(short?28:portrait?46:51),short?13:15,bone,'center');
    const stripWidth=Math.min(W-pad*2-4,short?670:945);
    const rowX=W/2;
    const tile=stripWidth/n,fh=portrait?53:short?35:70;
    for(let i=0;i<n;i++){
      const x=rowX+(i-(n-1)/2)*tile;
      const hot=button('cell'+i,'Кадр '+(i+1),x-tile*.5,stripY-fh*.5,tile,fh);
      const focus=current===i;
      path(bevel(x-tile*.5+1,stripY-fh*.5,tile-2,fh,4),focus?'#583227':hot?'#393039':'#15151df2',focus?gold:hot?muted:'#4f4747',focus?1.65:1);
      const s=Math.min((tile-4)/(moving?161:218),(fh-6)/(moving?125:183));
      g.save();g.translate(x,stripY+s*(moving?46:65));
      frameSprite(k,name,i,s,v.dir,lens,true);g.restore();
      if(i===contact)diamond(x,stripY-fh*.5,3.6,red)
    }
    const base=bottom-(short?29:portrait?43:44),h=short?38:44;
    const dx=Math.min((W-2*pad)/6.7,short?62:68);
    chip('speed','×'+String(speeds[v.speed]).replace('.',','),W/2-2.67*dx,base,dx*1.22,h);
    chip('prev','Предыдущий кадр',W/2-1.48*dx,base,dx*.92,h,false,arrow(-1,true));
    chip('play',v.playing?'Пауза':'Смотреть',W/2-.45*dx,base,dx*.94,h,true,(x,y)=>v.playing?icon('pause',x,y,.78,gold):arrow(1)(x,y));
    chip('next','Следующий кадр',W/2+.58*dx,base,dx*.92,h,false,arrow(1,true));
    chip('angle',v.back?'Спереди':'Со спины',W/2+1.91*dx,base,dx*1.56,h,v.back);
    chip('mirror','Отразить',W/2+3.03*dx,base,dx*.52+12,h,false,(x,y)=>{
      path('M'+(x-10)+' '+(y+6)+' l7 -11 v11 Z M'+(x+10)+' '+(y+6)+' l-7 -11 v11 Z',null,gold,1.3)
    })
  }
  return {v,key,show,link,open,handle,update}
})();
