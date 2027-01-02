/* One set of chapter seals, prompts and controls for landscape and portrait. */
const SideUI=(()=>{
  'use strict';
  const {min,max,round}=Math;
  const {type,stamp,plate,key,tool,slab,quillon,honey,cream,black}=Cut;
  const titles=['I','II','III','IV'];
  const leaf='#a1dec6',scarlet='#ff9574';
  function at(x,y){
    const [u,v]=Panorama.place(x,y);return [round(u*W),round(v*H)]
  }
  // An enamel effigy in the colour of the body currently carrying the blade.
  function effigy(s,cx,cy,k){
    const c=[['#383550','#74769a','#ebe6cf'],['#453042','#ab684f','#ffd48b'],
      ['#243844','#558275','#dcdba5'],['#173349','#41869a','#8ef4ec']][s.k];
    const x=round(cx),y=round(cy);
    const px=(u,v,w,h,col)=>box(x+u*k,y+v*k,w*k,h*k,col);
    const metal=['',black,...c,'#ffc471','#e44339','#921a2b'];
    for(let i=-13;i<=13;i++){
      const n=min(11,14-abs(i)+3);
      px(-n,i,2*n+1,1,black);px(1-n,i,2*n-1,1,'#674139');
      px(2-n,i,2*n-3,1,'#191727');
      if(i%3===0)for(const d of [-1,1])px(d*(n-1),i,1,1,honey)
    }
    const rows=[
      '00000111110000000','00001444441000000','00014333334100000','00143322233410000',
      '00133222223341000','01332233333334100','01322311111111110','01322111111555100',
      '01222111115115100','01222111111111000','01222213333331000','00127771553111000',
      '11776666666771000','17377766667777100','01211177772211100','01344311133443110',
      '01433221244333210','01222213133322210'
    ];
    rows.forEach((row,v)=>{for(let u=0;u<row.length;u++){
      if(+row[u])px(u-8,v-10,1,1,metal[row[u]])
    }});
    if(s.k===1){
      px(1,-11,2,12,c[2]);px(-5,-5,13,1,honey);
      for(let j=0;j<3;j++)px(1+j*2,-2,1,3,c[1])
    }else if(s.k===2){
      for(let j=0;j<5;j++)px(-j-4,-6-j,3,4,c[1]);
      px(-7,-12,1,6,c[2]);px(1,-1,5,1,leaf)
    }else if(s.k===3){
      px(-6,-4,12,5,'#132233');px(-2,-3,2,2,leaf);px(4,-3,2,2,leaf);px(1,0,1,2,c[1])
    }
    for(let j=0;j<12;j++){
      const h=round(sin(j*.48-(reduced?0:s.clock*4))*j*.18);
      px(-7-j,2+round(.46*j)+h,j>9?1:2,j<6?4:2,'#98172d');
      px(-7-j,2+round(.46*j)+h,1,1,'#f14339')
    }
    px(-3,12,7,1,'#91543b');px(-1,13,3,1,honey);px(0,14,1,1,cream)
  }
  function summons(s){
    const person=Crossing.witnesses[s.level],small=short||portrait;
    const [pin,ground]=at(person.x,0),w=small?137:158;
    let cx=clamp(pin,A.safe.l+w/2+6,W-A.safe.r-w/2-6),cy=ground+(short?48:portrait?53:63);
    // In horizontal view a phone notch pushes the direction keys towards
    // the cage. Slide the label past the pad but keep its arrow on the cage.
    const right=A.buttons.find(a=>a.id==='goR'),bind=A.buttons.find(a=>a.id==='bind');
    if(right&&right.y<cy+26)cx=max(cx,right.x+right.w+4+w/2);
    if(bind&&cx+w/2>bind.x&&cy+25>bind.y)cy=bind.y-26;
    const hot=button('hear','Выслушать. '+person.name,cx-w/2,cy-24,w,48);
    const left=round(cx-w/2);
    slab(left,cy-17,w,35,2,'#090911f5');box(left+7,cy-17,w-14,1,hot?cream:'#b08150');
    if(A.touch)stamp('link',left+19,cy,1.3);
    else key('F',left+7,cy,23,true);
    type('Выслушать',left+37,cy,small?12:14,hot?'#fff':cream,'left',w-44);
    if(abs(cx-pin)>w/2-8)box(pin,cy-17,round(cx-pin-w/2+9),1,honey);
    const y=round(cy-22+(reduced?0:sin(s.clock*4)*2));
    for(let i=0;i<4;i++)box(pin-6+i*2,y-2*i,14-4*i,2,i===3?cream:honey)
  }
  function legend(y,highlight=''){
    const list=[['A D','Бег',46],['Пробел','Прыжок',78],['J','Удар',25],['Shift','Рывок',64],['E','Передать меч',25]];
    const spans=[99,166,91,142,146];
    let x=round(W/2-320);
    for(const [i,[keys,name,w]] of list.entries()){
      key(keys,x,y,w,keys===highlight);
      label(name,x+w+8,y,14,keys===highlight?cream:'#d0c3b4');
      x+=spans[i]
    }
  }
  function controls(s,canTake){
    const x=A.safe.l+10,right=W-A.safe.r-10,bottom=H-A.safe.b;
    const size=portrait?min(72,(right-x)/5.28):short?67:78;
    const y=round(bottom-size*.55-(portrait?23:short?8:22));
    function padKey(id,name,art,x,y,side,scale,cool=0,primary=false){
      x=round(x);y=round(y);side=round(side);
      const hot=button(id,name,x-side/2,y-side/2,side,side)||A.crossHeld?.has(id);
      const ready=id==='bind'&&canTake&&!cool||id==='rush'&&s.map.foes.some(m=>Crossing.exposed(s,m));
      const d=side-6,h=hot?3:0;
      g.save();g.globalAlpha=hot||primary||ready?1:.91;
      if(ready)glow(x,y,d,'#46bfac',.52);
      plate(x,y+h,d,d-h,hot,primary,ready);
      stamp(art,x,y+h-1,scale,ready?'ice':cool?'dim':'',id==='goL');
      if(cool){
        const w=round(d*.68);
        box(x-w/2,y+d/2-10,w,3,black);
        box(x-w/2,y+d/2-10,round(w*clamp(1-cool,0,1)),3,honey)
      }
      g.restore()
    }
    for(const d of [0,1])padKey(d?'goR':'goL',d?'Вправо':'Влево','go',x+(d+.5)*size,y,size,3);
    const sx=right-size*1.68;
    padKey('chop','Удар','blade',sx,y,1.09*size,2.65,0,true);
    padKey('leap','Прыжок','step',right-size*.52,y-size*.17,size,2.7);
    padKey('rush','Рывок','rush',right-size*2.7,y-size*.25,size*.88,2.55,s.hero.dashCD/.76);
    const upper=portrait||H-A.safe.b>570;
    padKey('bind','Передать меч','bind',upper?sx+size*.22:right-size*3.59,
      upper?y-size*1.09:y-size*.05,size*.84,2.4,s.hero.swap/4.2)
  }
  function hud(s){
    const tiny=portrait||short,x=round(pad),y=round(A.safe.t+(tiny?37:49)),unit=tiny?2:2.5;
    const left=round(x+unit*31),step=tiny?28:34;
    box(0,0,W,y+85,gradient(0,0,0,y+85,'#0a0814d4','#0a081443','#0a081400'));
    effigy(s,x+unit*15,y,unit);
    for(let j=0;j<5;j++){
      const u=left+step*j+13;
      stamp('heart',u,y-9,unit,j<s.hp?'':'hollow');
      if(j===4&&s.verdict==='blood')for(let k=-4;k<=4;k++){
        box(u+k*unit-1,y-9-k*unit-3,4,5,black);box(u+k*unit,y-9-k*unit-2,3,3,scarlet)
      }
    }
    stamp('shard',left+9,y+15,1.6);
    type(Crossing.count(s)+'/'+s.map.shards.length,left+25,y+15,14,cream);
    if(s.verdict==='free'&&s.ward)for(let i=0;i<s.ward;i++)stamp('ward',left+101+i*23,y+15,1.6);
    if(s.verdict==='blood'){
      stamp('drop',left+101,y+14,1.6);
      if(s.shade)type('Тень',left+116,y+15,11,scarlet)
    }
    const show=clamp(4.5-s.t,0,1);
    if(show>0){
      g.save();g.globalAlpha=show;
      const yy=y+(tiny?47:58);
      box(0,yy-18,x+310,36,gradient(0,0,x+310,0,'#090914ac','#0909149a','#09091400'));
      type(titles[s.level],x+5,yy,13,honey,'left',26);
      const b=left-unit*18;
      box(b-4,yy-8,1,16,'#a47950');
      label(Crossing.names[s.level],b+5,yy+1,tiny?19:23,'#fff0cf','left','head',242);g.restore()
    }
    tool('sound',A.sound?'Выключить звук':'Включить звук',W-pad-75,y-3,A.sound?'bell':'quiet');
    tool('crossPause','Пауза и уровни',W-pad-22,y-3,'pause');
    const target=Crossing.target(s),enemy=s.map.foes.find(m=>Crossing.exposed(s,m));
    const danger=s.map.foes.find(m=>m.life&&(m.headsman||m.k===4)&&!m.hit&&abs(m.x-s.hero.x)<163);
    if(!A.touch&&W>=741&&s.t<6.2){
      g.save();g.globalAlpha=clamp(6.2-s.t,0,1);
      const py=H-A.safe.b-31;
      box(0,py-55,W,90,gradient(0,py-55,0,H,'#08061400','#080614ef'));
      legend(py,enemy?'Shift':target&&!s.hero.swap?'E':'');g.restore()
    }
    if(A.touch)controls(s,!!target);
    if(Crossing.nearWitness(s))summons(s);
    else if(s.textT>0||(!s.hero.swap&&target)||enemy||danger&&!target){
      const hint=A.touch?'Рывок на золотой вспышке':'Shift на золотой вспышке';
      const msg=enemy?(A.touch?'Рывок!':'Shift!'):s.textT>0?s.notes:!s.hero.swap&&target?(A.touch?'Передать меч':'E   Передать меч'):hint;
      const mid=W/2,cy=round(portrait?y+114:short?y+63:y+3);
      const w=min(W-2*pad,(portrait?10:11)*msg.length+47,498);
      g.save();g.globalAlpha=!enemy&&s.textT?min(s.textT*4,1):1;
      box(mid-w/2,cy-22,w,44,gradient(mid-w/2,0,mid+w/2,0,'#09091200','#090912ee','#090912fa','#090912ee','#09091200'));
      if(enemy)type(msg,mid,cy,17,cream,'center',w-10);
      else label(msg,mid,cy,portrait?17:19,bone,'center','head',w-19);
      g.restore()
    }
  }
  function pageShade(horizontal=false){
    box(0,0,W,H,'#080710b3');
    box(0,0,W,H,horizontal?gradient(0,0,W,0,'#0908154d','#0a0913d8','#0a0913ee'):
      gradient(0,0,0,H,'#0807138a','#0d0a160d','#0a0913de'));
    if(!reduced)for(let i=0;i<32;i++){
      const x=round((i*277+sin(clock+i)*13)%W);
      const y=round(H-((i*743+clock*(i%3+4))%H));
      box(x,y,2,2,i%5?'#ad533961':'#f991436e')
    }
  }
  function words(t,x,y,width,size,leading,maxLines,align='left'){
    let lines=[];
    do{
      lines=[];let row='';
      g.font='700 '+size+'px BladeTitle, Georgia, serif';
      for(const token of t.split(' ')){
        const next=row?row+' '+token:token;
        if(row&&g.measureText(next).width>width){lines.push(row);row=token}
        else row=next
      }
      if(row)lines.push(row);
      if(lines.length<=maxLines||size<=13)break;
      size--
    }while(true);
    for(const [i,row] of lines.entries())label(row,x,y+i*min(leading,size*1.22),size,'#f1dfca',align,'head',width)
  }
  function speaker(i,x,y,w){
    Woodcut.portrait(i,x,y,w);
    const bottom=y+.79*w;
    box(x,bottom,w,w*.15,gradient(0,bottom,0,bottom+.15*w,'#0a091300','#0a0913cc'))
  }
  function hearing(s){
    const i=s.level,who=Crossing.witnesses[i],wide=!portrait;
    const dy=H-A.safe.t-A.safe.b,usable=W-2*pad;
    const w=min(usable,wide?1104:472),h=min(dy-16,wide?528:788);
    const x=(W-w)/2,y=A.safe.t+(dy-h)/2;
    const pw=wide?min(h*1.03,w*.45):min(w*.93,h*.423);
    const ph=wide?h:min(h*.62,469);
    const left=wide?x+w*.48:x+6,len=x+w-left-6,top=y+h-ph;
    pageShade(wide);
    if(!wide)box(0,top-72,W,H-top+72,gradient(0,top-72,0,top+36,'#0a091300','#0a0913f8'));
    speaker(i,wide?x+(w*.46-pw)/2:W/2-pw/2,wide?y+(h-pw*.93)/2:y,pw);
    if(wide)type('Свидетель '+titles[i],x+w*.23,y+h*.953,13,honey,'center',pw*.83,2);
    const my=top+ph*.086,tip=top+ph*.19;
    label(who.name,left,my,wide?min(65,ph*.125):43,cream,'left','head',len*.51);
    type(who.trade,left+len,my+5,wide?14:12,honey,'right',len*.49);
    quillon(left,tip,len);
    words(who.words,left,top+ph*.259,len,wide?min(26,ph*.052):21,ph*.06,4);
    const option=(id,idx,name,sub,desc,v,col,enabled)=>{
      const cy=round(top+ph*v),bh=round(ph*.19);
      const hot=enabled&&button(id,name+'. '+sub+' '+desc,left-3,cy-bh/2,len+6,bh);
      const px=left+(wide?63:50),width=len-(px-left)-(A.touch?0:34);
      if(hot){
        box(left-13,cy-bh/2,len+20,bh,gradient(left-13,0,left+len,0,col+'00',col+'27',col+'05'));
        box(left-7,cy-bh*.32,3,bh*.64,col)
      }
      stamp(id==='free'?'link':'blade',left+(wide?23:19),cy-3,wide?2.36:1.88,enabled?'':'dim');
      if(!A.touch)key(idx,left+len-26,cy,26,hot);
      const fs=wide?min(28,ph*.061):23;
      label(name,px,cy-bh*.23,fs,enabled?hot?'#fff':cream:'#887786','left','head',width);
      const text=enabled?col:muted;
      label(sub,px,cy+bh*(desc?.043:.16),wide?16:14,text,'left','text',width);
      if(desc)label(desc,px,cy+bh*.27,wide?16:14,text,'left','text',width)
    };
    option('free','1','Разбить оковы',s.hp>1?'Отдашь сердце. Оберег выдержит два удара.':'Нужно хотя бы два сердца.','',.594,leaf,s.hp>1);
    option('blood','2','Скормить клинку','Максимум 4 сердца. Тень пойдёт за тобой.','Каждый третий удар пустит волну крови.',.796,scarlet,true);
    const back=button('leave','Уйти',left,top+ph-44,len,44);
    const yy=top+ph-21;
    if(!A.touch)key('Esc',left,yy,42,back);
    type('Уйти',A.touch?left+len/2:left+54,yy,13,back?cream:'#c6a785',A.touch?'center':'left');
    if(!wide)type(titles[i]+' / IV',left+len,yy,11,'#aa8c70','right')
  }
  function entry(id,name,x,y,w,active,h=50){
    const hot=button(id,name,x-w/2,y-h/2,w,h);
    if(active){
      plate(x,y,w,h,hot,true);
      stamp('blade',x-w/2+27,y-1,1.52)
    }else{
      if(hot)box(x-w/2,y-h/2,w,h,gradient(x-w/2,0,x+w/2,0,'#c7783900','#cb8c4429','#cb8c4400'));
      stamp('book',x-w/2+28,y,1.6)
    }
    label(name,x+11,y,22,active||hot?cream:'#d7c3ac','center','head',w-66)
  }
  function progress(s,cx,cy,w){
    const from=round(cx-w/2),y=round(cy);
    const u=n=>from+round(n/s.map.width*w);
    box(from,y,w,2,'#483343');box(from,y,u(s.hero.x)-from,2,'#b67e50');
    for(const [j,m] of s.map.markers.entries()){
      box(u(m.x)-2,y-3,5,8,j<s.mark?honey:'#87624c')
    }
    stamp('mark',u(s.hero.x),y,1.22)
  }
  function menu(s){
    const win=s.mode==='won',wide=!portrait;
    const dy=H-A.safe.b-A.safe.t,w=min(W-2*pad,wide?1110:440);
    const h=min(dy-16,wide?638:826),x=(W-w)/2,y=A.safe.t+(dy-h)/2,cx=W/2;
    const compact=wide&&h<514,footer=wide?(compact?114:154):175;
    const title=win?'Путь пройден':'Пауза',action=win?'Дальше':'Продолжить';
    pageShade();
    const top=y+(compact?25:38);
    const y0=y+(compact?66:wide?103:99);
    const atlasH=min(h-(y0-y)-footer,wide?w*.315:w*.98);
    const atlasW=min(w,atlasH*(wide?3.96:1.1));
    const ay=y0+(y+h-footer-y0-atlasH)/2;
    label(title,x+4,top,compact?39:wide?57:41,cream,'left','head',w*.55);
    if(!win){
      const ow=wide?201:86,ox=x+w-141-ow;
      const link=button('openRoam','Край Немоты · открытый мир',ox,top-22,ow,44);
      stamp('map',ox+15,top,1.8);
      type(wide?'Открытый мир':'Мир',ox+35,top,13,link?cream:honey,'left',ow-38);
      const blood=A.blood?'Кровь вкл.':'Кровь выкл.',xx=x+w-126;
      const hot=button('gore',blood,xx-4,top-22,130,44);
      stamp('drop',xx+10,top-1,1.75,A.blood?'':'dim');
      type(blood,x+w-1,top,12,hot?cream:A.blood?scarlet:muted,'right',99)
    }
    const pY=top+(compact?29:wide?47:37);
    type('Выбор главы',x+6,pY,compact||portrait?12:14,honey,'left',w*.5,2);
    const ww=wide?167:133;
    stamp('shard',x+w-ww,pY,1.52);
    label(Crossing.count(s)+' из '+s.map.shards.length+' осколков',x+w-2,pY,wide?18:16,bone,'right','head',ww-16);
    Itinerary.show(s,cx-atlasW/2,ay,atlasW,atlasH,!wide);
    if(wide&&ay-y0>18)progress(s,cx,ay+atlasH+6,w*.34);
    if(!wide&&ay-y0>37){
      type(Crossing.names[s.level],cx,ay-20,13,cream,'center',w-10);
      progress(s,cx,ay+atlasH+24,w*.79)
    }
    const desc=win?(s.verdict==='free'?'Свидетель на свободе.':s.verdict?'Клинок забрал душу свидетеля.':'Свидетель остался в цепях.'):
      A.crossSaved===false?'Сохранение недоступно. Прогресс останется до закрытия страницы.':
        (A.touch?'Рывок':'Shift')+' на золотой вспышке даёт встречный удар.';
    const bottom=y+h,info=bottom-footer+(compact?15:24);
    label(desc,cx,info,wide?17:15,'#d7c6ad','center','text',w-6);
    if(wide&&!A.touch&&w>=656)legend(bottom-(compact?14:19));
    const cy=info+(compact?44:wide?56:53),bw=wide?251:min(w*.9,302);
    entry(win?'crossNext':'crossResume',action,wide?cx-bw*.55:cx,cy,bw,true,compact?46:50);
    entry('classic','Кампания сверху',wide?cx+bw*.55:cx,wide?cy:cy+60,bw,false)
  }
  function epilogue(s){
    const wide=!portrait,cx=W/2,dy=H-A.safe.t-A.safe.b;
    const w=min(W-pad*2,wide?969:430),h=min(dy-16,wide?605:775);
    const y=A.safe.t+(dy-h)/2;
    const [title,lines]=Crossing.ending(s);
    pageShade();
    type('После пожара',cx,y+h*.052,13,honey,'center',w-40,2);
    label(title,cx,y+h*.14,wide?min(53,h*.095):39,cream,'center','head',w-26);
    words(lines,cx,y+h*.23,wide?w*.79:w-14,wide?21:19,wide?24:21,wide?2:3,'center');
    const fates=Crossing.verdicts(s),col=wide?4:2;
    const gap=min(w/col,wide?h*.46:h*.265);
    const pw=min(gap-10,h*(wide?.35:.162));
    for(const [i,v] of fates.entries()){
      const x=cx+(i%col-col/2+.5)*gap,top=y+h*(wide?.348:.33)+floor(i/col)*h*.239;
      const c=v==='free'?leaf:v==='blood'?scarlet:muted;
      g.save();g.globalAlpha=v?1:.6;speaker(i,x-pw/2,top,pw);g.restore();
      const bottom=top+pw*.93;
      label(Crossing.witnesses[i].name,x,bottom+5,wide?23:20,bone,'center','head',gap-10);
      type(v==='free'?'На свободе':v?'В клинке':'В цепях',x,bottom+27,wide?12:11,c,'center',gap-12)
    }
    const bw=wide?244:w-42,cy=y+h*(wide?.91:.871);
    entry('crossNext','Пройти снова',wide?cx-bw/2-9:cx,cy,bw,true);
    entry('classic','Кампания сверху',wide?cx+bw/2+9:cx,wide?cy:cy+55,bw,false)
  }
  function render(s){
    const w=clamp(round(W/H*(A.touch&&!portrait?321:288)),256,626),h=round(w*H/W);
    const surface=Panorama.paint(s,w,h,s.clock,reduced,false,A.touch,A.blood);
    g.save();g.imageSmoothingEnabled=false;g.drawImage(surface,0,0,W,H);g.restore();
    if(A.page==='crossPause')menu(s);
    else if(s.mode==='hearing')hearing(s);
    else if(s.mode==='won'&&s.level===3)epilogue(s);
    else if(s.mode==='won')menu(s);else hud(s)
  }
  return {render}
})();
