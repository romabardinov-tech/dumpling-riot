/* Small actor-sized pixel sprites, drawn to transparent cells once.
   Ground symbols remain under the actors. Scenery uses their depth order. */
const Relics=(()=>{
  'use strict';
  const cells=new Map(),scale=2.65;
  const dark='#100d20',edge='#362037',metal='#5c6281',steel='#b1c2ce',
    bark='#502435',wood='#894337',tan='#be7043',oak='#f1ab5b',sun='#ffe78b',mint='#84ffef';
  function draw(q,kind,on){
    const r=(x,y,w,h,c)=>{q.fillStyle=c;q.fillRect(x,y,w,h)};
    const stair=(x,y,n,dir,c)=>{
      for(let j=0;j<n;j++)r(x+dir*j,y-j,2,2,c)
    };
    const plate=(x,y,w,h,c,light)=>{
      r(x-1,y-1,w+2,h+2,dark);r(x,y,w,h,c);r(x,y,w,1,light);r(x,y,1,h-1,light)
    };
    const band=(x,y,w,c=metal,b=steel)=>{
      r(x-1,y-1,w+2,5,dark);r(x,y,w,3,c);r(x+1,y,w-2,1,b);
      for(const j of [x+2,x+w-4])r(j,y+1,2,2,dark)
    };
    const moon=(x,y)=>{
      const mask=['..xxxx...','.xxxx....','xxxx.....','xxxx.....','xxxx....x','xxxxx..xx','.xxxxxxx.','..xxxxx..'];
      for(let i=0;i<mask.length;i++)for(let j=0;j<mask[i].length;j++)if(mask[i][j]==='x')r(x+j,y+i,1,1,'#e1fff7')
    };
    if(kind==='boards'||kind==='crate'){
      const wide=kind==='boards',k=wide?19:13;
      for(const x of [-k+1,k-6]){
        if(wide){plate(x,-29,6,30,bark,tan);band(x-1,-27,8)}
      }
      r(-k,-21,k*2,21,dark);
      for(let j=0;j<3;j++){
        const w=k*2+(wide?7:0),x=-k-(wide?j%2?1:6:0),y=-21+7*j;
        plate(x,y,w,6,j%2?wood:'#703537',j?tan:oak);
        r(x+4,y+3,7+j*3,1,bark);r(x+w-9,y+2,6,1,tan);
        r(x+1,y+1,2,2,steel);r(x+w-3,y+1,2,2,steel)
      }
      for(let i=0;i<20;i++){
        const x=-(wide?16:12)+Math.round(i*(wide?1.47:1)),y=-i-1;
        r(x,y,7,1,dark);r(x+1,y,4,1,tan);r(x+1,y,1,1,oak)
      }
      if(wide){
        plate(-7,-21,14,15,'#174554','#54cfcb');
        r(-6,-19,12,12,'#103043');moon(-4,-18);
        for(const x of [-20,16])r(x,-18,3,2,oak)
      }
    }else if(kind==='barrel'){
      r(-10,-25,20,25,dark);r(-12,-21,24,17,dark);
      r(-9,-24,18,23,wood);r(-11,-20,22,15,bark);
      for(let i=-9;i<10;i+=5){r(i,-21,4,18,wood);r(i,-21,1,18,tan)}
      band(-11,-19,22);band(-11,-8,22);
      r(-8,-26,16,5,oak);r(-6,-25,12,3,bark);r(-6,-25,12,1,wood)
    }else if(kind==='gold'||kind==='urn'){
      const a=kind==='gold',b=a?'#8f431d':'#43335c',c=a?'#dc8527':'#8460a1',d=a?'#ffcd50':'#c6a9da';
      plate(-6,-3,13,3,b,d);plate(-5,-27,11,13,b,d);
      for(let j=0;j<16;j++){
        const k=Math.round(5+5*sin(j/15*PI)),y=j-19;
        r(-k-2,y,k*2+4,1,dark);r(-k,y,k*2,1,b);r(-k+1,y,k+2,1,c);
        r(-k+2,y,2,1,d)
      }
      band(-8,-27,16,c,d);band(-11,-13,23,c,d);r(-6,-28,12,2,edge);
      r(-2,-15,5,6,bark);r(-1,-14,3,4,a?'#ff5242':'#82f8fd');
      r(-1,-14,2,1,sun)
    }else if(kind==='lamp'){
      plate(-6,-3,13,3,metal,steel);plate(-3,-8,7,5,edge,tan);
      plate(-2,-28,5,22,dark,metal);r(0,-29,1,19,tan);
      plate(-7,-40,15,16,edge,oak);
      r(-5,-38,11,12,on?'#ff7925':'#25365a');
      r(-4,-36,8,9,on?sun:'#415478');
      r(-3,-35,3,8,on?'#fffee0':'#6789a3');
      for(const x of [-5,3])r(x,-39,1,14,wood);
      for(let j=0;j<7;j++){
        r(-9+j,-40-j,19-2*j,1,dark);r(-6+j,-40-j,11-j,1,metal);r(-6+j,-40-j,2,1,oak)
      }
      r(-1,-49,3,4,tan);r(-1,-49,2,2,sun);band(-8,-26,17,wood,oak)
    }else if(kind==='cage'){
      plate(-4,-34,8,10,wood,sun);plate(-13,-3,26,4,wood,sun);
      r(-11,-22,22,19,'#171725ac');
      for(let i=-2;i<3;i++){r(i*5-1,-20,3,17,dark);r(i*5,-21,1,18,oak)}
      for(let j=0;j<9;j++){r(-12+j,-21-j,25-2*j,2,edge);r(-11+j,-21-j,2,2,oak)}
      band(-13,-22,26,wood,oak);band(-13,-6,26,wood,oak);
      r(-2,-14,5,5,mint);r(-5,-15,11,2,'#a2ffeda1')
    }else if(kind==='chest'){
      const c=on?oak:metal,d=on?sun:steel;
      const y=on===2?-29:-23;
      plate(-17,y,34,16,wood,d);r(-15,y+2,30,10,on===2?dark:bark);
      for(let j=0;j<3;j++)r(-15,y+1+j*3,30,2,on===2?'#351528':wood);
      plate(-18,-13,36,13,bark,c);r(-15,-11,30,8,wood);
      for(const x of [-15,10]){
        plate(x,y,5,-y-1,tan,d);r(x+1,y+1,2,-y-4,c);r(x+2,-5,2,2,d)
      }
      band(-18,-15,36,c,d);plate(-4,-15,9,10,tan,d);r(-1,-12,3,5,edge);
      if(on===2)for(let j=0;j<10;j++)r(-12+j*2,-16-j%3,4,2,j%2?oak:sun)
    }else if(kind==='stairs'){
      r(-22,-7,44,16,dark);r(-19,-11,38,24,dark);
      for(let j=0;j<5;j++){
        const x=21-j,y=-9+j*5;
        r(-x,y,2*x,2,'#323757');r(-x,y,2*x,1,['#acccbb','#6e958e','#53626e','#43394e','#1a2037'][j]);
        for(let side of [-1,1]){r(side*x-2,y-2,5,5,metal);r(side*x-2,y-2,5,1,steel)}
      }
      stair(-17,11,5,1,steel)
    }
  }
  function stamp(kind,x,y,on=0){
    const key=kind+'_'+on;
    if(!cells.has(key)){
      const c=document.createElement('canvas');c.width=56;c.height=66;
      const q=c.getContext('2d');q.translate(28,51);draw(q,kind,on);cells.set(key,c)
    }
    g.save();g.translate(Math.round(x),Math.round(y));g.scale(scale,scale);
    g.imageSmoothingEnabled=false;g.drawImage(cells.get(key),-28,-51);g.restore()
  }
  function beam(x,y,c,t,k=1){
    const h=(46+sin(t*3)*6)*k;
    glow(x,y-9,88*k,c,.21+.06*cos(t*4));
    for(let i=0;i<6;i++){
      const u=(t*.61+i*.172)%1;
      box(x+sin(i*4.6+t)*19,y-5-u*h,2+(i%2),3,c)
    }
  }
  function floor(s,t){
    const r=Trails.route(s),p=Trails.state(s);
    if(Trails.opened(s)){
      const a=s.side?Trails.exit:r.door,c=s.side?gold:mint;
      stamp('stairs',a.x,a.y);
      glow(a.x,a.y,83,c,.35+.08*sin(t*4));
      g.save();g.translate(a.x,a.y);g.scale(1,.52);
      dot(0,0,66,null,c+'83',2);
      if(s.pathHold)arc(0,0,69,2*s.pathHold,'#fff6bb',6);
      g.restore();
      const f=sin(t*3)*4;
      for(const side of [-1,1])line(a.x+side*9,a.y-46+f,a.x,a.y-36+f,c,3);
      if(s.side)beam(a.x,a.y-16,c,t,.7)
    }
    if(!s.side){
      for(const a of r.objects){
        if(p.broken&(1<<a.i)){
          for(let j=0;j<7;j++)box(a.x+sin(7*j)*49,a.y+cos(j*6)*20,7+j%5,3,'#b377557a')
        }else if(a.kind==='boards'){
          glow(a.x,a.y-30,102,mint,.32);
          g.save();g.translate(a.x,a.y);g.scale(1,.4);dot(0,0,70,null,mint+'84',2);g.restore()
        }
      }
      return
    }
    if(s.zone===2){
      const next=Trails.aim(s);
      for(const a of r.nodes){
        const hot=Trails.lit(s,a.i),active=next.i===a.i;
        const c=hot?mint:active?r.color:'#79688a';
        g.save();g.translate(a.x,a.y);g.scale(1,.63);
        dot(0,0,48,'#150c24e0',c,2);sigil(0,0,41,c,t*(active?.51:.04));
        for(let i=0;i<=a.i;i++)box((i-a.i*.5)*10-2,-11,4,22,c);
        g.restore();if(hot||active)beam(a.x,a.y,c,t,active?1.5:.66)
      }
    }
  }
  function props(s){
    if(!s.side)return Trails.targets(s);
    const r=Trails.route(s);
    return [...(s.zone===0?r.nodes:Trails.targets(s)),{...r.chest,kind:'chest'}]
  }
  function sprite(s,a,t){
    const {x,y,kind}=a;
    if(x<cam.x-108||x>cam.x+W/zoom+108||y<cam.y-85||y>cam.y+H/zoom+175)return;
    const c=Trails.route(s).color;
    const on=kind==='lamp'?Number(Trails.lit(s,a.i)):kind==='chest'?Trails.state(s).claimed?2:+Trails.ready(s):0;
    oval(x,y+3,kind==='boards'?76:42,12,'#06040ab5');
    g.save();
    if(y>s.hero.y&&y-s.hero.y<128&&abs(x-s.hero.x)<58)g.globalAlpha=.53;
    stamp(kind,x,y,on);g.restore();
    if(kind==='lamp'){
      if(on){
        glow(x,y-84,149,'#ff912a',.53+sin(t*5+x)*.06);glow(x,y-84,44,'#ffdf78',.71)
      }else diamond(x,y-84,5+sin(t*4),mint)
    }else if(kind==='boards'){
      beam(x,y-63,mint,t,.71);
      glow(x,y-41,44,mint,.23)
    }else if(kind==='cage'||kind==='gold'||kind==='chest'&&on===1){
      beam(x,y-53,c,t,1.3);
      glow(x,y-33,61,c,.3+.11*sin(t*4));
      if(kind==='cage')glow(x,y-32,26,mint,.97)
    }
  }
  function above(s,t){
    if(s.ward){
      const a=s.hero;
      const x=a.x+cos(t*3)*44,y=a.y-57+sin(t*3)*22;
      glow(x,y,22,gold,.57);diamond(x,y,6,sun,'#77271b',1.4)
    }
    if(!s.side||s.zone!==1||!Trails.lit(s,0)||Trails.ready(s))return;
    const a=Trails.guide(s),x=a.x+sin(t*3)*11,y=a.y-54+sin(t*6)*6;
    glow(x,y,98,mint,.54);glow(x,y,27,'#f5ffbb',.72);dot(x,y,6,'#fffbd9');
    for(let i=0;i<12;i++){
      const z=t*2+i*4.37;
      box(x+cos(z)*i*3,y+sin(z)*i*2,3,3,i%2?mint:sun)
    }
    for(const dir of [-1,1]){
      g.save();g.translate(x+dir*6,y);g.rotate(-dir*(.77+.53*sin(t*22)));
      oval(dir*7,0,10,3,'#d8ffefcb');g.restore()
    }
  }
  return {sprite,props,floor,above}
})();
