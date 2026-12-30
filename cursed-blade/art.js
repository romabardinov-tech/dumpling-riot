/* Canvas artwork. World coordinates remain independent of UI scale. */
const {roles,gifts,zones,endings,runes,clamp,dist,angle,TAU,rng,point}=Blade;
const gold='#ecc580',bone='#f5ecd7',snow=bone,ruby='#fa5157',red='#ff8171',muted='#c4bab0',ink='#101016',mono='Menlo,Consolas,monospace';
let g,W,H,portrait,short,pad,art={},clock=0,reduced=false,zoom=1,cam={x:0,y:0};
const {cos,sin,abs,PI,floor}=Math;
const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
function path(d,fill,stroke,width=1) {
  const shape=typeof d==='string'?new Path2D(d):d;
  if(fill){g.fillStyle=fill;g.fill(shape)}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke(shape)}
}
function line(x,y,xx,yy,c,w=1){
  g.beginPath();g.moveTo(x,y);g.lineTo(xx,yy);g.strokeStyle=c;g.lineWidth=w;g.stroke()
}
function oval(x,y,w,h,c,outline,lw=1){
  g.beginPath();g.ellipse(x,y,w,h,0,0,TAU);
  if(c){g.fillStyle=c;g.fill()}
  if(outline){g.strokeStyle=outline;g.lineWidth=lw;g.stroke()}
}
function dot(x,y,r,c,outline,lw){oval(x,y,r,r,c,outline,lw)}
function arc(x,y,r,t,c,w=2,from=-PI/2){
  if(t<=0)return;
  g.beginPath();g.arc(x,y,r,from,from+t*TAU);g.strokeStyle=c;g.lineWidth=w;g.stroke();
}
function gradient(x1,y1,x2,y2,...colors){
  const v=g.createLinearGradient(x1,y1,x2,y2);
  colors.forEach((c,i)=>v.addColorStop(i/(colors.length-1),c));return v
}
function glow(x,y,r,c,a=.48) {
  const v=g.createRadialGradient(x,y,0,x,y,r);v.addColorStop(0,c);v.addColorStop(1,c+'00');
  g.save();g.globalAlpha*=a;box(x-r,y-r,r*2,r*2,v);g.restore()
}
function bevel(x,y,w,h,r=6){
  const b=new Path2D();b.moveTo(x+r,y);b.lineTo(x+w,y);b.lineTo(x+w,y+h-r);
  b.lineTo(x+w-r,y+h);b.lineTo(x,y+h);b.lineTo(x,y+r);b.closePath();return b
}
function label(t,x,y,size,c=snow,align='left',type='text',limit=9999){
  g.font=(type==='head'?'700 '+size+'px BladeTitle, Georgia, serif':size+'px '+(type==='mono'?mono:'Cabin, sans-serif'));
  g.fillStyle=c;g.textAlign=align;g.textBaseline='middle';
  g.fillText(t,x,y,limit);
  return g.measureText(t).width;
}
function spaced(str,x,y,size,color,spacing=2,align='left'){
  g.font=size+'px '+mono;g.fillStyle=color;g.textAlign='left';g.textBaseline='middle';
  const step=g.measureText('М').width+spacing;
  if(align==='center')x-=(step*str.length-spacing)/2;
  if(align==='right')x-=step*str.length-spacing;
  for(const a of str){g.fillText(a,x,y);x+=step}
}
function cover(img,dx,dy,w,h,ax=.5,ay=.5,k=1) {
  if(!img||!img.width)return;
  const scale=Math.max(w/img.width,h/img.height)*k;
  const w1=img.width*scale,h1=img.height*scale;
  g.drawImage(img,dx+(w-w1)*ax,dy+(h-h1)*ay,w1,h1)
}
const sheets=[
  [27,5,338,404,.58],[418,0,373,409,.60],[856,2,342,409,.62],
  [13,413,353,408,.57],[419,414,392,407,.52],[838,412,389,409,.55],
  [1,824,381,429,.56],[402,822,399,432,.63],[842,832,369,420,.58]
];
function diamond(x,y,r,fill,edge,w=1){
  g.save();g.translate(x,y);g.rotate(PI/4);const k=r*.7071;
  if(fill)box(-k,-k,2*k,2*k,fill);
  if(edge){g.lineWidth=w;g.strokeStyle=edge;g.strokeRect(-k,-k,2*k,2*k)}
  g.restore()
}
function badge(k,x,y,r,border=gold){
  const [u,v,w,h,hx]=sheets[k];
  dot(x,y,r+3,'#07090e',border,1);dot(x,y,r,'#282630',border+'88',1);
  g.save();g.beginPath();g.arc(x,y,r-1,0,TAU);g.clip();
  const scale=r*3.65/h;
  g.drawImage(art.cast,u,v,w,h,x-hx*w*scale,y-r*.94,w*scale,h*scale);
  g.restore()
}
function sword(x,y,a,k=1,hot=true){
  g.save();g.translate(x,y);g.rotate(a);g.scale(k,k);
  const blade=hot?'#ff5257':'#9ab9d4';
  if(hot)glow(29,0,32,'#ff081f',.36);
  path('M7 -4 L17 -6 L53 -3 L69 0 L53 3 L17 6 L7 4Z','#333641','#f7dec6',1.2);
  path('M12 0 L17 -5 L53 -3 L66 0Z',hot?'#81232e':'#c3cad0');
  path('M10 0 L17 -1 L54 -1 L65 0 L49 1 L15 2Z',blade);
  line(-11,0,8,0,'#1d0f0d',5);line(-11,0,8,0,'#d7ad73',2);
  path('M5 0 Q7 -11 0 -15 Q10 -16 13 -4 L20 0 L13 4 Q10 16 0 15 Q7 11 5 0Z','#7e5331','#ffdc90',1);
  diamond(10,0,4,hot?'#e9163f':'#708894','#fff0bc');diamond(-11,0,3,gold);g.restore()
}
function sigil(x,y,r,c,t,n=4){
  g.save();g.translate(x,y);g.rotate(t);
  dot(0,0,r,null,c+'66');dot(0,0,r*.85,null,c+'99');
  diamond(0,0,r*.98,null,c+'99');
  for(let i=0;i<n;i++){g.rotate(TAU/n);diamond(0,r,3,c);line(0,r*.69,0,r*1.1,c+'bb',1)}
  g.restore()
}
const ash=(()=>{const r=rng(365);return Array.from({length:155},()=>[r(),r(),r(),r()])})();
function dust(t,menu,zone){
  if(reduced)return;
  g.save();
  for(let i=0;i<(menu?96:70);i++){
    const [a,b,m,d]=ash[i],z=1+m*1.4;
    const x=(a*W+t*9*z+sin(t+i)*17+W)%W,y=(b*H-t*24*z+H*2000)%H;
    const c=menu||zone>1?(i%4?'#ec653a':'#ffe19b'):zone?'#6efbcf':'#b0c1dc';
    g.globalAlpha=(.22+d*.66)*(.65+.35*sin(t*2+i));
    if(!menu&&!zone)line(x,y,x-5,y+14,c,.65);
    else{box(x,y,z*.76,z*1.3,c);if(m>.78)glow(x,y,6,c,.68)}
  }
  g.restore()
}
const figs=[89,101,96,98,105,95,111,125,94];
function heightOf(a){return figs[a.k]*(a.rank===1?1.13:a.rank===2?1.15:1)}
function tell(a){
  if(!a.wind||!a.alive)return;
  const u=1-a.wind/a.windMax,c='#ff614a';
  g.save();g.translate(a.x,a.y);g.rotate(a.aim);
  if(a.spell==='arrow'){
    for(let i=a.rank||a.k===3?-1:0;i<=(a.rank||a.k===3?1:0);i++){
      g.save();g.rotate(i*.24);
      line(11,0,516,0,'#fe493237',12);line(11,0,511*u,0,'#ff9983',2);g.restore()
    }
  }else if(a.spell==='nova'){
    dot(0,0,195,'#fa292f34',c,2);dot(0,0,195*u,'#fb583533',c)
  }else{
    const r=a.rank===2?164:a.k===4?142:117;
    g.beginPath();g.moveTo(0,0);g.arc(0,0,r,-1.21,1.21);g.closePath();
    g.fillStyle='#ff342b45';g.fill();g.strokeStyle=c;g.lineWidth=1.5;g.stroke();
    arc(0,0,r*u,2.42/TAU,'#ffb08d',2,-1.21)
  }
  g.restore()
}
function soldier(a,s,isPlayer,linked,still=false){
  const [u,v,w,h,hx]=sheets[a.k];
  const high=heightOf(a),wide=high*w/h,t=reduced?0:clock;
  const stride=still||reduced?0:sin(a.stride)*a.walk,att=a.swipe/.28;
  const fall=isPlayer&&s.fall?s.fall.t:0;
  const shift=att?sin(att*PI)*6:a.wind?-4:0;
  const bob=sin(t*3+a.id)*1.1+abs(stride)*2.3;
  const hue=isPlayer?gold:linked?'#aaf4fb':a.rank?gold:roles[a.k].color;
  g.save();g.translate(a.x,a.y);
  oval(0,2,high*.38,high*.115,'#0303078a');
  if(isPlayer&&!fall){
    oval(0,0,39,14,'#dc262936','#ffd98c',1.7);
    if(s.rage)glow(0,-37,87,'#ed240d',.54)
  }
  if(linked||a.rank){
    g.save();g.scale(1,.4);sigil(0,2,a.rank?52:42,hue,t*.52);g.restore();
    glow(0,-high*.4,high*.74,hue,.17)
  }
  if(a.shield>.22&&!fall){dot(0,-high*.45,high*.61,'#8bdfff0c','#afddff94',1.5);arc(0,-high*.45,high*.61,.27,'#deffff',2.4,t*3)}
  if(fall>.27){g.restore();return}
  g.save();g.scale(a.dir,1);g.translate(shift,0);
  if(fall){g.globalAlpha*=Math.max(0,1-fall/.27);g.rotate(-fall*4)}
  if(a.hit>.09)g.globalAlpha*=.74;
  // Independent stride for the boots, torso leans into the attack. Keep the hem on the hips.
  const part=floor(h*.764),upper=part*high/h,lower=high-upper;
  g.save();g.translate(0,-high-bob);g.rotate(.017*stride+.047*att);
  g.drawImage(art.cast,u,v,w,part+2,-hx*wide,0,wide,upper+1.25);
  g.restore();
  const split=floor(w*hx);
  for(const leg of [-1,1]){
    const cut=leg<0?0:split,sw=leg<0?split:w-split;
    const active=stride*leg;
    g.save();g.translate(-hx*wide+cut*wide/w,-lower-bob);
    g.transform(1,0,.19*active,1,0,0);
    g.drawImage(art.cast,u+cut,v+part,sw,h-part,0,0,sw*wide/w,lower+bob-Math.max(0,active)*6);
    g.restore()
  }
  g.restore();
  if(!fall){
    const sw=a.swipe?Math.sin((.5-att)*PI)*1.42*a.swing:0;
    const aim=a.swipe?a.aim+sw:a.wind?a.aim+a.dir*-1.12:a.dir>0?-.92:PI+.92;
    const sx=a.dir*high*.27,sy=-high*.37-bob;
    if(isPlayer||![2,3,5].includes(a.k))sword(sx,sy,aim,isPlayer?1.01:a.rank?.94:.72,isPlayer);
    else if(a.k===2){
      g.save();g.translate(sx,sy);g.scale(a.dir,1);
      path('M-3 -32 Q26 -1 -3 32',null,'#261408',5);
      path('M-3 -32 Q26 -1 -3 32',null,'#f2cd88',2);line(-3,-32,-3,32,'#f4e3c9');g.restore()
    }else{
      line(sx+5*a.dir,sy+22,sx-4*a.dir,sy-29,'#442d24',4);
      line(sx+5*a.dir,sy+22,sx-4*a.dir,sy-29,gold,1);
      glow(sx-4*a.dir,sy-30,20,hue,.8);diamond(sx-4*a.dir,sy-30,7,hue,bone)
    }
  }
  if(a.stun>.35)glow(0,-high*.51,76,'#98eaff',.51);
  if(a.hit>.02)glow(0,-high*.58,58,'#ff6557',.56);
  g.restore()
}
function lifeline(a,linked,s){
  if(!a.alive)return;
  const w=a.rank?95:52,x=a.x-w/2,y=a.y-heightOf(a)-14;
  const eligible=Blade.eligible(a)&&s.spirits>0;
  const c=a.rank?gold:'#ed5960';
  if(!a.rank&&!a.awake&&!linked&&dist(a,s.hero)>338)return;
  if(a.rank||linked){
    const t=linked?'◆ '+roles[a.k].name:a.rank===2?'Венценосец':'Страж печати';
    g.save();g.shadowColor='#080609';g.shadowBlur=5;
    label(t,a.x,y-13,14,linked?'#c8ffff':bone,'center','text');g.restore()
  }
  box(x-1,y-1,w+2,7,'#0c090ef7');box(x,y,w,4,'#46303a');box(x,y,w*a.hp/a.maxHp,4,eligible&&linked?'#86f5ed':c);
  if(a.rank)diamond(x+Blade.limit(a)*w,y+2,4,eligible?'#86f5ed':'#181314',gold);
  if(a.wind)diamond(a.x,y-(a.rank||linked?30:10),5,'#ff3e20','#ffd190')
}
function gatePaint(t,s){
  const color=t.locked?'#c17e75':s.seals.includes(t.id)?'#aab7bf':gold;
  const pulse=reduced?0:sin(clock*3);
  g.save();g.translate(t.x,t.y);g.scale(1,.53);sigil(0,0,45,color,reduced?0:clock*.36,8);
  if(s.gateHold&&s.gateId===t.id)arc(0,0,49,s.gateHold/.52,'#fff4c9',5);
  g.restore();glow(t.x,t.y-10,74,color,.29);
  box(t.x-23,t.y-89,46,87,gradient(0,t.y-89,0,t.y,'#ffdb8100',color+'38'));
  diamond(t.x,t.y-32+pulse*3,11,'#181524',color,1.3);
  if(t.locked){
    box(t.x-3.5,t.y-33,7,6,color);arc(t.x,t.y-33,3,.5,color,1,PI)
  }else diamond(t.x,t.y-32+pulse*3,4,color);
  if((t.y-cam.y)*zoom>157+A.safe.t&&(t.y-cam.y)*zoom<H-146-A.safe.b&&(t.x-cam.x)*zoom>95&&(t.x-cam.x)*zoom<W-95){
    const name=zones[t.id].name;
    path(bevel(t.x-87,t.y-84,174,25,4),'#0a0a11da',color+'99');
    label(name,t.x,t.y-71,14,color,'center','text',161)
  }
}
function fxEvents(effects,e){
  const r=rng(631+Math.round(e.x*e.y));
  const push=(id,life,patch={})=>effects.push({...e,id,age:0,life,...patch});
  if(['hurt','damage','heal'].includes(e.id))push('number',.69,{color:e.id==='heal'?'#9dfbb5':e.id==='damage'?'#ff7b71':'#fff4d3',sign:e.id==='heal'?'+':'−'});
  if(['hurt','damage','down','claim','drop','dash'].includes(e.id)&&!reduced){
    for(let i=0;i<(e.id==='down'||e.id==='claim'?24:10);i++){
      const a=r()*TAU,d=34+r()*124;
      push('spark',.18+r()*.4,{vx:d*cos(a),vy:d*sin(a)-50,color:e.id==='claim'||e.id==='dash'?gold:i%2?'#ffda82':'#fc4938'})
    }
  }
  if(e.id==='swing'||e.id==='cut')push(e.id,.236);
  if(e.id==='burst'||e.id==='claim'||e.id==='seal'||e.id==='threshold')push('shock',.48,{color:e.color||gold,radius:e.radius||140})
}
function effectsPaint(list){
  for(const e of list){
    const u=e.age/e.life;
    g.save();g.globalAlpha=clamp(1-u*u,0,1);g.translate(e.x,e.y-35);
    if(e.id==='spark'){
      const x=e.vx*e.age,y=e.vy*e.age+80*e.age**2;
      line(x,y,x-e.vx*.052,y-e.vy*.052,e.color,2.7-u*2)
    }else if(e.id==='number'){
      g.shadowColor='#16080a';g.shadowBlur=5;
      label(e.sign+e.n,13,-41-42*u,23,e.color,'center','head')
    }else if(e.id==='shock'){
      g.scale(1,.71);dot(0,0,e.radius*(1-(1-u)**3),e.color+'26',e.color,4*(1-u)+.5)
    }else{
      const k=e.id==='cut'?'#ff9572':'#ffce87';
      g.rotate(e.a);g.scale(1,e.side*.78);
      const r=(e.id==='cut'?90:e.wide?138:116)*(.84+.21*u);
      const arcLen=e.wide?TAU:2.68;
      const start=-arcLen*.5+u*.36,span=arcLen*clamp(u*2.9+.3,0,1);
      arc(0,0,r,span/TAU,'#fc1d3c50',25,start);arc(0,0,r,span/TAU,k,3,start);
      arc(0,0,r*.92,span/TAU,'#fffad191',1,start)
    }
    g.restore()
  }
}
function battlefield(s,effects){
  const h=s.hero,fall=s.fall;
  zoom=Math.max(W/1196,H/1150,portrait?.815:short?.82:1.11);
  const w=W/zoom,l=H/zoom;
  const frame=(v,d)=>d>1200?(1200-d)/2:clamp(v-d/2,-5,1205-d);
  // Give the knight some breathing room on the first narrow screen.
  const lead=portrait&&s.zone===0?clamp((590-h.x)*.18,0,34):0;
  cam.x=frame(h.x+lead,w);
  const ceiling=Math.min(0,118-((portrait?208:short?141:178)+A.safe.t)/zoom);
  const floorPad=A.touch?(portrait?198:148):95;
  cam.y=clamp(h.y-l*(portrait?.465:.53),ceiling,Math.max(1200-l,1107-(H-floorPad-A.safe.b)/zoom));
  g.save();g.scale(zoom,zoom);g.translate(-cam.x,-cam.y);
  if(!reduced&&s.shake)g.translate(cos(clock*149)*s.shake*22,sin(clock*183)*s.shake*20);
  box(-400,-400,2000,2000,'#0c0b10');
  const sx=(s.zone%2)*627+1,sy=floor(s.zone/2)*627+1;
  if(cam.y<0||cam.y+l>1200){
    g.save();g.globalAlpha=.27;
    if(cam.y<0)g.drawImage(art.lands,sx,sy,625,31,0,-252,1200,252);
    if(cam.y+l>1200)g.drawImage(art.lands,sx,sy+594,625,31,0,1200,1200,260);
    g.restore()
  }
  g.drawImage(art.lands,(s.zone%2)*627+1,floor(s.zone/2)*627+1,625,625,0,0,1200,1200);
  box(0,0,1200,1200,'#0f0b1336');
  if(cam.y<0)box(0,-7,1200,90,gradient(0,-7,0,83,'#0c0b10ed','#0c0b1000'));
  if(cam.y+l>1200)box(0,1118,1200,90,gradient(0,1118,0,1208,'#0c0b1000','#0c0b10ed'));
  const lamps=[[[106,350],[917,740]],[[342,185],[842,765],[145,795]],[[347,140],[840,122],[1002,974]],[[384,120],[790,120],[1074,754],[89,752]]][s.zone];
  for(const [x,y] of lamps)glow(x,y,113+cos(clock*4.6+x)*12,zones[s.zone].tint,.21);
  const mobs=Blade.enemies(s),link=s.spirits&&s.state==='play'?Blade.target(s):null;
  for(const door of Blade.gates(s))gatePaint(door,s);
  if(s.kingTaken&&s.zone===3&&!mobs.length){sigil(603,239,54,gold,clock*.4);glow(603,238,93,gold)}
  for(const m of mobs)tell(m);
  if(link){
    const a=angle(h,link),p=point(h,a,38),q=point(link,a,-33);
    g.setLineDash([6,7]);g.lineDashOffset=-clock*25;line(p.x,p.y-2,q.x,q.y-2,'#aefff5c9',1.85);g.setLineDash([])
  }
  const all=[...mobs,h].sort((a,b)=>a.y-b.y);
  for(const a of all)soldier(a,s,a===h,a===link);
  for(const m of mobs)lifeline(m,link===m,s);
  if(!fall){
    const y=h.y-heightOf(h)-11+sin(clock*3)*1.7;
    diamond(h.x,y,6,'#ffd899','#76271e',1.3)
  }else{
    glow(h.x,h.y-34,119,'#ff183e',.8);sword(h.x,h.y-78,PI/2,1.17);
    sigil(h.x,h.y,45+fall.t*32,'#ff7064',fall.t*5)
  }
  for(const a of s.arrows){
    g.save();g.translate(a.x,a.y-29);g.rotate(a.a);
    line(-31,0,0,0,a.friendly?a.color:'#ff543a',4);line(-18,0,4,0,'#fff1c1',1.7);
    glow(0,0,17,a.color,.7);diamond(1,0,5,a.friendly?'#fff8cd':'#ff7259');g.restore()
  }
  effectsPaint(effects);g.restore();
  dust(clock,false,s.zone);
  const vignette=g.createRadialGradient(W/2,H/2,Math.min(W,H)*.24,W/2,H/2,Math.hypot(W,H)*.54);
  vignette.addColorStop(0,'#08080f00');vignette.addColorStop(1,'#06040ab5');
  box(0,0,W,H,vignette);
  if(h.hit)box(0,0,W,H,'rgba(200,20,20,'+h.hit*.52+')');
  if(s.entry)box(0,0,W,H,'rgba(10,6,9,'+s.entry+')')
}
