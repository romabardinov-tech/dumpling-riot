/* Interface for the side view. The whole landscape is sampled on one native grid. */
const SideUI=(()=>{
  'use strict';
  const titles=['I','II','III','IV'];
  const masks=['01100110','12211221','13222221','12222221','01222210','00122100','00011000'];
  function vitality(x,y,full,step){
    const colors=['','#160e26',full?'#cf2842':'#4a455d',full?'#ffcdad':'#73677c'];
    for(let i=0;i<7;i++)for(let j=0;j<8;j++){
      const n=+masks[i][j];if(n)box(x+j*step,y+i*step,step+.2,step+.2,colors[n])
    }
  }
  function face(i,x,y,w,h=w){
    const sw=art.witnesses.width/2,sh=art.witnesses.height/2;
    const k=Math.min((sw-6)/w,(sh-6)/h);
    g.save();
    g.clip(bevel(x,y,w,h,7));g.imageSmoothingEnabled=true;
    g.drawImage(art.witnesses,(i%2+.5)*sw-k*w/2,(floor(i/2)+.5)*sh-k*h/2,k*w,k*h,x,y,w,h);
    g.restore()
  }
  function summons(s){
    const a=Crossing.witnesses[s.level],key=A.touch?'':'F   ';
    const prompt=key+'Выслушать';
    const w=portrait?212:231,h=short?58:64,cy=A.safe.t+(portrait?148:short?51:76);
    const x=(W-w)*.5+(portrait?0:Math.min(W*.11,(W-w)*.5-pad-110)),y=cy-h/2,hot=button('hear','Выслушать. '+a.name,x,y,w,h);
    path(bevel(x,y,w,h,8),hot?'#371c25f7':'#0d0a14ed',hot?bone:'#b68c60');
    face(s.level,x+4,y+4,h-8);
    const left=x+h+8;
    label(a.name,left,cy-10,22,bone,'left','head',w-h-25);
    label(prompt,left,cy+12,14,'#f9c57b','left','text',w-h-25);
    diamond(x+w-14,cy,4,'#e33641','#ffa16f')
  }
  function hearing(s){
    const a=Crossing.witnesses[s.level],center=W/2,wide=!portrait;
    const w=Math.min(W-pad*2,wide?938:426);
    const h=Math.min(H-A.safe.t-A.safe.b-16,wide?413:710);
    const x=center-w/2,y=A.safe.t+(H-A.safe.t-A.safe.b-h)/2;
    const pw=wide?Math.min(h-20,w*.435):w-20,ph=wide?h-20:h*.35;
    box(0,0,W,H,'#060611bb');
    path(bevel(x,y,w,h,12),'#100d17','#b69161',1.25);
    face(s.level,x+10,y+10,pw,ph);
    box(x+10,y+ph*.65,pw,ph*.35+10,gradient(0,y+ph*.65,0,y+ph+10,'#0b081100','#0b0811ce'));
    const left=wide?x+pw+35:x+18,len=x+w-left-(wide?25:18),mx=left+len/2;
    const sy=wide?y+14:y+ph+18,th=y+h-sy-10;
    const title=th*.128;
    const head='СВИДЕТЕЛЬ '+titles[s.level]+' / IV';
    spaced(head,x+26,y+ph-15,14,'#ffe0ab',1.25);
    label(a.name,left,sy+title*.50,wide?38:33,'#fff0d6','left','head',len*.51);
    label(a.trade,left+len,sy+title*.54,wide?16:15,'#edc586','right','text',len*.49);
    line(left,sy+title,left+len,sy+title,'#796044');diamond(left+len-3,sy+title,3,gold);
    const fs=wide?Math.min(19,len/22):Math.min(17,len/19.6);
    wrapText(a.words,left,sy+title+th*.062,len,fs,Math.min(th*.064,fs*1.35),'#f4dfca','left');
    const option=(id,n,txt,sub,fy,c,fill,enabled=true,detail='')=>{
      const cy=sy+th*fy,bh=Math.min(75,th*.195),y1=cy-bh/2;
      const key=A.touch?'':n+'   ';
      const hot=enabled&&button(id,txt+'. '+sub+' '+detail,left,y1,len,bh);
      path(bevel(left,y1,len,bh,7),hot?fill:fill+'77',enabled?c+'b4':'#675562',1.15);
      const ix=left+25;
      icon(id==='free'?'soul':'blade',ix,cy,.84,enabled?c:muted);
      const col=enabled?bone:muted;
      const split=detail&&bh>=62;
      label(key+txt,left+49,cy-(split?19:10),wide?23:21,col,'left','head',len-59);
      label(sub,left+49,cy+(split?2:12),wide?15:14,enabled?c:muted,'left','text',len-58);
      if(split)label(detail,left+49,cy+20,14,'#ffb298','left','text',len-58)
    };
    option('free',1,'Разбить оковы',s.hp>1?'Отдай сердце. Оберег примет два удара.':'Нужно хотя бы два сердца.',.532,'#9bdfd1','#184342',s.hp>1);
    option('blood',2,'Скормить клинку',th*.195>=62?'4 сердца. Кровавая волна на 3-м ударе.':'4 сердца. Волна на 3-м ударе. Тень идёт по следу.',.758,'#ffb39e','#6b1a2a',true,'Тень будет идти по твоему следу.');
    const back=button('leave','Уйти',left,sy+th*.88,len,th*.12);
    label((A.touch?'':'Esc   ')+'Уйти',mx,sy+th*.94,16,back?bone:gold,'center')
  }
  function epilogue(s){
    const wide=!portrait,cx=W/2,dy=H-A.safe.t-A.safe.b;
    const w=Math.min(W-pad*2,wide?768:418),h=Math.min(dy-14,wide?480:695);
    const x=cx-w/2,y=A.safe.t+(dy-h)/2;
    const [title,words]=Crossing.ending(s);
    box(0,0,W,H,'#07040bcf');
    path(bevel(x,y,w,h,14),'#0c0914f5','#ac8051',1.5);
    spaced('ПОСЛЕ ПОЖАРА',cx,y+h*.064,14,gold,2,'center');
    label(title,cx,y+h*.151,wide?39:34,bone,'center','head',w-29);
    wrapText(words,cx,y+h*.242,w-54,wide?17:16,wide?22:21,'#ead2bf');
    const cols=wide?4:2,iw=Math.min((w-54)/cols,wide?h*.298:h*.159),ih=wide?iw*.69:iw*.73;
    const fates=Crossing.verdicts(s);
    for(const [i,v] of fates.entries()){
      const l=cx+(i%cols-cols/2)*(iw+10)+5,b=y+h*(wide?.39:.38)+floor(i/cols)*(ih+40);
      const c=v==='free'?'#9ae6d4':v==='blood'?'#fa806b':'#c3b4ad';
      face(i,l,b,iw,ih);
      if(v!=='free')path(bevel(l,b,iw,ih,7),v?'#6a001b67':'#09091594');
      path(bevel(l,b,iw,ih,7),null,c+'a0');
      label(v==='free'?'На свободе':v?'В клинке':'В цепях',l+iw/2,b+ih+14,14,c,'center','text',iw);
    }
    const bw=wide?(w-65)/2:w-46,cy=y+h*(wide?.854:.86);
    action('crossNext','Пройти снова',wide?cx-bw/2-6:cx,cy,bw,48,true);
    action('classic','Кампания сверху',wide?cx+bw/2+6:cx,wide?cy:cy+55,bw,48)
  }
  function hud(s){
    const x=pad,top=A.safe.t+(short?28:36),tiny=portrait||short;
    const step=tiny?2.45:3.1,dx=step*9.5,r=x+5*dx;
    box(0,0,W,top+74,gradient(0,0,0,top+74,'#09091bbb','#09091b41','#09091b00'));
    for(let i=0;i<5;i++)vitality(x+i*dx,top-3.5*step,s.hp>i,step);
    if(s.verdict==='blood'){
      const u=x+4*dx+step*4;
      line(u-step*4,top+step*4,u+step*4,top-step*4,'#ff746d',2);
      line(u-step*4,top-step*4,u+step*4,top+step*4,'#ff746d',2)
    }
    const gem=r+14;
    g.save();g.translate(gem,top);g.scale(.6,1);
    diamond(0,0,12,'#fc9139','#421c20',2);diamond(0,-1,8,'#ffe294');diamond(-1,-3,4,'#ffffe8');g.restore();
    g.save();g.shadowColor='#080819';g.shadowBlur=4;g.shadowOffsetY=1.5;
    label(Crossing.count(s)+' / '+s.map.shards.length,gem+16,top+1,tiny?15:18,'#fff0c3','left','mono');
    const text=titles[s.level]+'   '+Crossing.names[s.level];
    label(text,x,top+(tiny?30:37),tiny?17:22,'#fff1d2','left','head',portrait?W-2*x:268);
    const y=top+(tiny?47:57),len=5*dx+83;
    box(x,y,len,2,'#19152c');box(x,y,len*s.hero.x/s.map.width,2,gold);
    for(const a of s.map.markers)diamond(x+len*a.x/s.map.width,y+1,3.8,s.mark>s.map.markers.indexOf(a)?gold:'#84657a','#2e2335');
    diamond(x+len*s.hero.x/s.map.width,y+1,4,'#fff4cd');
    g.restore();
    roundBtn('sound','Звук',W-pad-71,top,A.sound?'audio':'quiet');
    roundBtn('crossPause','Пауза и уровни',W-pad-20,top,'pause');
    const target=Crossing.target(s),enemy=s.map.foes.find(m=>Crossing.exposed(s,m));
    const danger=s.map.foes.find(m=>m.life&&(m.headsman||m.k===4)&&!m.hit&&Math.abs(m.x-s.hero.x)<163);
    if(s.verdict){
      const gift=s.verdict==='blood'?(s.shade?'Тень рядом':'Кровавая волна'):s.ward?'Оберег   '+s.ward+' / 2':'Оберег разбит';
      label(gift,x,y+19,14,s.verdict==='blood'?'#ff9b86':'#ade4da','left','text',len);
    }
    if(!A.touch&&W>=770){
      const instructions=[['A  D','бег',105],['Пробел','прыжок',162],['J','серия',99],['Shift','рывок',129],['E','передать меч',166]];
      let px=(W-661)/2+8;const py=H-A.safe.b-29;
      box(0,py-49,W,88,gradient(0,py-49,0,py+27,'#06061500','#060615e8'));
      for(const [keys,what,w] of instructions){
        const bw=keys.length*8.6+19,active=keys==='E'&&target&&!s.hero.swap||keys==='Shift'&&enemy;
        path(bevel(px,py-13,bw,26,4),active?'#317771':'#101326cd',active?'#91ffee':'#8c8190');
        label(keys,px+bw/2,py+.5,14,active?'#befff2':gold,'center','mono');
        label(what,px+bw+8,py,14,'#ebe3dc');
        px+=w
      }
    }
    if(A.touch)controls(s,!!target);
    if(Crossing.nearWitness(s))summons(s);
    else if(s.textT>0||(!s.hero.swap&&target)||enemy||danger&&!target){
      const hint=A.touch?'Рывок на золотой вспышке':'Shift на золотой вспышке';
      const message=enemy?(A.touch?'Сейчас!  Рывок':'Сейчас!  Shift'):s.textT>0?s.notes:
        !s.hero.swap&&target?(A.touch?'Передай меч кнопкой ◇':'E   Передать меч'):hint;
      const size=portrait?15:16,l=Math.min(W-2*pad,32+message.length*size*.61),cy=portrait?top+113:top+(W<880?71:5);
      g.save();g.globalAlpha=!enemy&&s.textT?Math.min(s.textT*4,1):1;
      path(bevel(W/2-l/2,cy-17,l,34,6),enemy?'#773421':'#131528e8',enemy?gold:'#958a81');
      label(message,W/2,cy+1,size,bone,'center','text',l-17);g.restore()
    }
  }
  function controls(s,canTake){
    const x=A.safe.l+9,right=W-A.safe.r-9,bottom=H-A.safe.b;
    const size=portrait?Math.min(67,(W-A.safe.r-A.safe.l-37)/5.25):short?68:80;
    const y=bottom-size*.5-(portrait?27:short?8:24);
    function control(id,name,glyph,cx,cy,r,cool=0,primary=false){
      const hot=button(id,name,cx-r,cy-r,r*2,r*2)||A.crossHeld?.has(id);
      const ready=id==='bind'&&canTake&&!cool||id==='rush'&&s.map.foes.some(m=>Crossing.exposed(s,m));
      const col=hot?'#ffffff':ready?'#83ffed':primary?'#ffe5ae':'#efe6d3';
      dot(cx,cy,r-2,hot?'#90514ade':ready?'#12685fd6':primary?'#742531db':'#0a0c20ba',cool?'#51465c':col+'b6',1.8);
      if(cool)arc(cx,cy,r-3,1-cool,col,3);
      if(glyph==='up'||glyph==='right'||glyph==='left'){
        g.save();g.translate(cx,cy);
        if(glyph!=='up')g.rotate(glyph==='left'?-PI/2:PI/2);
        path('M-12 5 L0 -7 L12 5 L9 8 L0 -1 L-9 8Z',col,col);g.restore()
      }else icon(glyph,cx,cy,r/30,cool?'#ada0b1':col)
    }
    control('goL','Влево','left',x+size*.5,y,size*.5);
    control('goR','Вправо','right',x+size*1.57,y,size*.5);
    control('leap','Прыжок','up',right-size*.55,y-size*.17,size*.55,0,true);
    control('chop','Удар','blade',right-size*1.68,y,size*.52);
    control('bind','Передать меч','soul',right-size*(portrait?1.69:3.64),y-size*(portrait?1.04:.06),size*.436,s.hero.swap/4.2);
    control('rush','Рывок','dodge',right-size*2.65,y-size*(portrait?.34:.12),size*.43,s.hero.dashCD/.76)
  }
  function menu(s){
    const win=s.mode==='won',wide=!portrait,w=Math.min(W-pad*2,wide?707:426);
    const center=W/2,dy=H-A.safe.b-A.safe.t;
    const height=wide?Math.min(dy-14,short?393:467):Math.min(dy-22,604);
    const y=A.safe.t+(dy-height)/2,left=center-w/2;
    box(0,0,W,H,'#080617b5');
    path(bevel(left,y,w,height,14),'#0c0d1bf7','#b69a71',1.3);
    const top=y+height*.115;
    label(win?s.level===3?'Венец разбит':'Путь пройден':'Пауза',center,top,wide?36:33,bone,'center','head',w-44);
    if(!win){
      const labelX=left+w-68,blood=A.blood?'Кровь вкл.':'Кровь выкл.';
      const hot=button('gore',blood,labelX-52,top-21,104,42);
      path(bevel(labelX-52,top-17,104,34,6),hot?'#5e2330':'#221621','#82525b');
      label(blood,labelX,top,14,A.blood?'#ffb4a1':'#c6afab','center','text',92)
    }
    const line1=win?Crossing.names[s.level]+'    ·    '+Crossing.count(s)+' / '+s.map.shards.length+' осколков':
      A.crossSaved===false?'Хранилище недоступно. Прогресс хранится до закрытия страницы.':(A.touch?'Рывок':'Shift')+' на золотой вспышке даёт встречный удар.';
    label(line1,center,top+34,15,'#e2cbab','center','text',w-39);
    const cols=wide?4:2,gap=10,sw=(w-36-(cols-1)*gap)/cols;
    const sh=height*(wide?.305:.18),row=y+height*(wide?.28:.232);
    for(let i=0;i<4;i++){
      const x=left+18+i%cols*(sw+gap),v=row+floor(i/cols)*(sh+gap);
      const hot=button('route'+i,Crossing.names[i],x,v,sw,sh);
      g.save();g.imageSmoothingEnabled=false;
      const ratio=sw/(sh-26),iw=Math.min(1252,310*ratio),sx=clamp(1252*[.305,.359,.52,.662][i]-.5*iw,1,1253-iw);
      g.drawImage(art.distance,sx,[1,314,627,941][i],iw,310,x,v,sw,sh-26);
      box(x,v+sh-26,sw,26,hot?'#552133':'#201c2b');
      label(Crossing.names[i],x+sw/2,v+sh-13,14,bone,'center','text',sw-9);
      if(s.book.maps[i]?.cleared){dot(x+15,v+14,12,ink);icon('crown',x+15,v+14,.58,gold)}
      g.strokeStyle=hot?'#fff2ce':i===s.level?gold:'#554a54';g.lineWidth=i===s.level?2.5:1;g.strokeRect(x,v,sw,sh);g.restore()
    }
    const msg=win?(s.verdict==='free'?'Свидетель на свободе.':s.verdict?'Клинок забрал душу свидетеля.':'Свидетель остался в цепях.'):
      (A.touch?'Коснись портрета':'Нажми F')+' у клетки в начале пути.';
    label(msg,center,y+height*(wide?.658:.677),14,'#e5d8c8','center','text',w-42);
    const a=win?s.level===3?'Пройти снова':'Дальше':'Продолжить',bw=wide?Math.min(280,(w-54)/2):w-50;
    const cy=y+height*(wide?.827:.787),h=wide?51:49;
    action(win?'crossNext':'crossResume',a,wide?center-bw/2-7:center,cy,bw,h,true);
    action('classic','Кампания сверху',wide?center+bw/2+7:center,wide?cy:cy+h+10,bw,h)
  }
  function render(s){
    const w=clamp(Math.round(W/H*(A.touch&&!portrait?321:288)),256,626),h=Math.round(w*H/W);
    const surface=Panorama.paint(s,w,h,s.clock,reduced,false,A.touch,A.blood);
    g.save();g.imageSmoothingEnabled=false;g.drawImage(surface,0,0,W,H);g.restore();
    if(A.page==='crossPause')menu(s);
    else if(s.mode==='hearing')hearing(s);
    else if(s.mode==='won'&&s.level===3)epilogue(s);
    else if(s.mode==='won')menu(s);else hud(s)
  }
  return {render}
})();
