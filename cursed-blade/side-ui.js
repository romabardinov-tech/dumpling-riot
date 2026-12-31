/* Interface for the side view. The whole landscape is sampled on one native grid. */
const SideUI=(()=>{
  'use strict';
  const titles=['I','II','III','IV'];
  const masks=['01100110','12211221','13222221','12222221','01222210','00122100','00011000'];
  function vitality(x,y,full,step){
    const colors=['','#160e26',full?'#ed4257':'#4a455d',full?'#ffcdad':'#73677c'];
    for(let i=0;i<7;i++)for(let j=0;j<8;j++){
      const n=+masks[i][j];if(n)box(x+j*step,y+i*step,step+.2,step+.2,colors[n])
    }
  }
  function hud(s){
    const x=pad,top=A.safe.t+(short?28:36),tiny=portrait||short;
    const step=tiny?2.45:3.1,dx=step*9.5,r=x+5*dx;
    box(0,0,W,top+74,gradient(0,0,0,top+74,'#09091bbb','#09091b41','#09091b00'));
    for(let i=0;i<5;i++)vitality(x+i*dx,top-3.5*step,s.hp>i,step);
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
    const target=Crossing.target(s);
    if(!A.touch&&W>=770){
      const instructions=[['A  D','бег',105],['Пробел','прыжок',162],['J','удар',99],['Shift','рывок',129],['E','передать меч',166]];
      let px=(W-661)/2+8;const py=H-A.safe.b-29;
      box(0,py-49,W,88,gradient(0,py-49,0,py+27,'#06061500','#060615e8'));
      for(const [keys,what,w] of instructions){
        const bw=keys.length*8.6+19,active=keys==='E'&&target&&!s.hero.swap;
        path(bevel(px,py-13,bw,26,4),active?'#317771':'#101326cd',active?'#91ffee':'#8c8190');
        label(keys,px+bw/2,py+.5,14,active?'#befff2':gold,'center','mono');
        label(what,px+bw+8,py,14,'#ebe3dc');
        px+=w
      }
    }
    if(A.touch)controls(s,!!target);
    if(s.textT>0||(!s.hero.swap&&target)){
      const message=s.textT>0?s.notes:A.touch?'Передай меч кнопкой ◇':'E   Передать меч';
      const size=portrait?15:16,l=Math.min(W-2*pad,32+message.length*size*.61),cy=portrait?top+91:top+4;
      g.save();g.globalAlpha=s.textT?Math.min(s.textT*4,1):1;
      path(bevel(W/2-l/2,cy-17,l,34,6),'#131528c9','#958a81');
      label(message,W/2,cy+1,size,bone,'center','text',l-17);g.restore()
    }
  }
  function controls(s,canTake){
    const x=A.safe.l+9,right=W-A.safe.r-9,bottom=H-A.safe.b;
    const size=portrait?Math.min(67,(W-A.safe.r-A.safe.l-37)/5.25):short?68:80;
    const y=bottom-size*.5-(portrait?27:short?8:24);
    function control(id,name,glyph,cx,cy,r,cool=0,primary=false){
      const hot=button(id,name,cx-r,cy-r,r*2,r*2)||A.crossHeld?.has(id);
      const ready=id==='bind'&&canTake&&!cool;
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
    const line1=win?Crossing.names[s.level]+'    ·    '+Crossing.count(s)+' / '+s.map.shards.length+' осколков':
      A.crossSaved===false?'Хранилище недоступно. Прогресс хранится до закрытия страницы.':'Держи прыжок дольше, чтобы перелететь пропасть.';
    label(line1,center,top+34,15,'#e2cbab','center','text',w-39);
    const cols=wide?4:2,gap=10,sw=(w-36-(cols-1)*gap)/cols;
    const sh=height*(wide?.305:.18),row=y+height*(wide?.28:.232);
    for(let i=0;i<4;i++){
      const x=left+18+i%cols*(sw+gap),v=row+floor(i/cols)*(sh+gap);
      const hot=button('route'+i,Crossing.names[i],x,v,sw,sh);
      g.save();g.imageSmoothingEnabled=false;
      const ratio=sw/(sh-26),iw=Math.min(1252,310*ratio),sx=clamp(1252*[.313,.276,.513,.662][i]-.5*iw,1,1253-iw);
      g.drawImage(art.distance,sx,[1,315,628,942][i],iw,310,x,v,sw,sh-26);
      box(x,v+sh-26,sw,26,hot?'#552133':'#201c2b');
      label(Crossing.names[i],x+sw/2,v+sh-13,14,bone,'center','text',sw-9);
      if(s.book.maps[i]?.cleared){dot(x+15,v+14,12,ink);icon('crown',x+15,v+14,.58,gold)}
      g.strokeStyle=hot?'#fff2ce':i===s.level?gold:'#554a54';g.lineWidth=i===s.level?2.5:1;g.strokeRect(x,v,sw,sh);g.restore()
    }
    const msg=win?'Можно вернуться на любой пройденный участок.':'Фонари сохраняют путь. Десять осколков вернут сердце.';
    label(msg,center,y+height*(wide?.658:.677),14,'#e5d8c8','center','text',w-42);
    const a=win?s.level===3?'Пройти снова':'Дальше':'Продолжить',bw=wide?Math.min(280,(w-54)/2):w-50;
    const cy=y+height*(wide?.827:.787),h=wide?51:49;
    action(win?'crossNext':'crossResume',a,wide?center-bw/2-7:center,cy,bw,h,true);
    action('classic','Кампания сверху',wide?center+bw/2+7:center,wide?cy:cy+h+10,bw,h)
  }
  function render(s){
    const w=clamp(Math.round(W/H*(A.touch&&!portrait?321:288)),256,626),h=Math.round(w*H/W);
    const surface=Panorama.paint(s,w,h,s.clock,reduced,false,A.touch);
    g.save();g.imageSmoothingEnabled=false;g.drawImage(surface,0,0,W,H);g.restore();
    if(A.page==='crossPause'||s.mode==='won')menu(s);else hud(s)
  }
  return {render}
})();
