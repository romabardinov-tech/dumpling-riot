/* A living ground layer shared by the campaign and the map walk.
   Coordinates here refer to a 627 px cell of the four-room illustration.
   The simulation never reads animation state, particles or scenery clocks. */
const Lands=(()=>{
  'use strict';
  const size=627,ratio=size/Blade.SIZE;
  const {sin,cos,max,min,round,floor,abs,PI}=Math;
  const dice=Blade.rng(9627);
  const scatter=Array.from({length:192},()=>[dice(),dice(),dice(),dice()]);
  const lamps=[[64,49],[97,139],[235,68],[391,69],[518,65],[514,134],[92,359],[84,488]];
  const pools=[[104,224,1],[173,213,0],[244,123,1],[394,153,0],[511,223,1],
    [186,357,0],[239,412,0],[450,398,0],[152,558,0],[213,548,1],[431,555,1]];
  const trees=[[190,122],[402,50],[520,153],[96,455],[462,496]];
  const tombs=[[103,122],[183,54],[220,77],[406,79],[440,53],[519,126],
    [50,409],[158,543],[469,540],[571,413]];
  const braziers=[[45,164],[213,55],[414,55],[583,164],[58,422],[570,422]];
  const pads=[[152,188],[465,188],[153,430],[467,430]];
  const teal='#43fbdc',lilac='#d299ff',amber='#ffba4f',light='#fff69e';
  const q=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(round(x),round(y),w,h)};
  const frac=x=>x-floor(x);
  function spark(x,y,c,size=1){
    q(x-size,y,2*size+1,1,c);q(x,y-size,1,size*2+1,c);q(x,y,1,1,'#fffae1')
  }
  function shade(x,y,r,c,a){
    // Reuse a small prepainted light per colour. Integer origins keep stationary props stable.
    let stamp=lights.get(c);
    if(!stamp){
      stamp=document.createElement('canvas');stamp.width=stamp.height=96;
      const ctx=stamp.getContext('2d'),v=ctx.createRadialGradient(48,48,1,48,48,48);
      v.addColorStop(0,c);v.addColorStop(.31,c+'88');v.addColorStop(1,c+'00');
      ctx.fillStyle=v;ctx.fillRect(0,0,96,96);lights.set(c,stamp)
    }
    const alpha=g.globalAlpha;
    g.globalAlpha=alpha*min(1,max(0,a));g.drawImage(stamp,round(x-r),round(y-r),r*2,r*2);g.globalAlpha=alpha
  }
  function stroke(x,y,x1,y1,c,w=1){
    const steps=max(abs(round(x1-x)),abs(round(y1-y)),1);
    for(let i=0;i<=steps;i++)q(x+(x1-x)*i/steps,y+(y1-y)*i/steps,w,w,c)
  }
  const lights=new Map();
  function ripple(x,y,u,r,c){
    // Broken pixel arcs on water, fast expansion and a slow fade.
    const a=round((.13+u*(1.9-.94*u))*r),b=round(a*.36),k=g.globalAlpha;
    g.globalAlpha*=.78*(1-u);
    for(const side of [-1,1]){
      q(x-a,y-1,2,3,c);q(x+a,y,1,2,c);
      q(x-a*.45,y+b*side,max(1,round(a*.81)),1,c);
      q(x+side*a*.51,y+side*b*.74,max(1,round(a*.28)),1,c)
    }
    g.globalAlpha=k
  }
  const catform=['...a.....a...','...aa...aa...','...abbbbbba..','...abbabbba..','...acyabyca..',
    '....abbbba...','....cbbba....','....abbba....','...cbbbbaa...','...cbbbbaa...','...cbbbaaab..',
    '...cbbbaaaba.','...cbaabaab..','...ca.aabbaa.','..ccc.ccaaaa.'];
  function cat(x,y,t,h){
    const look=h&&Math.hypot(h.x*ratio-x,h.y*ratio-y)<98;
    const blink=!look&&frac(t*.27)<.048;
    const colors={a:'#100d22',b:'#232045',c:'#8274a2',y:blink?'#232046':'#ffce57'};
    for(let i=0;i<13;i++){
      q(x+7+i*.79+sin(t*3+i*.2)*i*.25,y-3-i*(.44+sin(t*3+.4)*.43),3,3,colors.a)
    }
    for(let i=0;i<catform.length;i++)for(let j=0;j<catform[i].length;j++){
      const c=colors[catform[i][j]];if(c)q(x-10+j*1.5+(look&&i<6?2:0),y-23+i*1.5,2,2,c)
    }
  }
  // Three independent birds keep their roosts until the player disturbs
  // them. Wing tips have a delayed downstroke. Take-off and return follow
  // different paths, and they stay off the road while it is occupied.
  const roosts=[[281,238,167,76],[302,347,432,122],[364,365,493,458]];
  const flights=new WeakMap();
  function bird(x,y,t,dir,air,bat=false){
    const dark=bat?'#20132f':'#0d0f24',wing=bat?'#654077':'#41476a',tip=bat?'#b377b0':'#97a3cb';
    g.save();g.translate(round(x),round(y));g.scale(dir,1);
    if(air){
      const f=floor(t*(bat?21:17))%8;
      const root=[-6,-7,-4,-1,4,5,3,-2][f],end=[-8,-12,-11,-4,1,7,10,3][f];
      for(const side of [1,-1]){
        const spread=side>0?.32:.93;
        stroke(0,0,side*spread*6,root,wing,3);
        stroke(side*spread*6,root,side*spread*11,end,wing,2);
        for(let i=0;i<12;i++){
          const a=i/11,dy=(i<5?root*i/5:root+(end-root)*(i-5)/6);
          const u=dy*(side>0?.78:1)-side*1.5;
          const len=round((bat?6:5)*(1-a))+1;
          const left=-2+side*i*spread-3*a*a;
          q(left-1,u-1,len+1,3,dark);
          q(left,u-1,len,2,wing);
          if(i%3===0)q(left-1,u-2,2,1,tip)
        }
      }
      q(-11,-1,14,4,dark);q(-6,-2,10,2,wing);q(2,-2,5,5,dark);
      q(6,0,bat?1:4,1,bat?lilac:'#b29267');q(5,-1,1,1,light)
    }else{
      const peck=frac(t*.42)>.84?4:0;
      q(-8,0,16,2,'#09081497');q(0,-4,1,5,dark);q(3,-4,1,5,dark);
      q(-9,-7,7,3,dark);q(-5,-9,10,7,dark);q(-2,-10,7,7,dark);
      q(-3,-8,6,2,wing);q(-6,-7,5,1,tip);q(-5,-6,5,1,wing);
      q(2+peck*.5,-13+peck,6,6,dark);q(3+peck*.5,-13+peck,4,1,tip);
      q(8+peck*.5,-10+peck,3,1,'#e49946');q(6+peck*.5,-11+peck,1,1,light)
    }
    g.restore()
  }
  function flock(t,s){
    if(!flights.has(s))flights.set(s,roosts.map(()=>({from:-25})));
    const tracks=flights.get(s),h=s.hero;
    roosts.forEach(([x,y,a,b],i)=>{
      const state=tracks[i],d=Math.hypot(x-h.x*ratio,y-h.y*ratio);
      if(!reduced&&d<(s.dash||h.swipe?97:56)&&t-state.from>4.5)state.from=t;
      const age=t-state.from;
      if(age>1&&age<3.6&&d<84)state.from=t-1.6;
      const u=max(0,min(1,age,4.6-age));
      const fly=u>0&&u<1,sign=(a>x?1:-1)*(age<=1?1:-1);
      const px=x+(a-x)*u+sin(PI*u)*19*sign,py=y+(b-y)*u;
      if(fly)q(px-7,py,14,3,'#05071f72');
      bird(px,py-40*sin(PI*u),t+i,!u?i%2?-1:1:sign,fly)
    })
  }
  function rain(t,s,lights=lamps,water=pools){
    for(const [x,y] of lights){
      const f=sin(t*5+x)*.06+sin(t*8+y)*.04;
      shade(x,y,43+f*45,'#ff831e',.31+f);
      q(x-1,y-2,2,4,light)
    }
    for(const [x,y,warm] of water){
      const c=warm?'#ffc775':'#72cbff';
      for(let j=0;j<7;j++){
        const a=t*3.4+j*9+y;
        g.globalAlpha=.25+.23*sin(a);
        q(x+sin(j*3.3+x)*8+cos(a*1.3)*2-4,y+(j-3)*6,round(6+cos(a)*4),j%3?1:2,c)
      }
      g.globalAlpha=1;
      const u=frac(t*1.31+x*.513),i=floor(t*1.31+x*.513);
      ripple(x+sin(i*4.2+x)*13,y+cos(i+y)*15,u,12,c)
    }
    for(let j=0;j<23;j++){
      const [a,b,c,d]=scatter[j];
      const x=45+a*532,y=116+b*381;
      if((x<208||x>412)&&(y<204||y>402))continue;
      ripple(x,y,frac(t*(.67+d)+c),5+d*6,'#82c4ff')
    }
    // A black cat watches the road from the covered stall.
    if(!s.side){cat(72,405,t,s.hero);flock(t,s)}
    for(let j=0;j<142;j++){
      const [a,b,c,d]=scatter[j],v=t*(.65+c*.48),x=frac(a-v*.116)*size,y=frac(b+v)*size;
      g.globalAlpha=.14+d*.36;
      q(x,y,1,4+floor(d*4),'#9cdcff');
      if(c>.4)q(x-1,y+4+floor(d*4),1,3,'#c8dcff')
    }
    g.globalAlpha=1;
    if(s.side)return;
    // The points of the wind rose remember the two seals across visits.
    for(const [id,x,y,c] of [[1,391,294,teal],[2,313,370,lilac]]){
      if(!s.seals.includes(id))continue;
      shade(x,y,36,c,.52+.1*sin(t*4));spark(x,y,c,4);
      for(let i=0;i<7;i++){
        const k=frac(t*.42+i/7);q(x+(313-x)*k,y+(294-y)*k,2,2,c)
      }
    }
    if(s.seals.length===2){shade(313,294,22,amber,.44);spark(313,294,light,4)}
  }
  function leaf(x,y,t,c){
    const a=sin(t),w=a>.3?4:a<-.3?3:1;
    q(x,y,w,2,c);q(x+1,y-1,w,1,c);q(x-1,y+2,1,1,'#b36333');
    if(w>1)q(x+2,y,1,1,'#ffd869')
  }
  function moth(x,y,t,c){
    const w=round(1.6+1.4*cos(t*18));
    shade(x,y,12,c,.24);
    for(let side of [-1,1]){
      q(x+side*2-w*.5,y-2,w+1,2,c);q(x+side*1.5,y,2,2,c);
    }
    q(x,y-2,1,4,'#fffada')
  }
  function grove(t,s){
    const h=s.hero,px=h.x*ratio,py=h.y*ratio;
    for(const [x,y] of trees){
      shade(x,y,46+3*sin(t*2+x),teal,.29+.1*cos(t*3+x));
      for(let i=0;i<4;i++){
        const u=frac(t*.42+i/4+x);
        g.globalAlpha=1-u;
        q(x+10*sin(x+i*7+u*3),y-55*u,1+i%2,2,'#b4fffc')
      }
      g.globalAlpha=1
    }
    // Clumps bend under the closest step and return with the wind.
    for(let i=0;i<78;i++){
      const [a,b,c,d]=scatter[i],x=26+565*a,y=71+504*b;
      if((x<155||x>472)&&(y<173||y>434)||abs(y-303)<20||abs(x-313)<18)continue;
      const reach=max(0,1-Math.hypot(px-x,py-y)/37);
      const bend=sin(x+y*.4+1.8*t)*1.6+sin(t*3.3+x*.027)*1.8+Math.sign(x-px)*reach*7;
      for(let j=-1;j<2;j++){
        const dx=x+j*3,dy=y-(5+d*5-abs(j)*3)*(1-.59*reach);
        const mid=dx+bend*.42+j;
        q(dx-1,y-1,3,2,'#123739');
        q(mid,(y+dy)*.5,2,max(2,round((y-dy)*.55)),c>.42?'#367452':'#426841');
        q(mid+bend*.4+j,dy+1,2,max(2,round((y-dy)*.55)),c>.42?'#488953':'#82a049');
        q(mid+bend*.6+j,dy,2,1,c>.42?'#9dbd57':'#bac949')
      }
    }
    for(let i=0;i<34;i++){
      const [a,b,c,d]=scatter[i],u=frac(b+t*(.07+d*.06));
      const x=frac(a+u*.14+sin(t*1.2+d*19)*.024)*size,y=u*size;
      const side=abs(x-314)>170||abs(y-312)>152;
      g.globalAlpha=(side?.94:.64)*min(1,u*7,(1-u)*7);
      leaf(x,y,t*3+i,i%2?'#e26f32':'#f1ab35')
    }
    g.globalAlpha=1;
    for(let i=0;i<31;i++){
      const [a,b,c,d]=scatter[i+62];
      const x=a*570+30+sin(t*.72+i)*18,y=b*531+51+cos(t*1.32+14*i)*9;
      const hue=s.seals.includes(1)||i%2?'#90ffe6':'#fff377';
      const lit=.6+.4*sin(t*2.7+i);
      if(i<5){
        const dist=max(1,Math.hypot(x-px,y-py));
        const push=max(0,42-dist)/dist;
        moth(x+(x-px)*push,y+(y-py)*push,t+5*c,hue)
      }
      else if(lit>.12){shade(x,y,10,hue,.34*lit);q(x,y,d>.45?2:1,2,hue)}
    }
  }
  function flame(x,y,t,cold=false){
    const t0=t*6+x*.37,turn=sin(t0)*3+sin(t0*.63)*2;
    const c=cold?['#a336ed','#e779ff','#f4e3ff']:['#ff4a0b','#ffb11a','#fff38d'];
    shade(x,y-9,58+turn*1.6,c[0],.36+.08*cos(t0));
    for(let i=0;i<5;i++){
      const side=i%2?1:-1,dx=(i-2)*4;
      const h=7+round((17+5*sin(t0+i))*(1-abs(dx)/12));
      const x0=x+dx;
      for(let j=0;j<h;j+=2){
        const u=j/h,w=max(1,round(4*(1-u)));
        const offset=u*(turn+side*2+sin(t0*.89+u*5+i)*4);
        q(x0+offset-w,y-j-2,2*w,3,c[u>.78?0:u>.37?1:2])
      }
    }
    for(let j=0;j<7;j++){
      const u=frac(j/7+t*(.57+j*.053)+x);
      g.globalAlpha=1-u;
      q(x+cos(t*3+j*9)*7+u*8,y-7-u*54,1+j%2,2+j%3,c[j%3])
    }
    g.globalAlpha=1
  }
  function crypt(t,s){
    const freed=s.seals.includes(2),col=freed?teal:lilac;
    for(const [x,y] of tombs){
      const f=sin(t*5+x)*.1+cos(t*3+y)*.08;
      shade(x,y,38+f*51,'#ff912a',.26+f);
      q(x+sin(t*5+x),y-f*8,2,4,light)
    }
    flame(40,166,t,true);flame(587,166,t,true);
    // Spirits circle the central sun, turn aqua once the guardian falls.
    const u=t*.29;
    for(let i=0;i<3;i++){
      const a=i*PI*2/3+u+sin(u*2+i)*.15,r=128+sin(2*t+i)*4;
      const x=313+cos(a)*r,y=303+sin(a)*r-5;
      shade(x,y+3,23,col,.41);
      for(let j=0;j<8;j++){
        const d=a-j*.016;
        q(312+r*cos(d)+sin(j+t*4),302+r*sin(d)-j*.47,j>4?1:2,2,j<3?'#fff5ff':col)
      }
      spark(x,y+3,col,2)
    }
    for(let i=0;i<33;i++){
      const [x,y,v,w]=scatter[i];
      const px=30+x*564,py=574-frac(t*.041*v+y)*524;
      g.globalAlpha=.36+.31*sin(t+11*w);
      if(v<.25)spark(px,py,col);else q(px+sin(t+i)*4,py,1,2,col)
    }
    g.globalAlpha=1;
    if(!reduced&&!freed)for(let i=0;i<3;i++){
      const u=frac((t+.26*i)/12);
      if(u>.39)continue;
      const x=-25+u*1770,y=163+sin(u*19+i*.46)*31+i*15+u*111;
      q(x-6,y+34,12,3,'#12071a60');
      bird(x,y,t+i*.31,1,true,true)
    }
    if(freed)shade(313,303,75,teal,.29+.16*sin(t*2))
  }
  function pennant(x,y,t,k){
    // Woven points are animated in short horizontal runs, pinned at the top.
    for(let i=0;i<23;i++){
      const sway=round((sin(.21*i-t*2+k)*3+2)*i/22);
      const width=round(8*(1-i/27));
      q(x+sway-width,y+i,width*2,1,'#740f29');
      q(x+sway-width,y+i,2,1,'#d63434');
      q(x+sway+width-2,y+i,2,1,'#3a1023')
    }
  }
  function hall(t,s){
    const king=s.rooms[3].mobs.find(m=>m.rank===2&&m.alive);
    const awake=s.kingTaken||king?.awake;
    for(const [x,y] of braziers)flame(x,y,t);
    pennant(145,87,t,1);pennant(480,83,t,3);
    const breath=.5+.5*cos(t*(awake?4:1.75));
    shade(313,77,68,'#ff630f',.21+breath*.23);
    for(const [x,y] of pads){
      // Inlay, kept narrow so it cannot be confused with a damage warning.
      shade(x,y,29,amber,.12+breath*(awake?.39:.18));
      const j=frac(.33*t+x*.161);
      const dx=[0,12,0,-12,0],dy=[-12,0,12,0,-12];
      const s0=floor(j*4),p=frac(j*4);
      spark(x+dx[s0]*(1-p)+dx[s0+1]*p,y+dy[s0]*(1-p)+dy[s0+1]*p,light,1)
    }
    for(let j=0;j<46;j++){
      const [a,b,c,d]=scatter[j];
      const x=42+a*543+sin(t*2+d*5)*13,y=601-frac(t*(.082+c*.071)+b)*542;
      g.globalAlpha=.27+.57*(.5+.5*sin(t*4+j));
      q(x,y,c>.6?2:1,2,c>.6?amber:'#ff6842');
      if(c>.77)shade(x,y,6,'#ff8221',.58)
    }
    g.globalAlpha=1
  }
  // Track actual heel strikes, not elapsed time. The WeakMap contains only
  // visual state and naturally expires with the actor after a transfer.
  const footprints=new WeakMap();
  function track(s,effects){
    if(reduced||s.state!=='play')return;
    const h=s.hero,fast=s.dash>0;
    for(const a of [h,...Blade.enemies(s)]){
      if(!a.alive||a.k===5)continue;
      const dash=a===h&&fast,last=footprints.get(a);
      const phase=floor(2*a.stride);
      const stamp=()=>footprints.set(a,{phase,x:a.x,y:a.y,zone:s.zone,side:s.side,dash});
      if(!last||last.zone!==s.zone||last.side!==s.side||!dash&&!a.walk){stamp();continue}
      const d=Math.hypot(a.x-last.x,a.y-last.y);
      if(dash?d<31:phase===last.phase)continue;
      stamp();
      if(d>145||d<1)continue;
      const x=a.x*ratio+(phase?1:-1)*4,y=a.y*ratio;
      effects.push({id:'step',hero:a===h,x,y,age:0,life:s.zone===0?.52:.37,dash,face:a.dir,phase})
    }
  }
  function contact(e,z){
    const {x,y,dash,face}=e,u=e.age/e.life,n=dash?5:3;
    if(z===0)ripple(x,y,u,dash?17:11,'#93deff');
    for(let j=0;j<n;j++){
      const f=sin(j*3.84+e.phase),dx=x+(j-n*.5)*u*9-u*face*(dash?19:8);
      const dy=y-(6+j*2)*4*u*(1-u)+f*4*u;
      g.globalAlpha=(1-u)*.93;
      if(z===1)leaf(dx,dy,7*u+j,j%2?'#ff8e31':'#e6c447');
      else q(dx,dy,2,j%2+1,z===0?'#99daff':z===2?'#e1ccff':'#ffb25d')
    }
    g.globalAlpha=1
  }
  const alleyLights=[[98,41],[181,193],[221,196],[388,89],[411,96],[147,344],[103,375],
    [421,298],[483,334],[225,491],[176,532],[492,501]];
  const alleyPuddles=[[229,137,0],[263,230,0],[350,331,0],[289,456,0],[407,585,0],[213,557,1],[418,378,1]];
  function sideWorld(t,s){
    if(s.zone===0){
      rain(t,s,alleyLights,alleyPuddles);
      const full=Trails.ready(s);
      // The clock starts to run as the lamplighter's route is completed.
      const u=full?t*.81:4.29;
      stroke(313,111,313+sin(u)*17,111-cos(u)*17,'#4e1b34',2);
      stroke(313,111,313+sin(u/12)*12,111-cos(u/12)*12,'#713126',2);
      if(full){shade(313,110,73,amber,.62+.24*sin(t*4));spark(313,110,light,2)}
      cat(201,254,t,s.hero)
    }else if(s.zone===1){
      // Droplets emerge at the lip of the falls and vanish into the pool.
      for(let i=0;i<36;i++){
        const [a,b,c]=scatter[i],u=frac(t*(1.3+b)+a);
        const x=255+38*c,y=36+u*53;
        g.globalAlpha=.21+.44*a;
        q(x,y,1,2+round(b*4),'#d0fff2')
      }
      g.globalAlpha=1;
      for(let j=0;j<10;j++)ripple(265+sin(j*3.1)*25,94+cos(j*4)*6,frac(t*1.35+j*.21),11,teal);
      for(const [x,y] of [[88,219],[133,280],[421,413],[509,476],[527,352],[119,404]]){
        shade(x,y,46,teal,.29+.1*cos(t*3+x));spark(x+8*sin(x+t),y+cos(t*3+y)*3,'#b3ffed')
      }
      for(let i=0;i<45;i++){
        const [a,b,c,d]=scatter[i],x=41+a*535+sin(t*.72+i)*18,y=b*531+51+cos(t*1.32+14*i)*8;
        if(i<14)leaf(x,frac(b+t*(.07+d*.06))*size,t*3+i,'#f59626');
        else if(i<20)moth(x,y,t+i,teal);
        else{shade(x,y,14,amber,.32+.2*sin(t*3+c*14));q(x,y,2,2,light)}
      }
    }else if(s.zone===2){
      for(const x of [214,313,414])flame(x,86,t,true);
      for(let j=0;j<35;j++){
        const [a,b,c,d]=scatter[j];
        const x=j%2?70+127*a:455+122*a,y=597-420*frac(c+t*.05);
        g.globalAlpha=.34+.22*cos(t*2+10*d);
        q(x,y,2,3,lilac);if(b<.6)shade(x,y,20,lilac,.3)
      }
      g.globalAlpha=1;
      for(let j=0;j<3&&!reduced;j++){
        const v=frac(t*.078+j*.34),x=v*750-61;
        bird(x,260+sin(v*12+j)*61+40*j,t+j,1,true,true)
      }
    }else{
      shade(319,32,104,'#fd7524',.49+.12*sin(t*2.7));
      for(let j=0;j<45;j++){
        const [a,b,c,d]=scatter[j],v=t*(.07+c*.043)+b;
        const x=round(137+a*330+9*sin(t+b));
        q(x,531-frac(v)*490,1,1,d>.41?'#ffb35f':'#fc725f');
        if(sin(t*2.1+j*6.92)<.9)continue;
        const [u,y]=[[130,176],[512,223],[505,424],[159,490],[121,344]][j%5];
        spark(u+round(a*58),y+round(b*25),light,j%2+1)
      }
    }
  }

  // Prebaked mottled patches drift across the scene. The layer is under
  // silhouettes, attacks and labels, so mist cannot hide a telegraph.
  let mist;
  function cloud(){
    if(mist)return mist;
    const c=mist=document.createElement('canvas');c.width=152;c.height=56;
    const brush=c.getContext('2d');
    for(let i=0;i<54;i++){
      const [a,b,u,d]=scatter[i],x=22+108*a,y=15+26*b,r=8+14*d;
      const v=brush.createRadialGradient(x,y,0,x,y,r);
      v.addColorStop(0,'rgba(153,170,213,'+(.065+u*.16)+')');v.addColorStop(1,'#849dc100');
      brush.fillStyle=v;brush.fillRect(x-r,y-r,2*r,2*r)
    }
    return c
  }
  const fireSources=[lamps,trees,tombs.concat([[40,166],[587,166]]),braziers,
    alleyLights,[[270,80],[114,401],[528,350],[78,219]],[[214,86],[313,86],[414,86],[235,251],[419,260],[207,408],[413,513]],
    [[323,34],[154,178],[506,221],[506,427],[156,490]]];
  // Paint moving shadows on a small separate canvas. Only the veil is erased
  // at light sources, leaving the colour of the underlying pixel art intact.
  let veil;
  function night(s,t){
    if(!veil){veil=document.createElement('canvas');veil.width=veil.height=256}
    const out=g,c=veil.getContext('2d'),z=s.zone,key=z+(s.side?4:0);
    c.save();g=c;
    try{
      c.clearRect(0,0,256,256);c.scale(256/size,256/size);
      box(0,0,size,size,['#04092299','#030f1da2','#08051b9e','#11061992'][z]);
      const h=s.hero,x=h.x*ratio,y=h.y*ratio;
      c.globalCompositeOperation='destination-out';
      shade(x,y-12,166,'#ffffff',.99);
      shade(x+cos(h.aim)*53,y+sin(h.aim)*44,97,'#ffffff',.54);
      for(const [u,v] of fireSources[key]){
        shade(u,v,z===2?72:62,'#ffffff',.89+.08*sin(t*3+v))
      }
      if(!s.side)for(const e of Blade.enemies(s))if(e.awake||e.rank){
        shade(e.x*ratio,e.y*ratio-14,85,'#ffffff',.7)
      }
      if(s.side&&z===0)for(const a of Trails.route(s).nodes){
        if(Trails.lit(s,a.i))shade(a.x*ratio,a.y*ratio-24,111,'#ffffff',.99)
      }
    }finally{c.restore();g=out}
    g.drawImage(veil,0,0,size,size);
    for(let i=0;i<9;i++){
      const [a,b,f,d]=scatter[i*7+6],x=frac(a+t*(.012+f*.013))*964-341,y=b*588+9*sin(t*.71+i*3);
      g.globalAlpha=(z===2?.29:z===1?.235:.185)*(1-.69*max(0,1-Math.hypot(s.hero.x*ratio-x-164,s.hero.y*ratio-y)/139));
      g.drawImage(cloud(),round(x),round(y),round(201+d*139),round(47+d*43))
    }
    g.globalAlpha=1;
    // A broad, soft moonlit cloudbreak during the storm (no flash frames).
    if(!reduced&&z===0)shade(366,34,467,'#719bff',.29*Math.pow(max(0,sin(t*.58-1.6)),9));
    if(!reduced&&z===1){
      // A great bird passing overhead, its shadow drifting across the canopy.
      const v=frac(t*.064+.14);
      if(v<.62){
        g.save();g.translate(v*1254-88,122+v*499);g.rotate(.66);g.globalAlpha=.28;
        const spread=sin(t*3.1)*9;
        path('M-25 0 L-29 -6 L-8 -4 L-19 -25 L-9 '+(-44+spread)+' L-4 -28 L4 -13 L5 -4 L17 0 L5 4 L1 12 L-5 25 L-11 '+(43-spread)+' L-19 24 L-8 4 L-29 6Z','#050419');g.restore()
      }
    }
    if(!reduced&&z===0){
      const v=frac(t/9+.3),x=s.side?166+v*692:109+v*1013,y=s.side?350+sin(v*21)*7:304+sin(v*23)*17;
      if(v<.44){
        const lift=floor(t*16)%2;
        q(x-4,y-1,12,2,'#09081989');q(x-5,y-4-lift,10,4,'#19152b');
        q(x+3,y-5,5,4,'#35314a');q(x+6,y-5,1,1,'#ffb861');
        q(x+3,y-6,2,2,'#ac7388');q(x-10,y-2,6,1,'#be8398');q(x-14,y-3-lift,5,1,'#97677b')
      }
    }
  }

  const painters=[rain,grove,crypt,hall];
  let base=null,stage=null,last=null;
  function paint(s,effects,time){
    const grid=A.pixel?556:627,frame=reduced?0:floor(time*24);
    const z=s.zone,img=s.side?art.paths:art.lands,p=Trails.state(s),token=[z,s.side,p.lit,p.claimed,grid,frame,s.seals.join(''),s.kingTaken,!!s.rooms[z].mobs.find(m=>m.rank===2&&m.awake)].join('|');
    if(!base||last?.grid!==grid||last?.z!==z||last?.img!==img){
      if(!base){base=document.createElement('canvas');stage=document.createElement('canvas')}
      base.width=base.height=stage.width=stage.height=grid;
      const p=base.getContext('2d');
      p.imageSmoothingQuality='high';
      p.drawImage(img,(z%2)*size+1,floor(z/2)*size+1,size-2,size-2,0,0,grid,grid);
      // A quiet well of contrast under the fighters, windows stay saturated.
      const tone=p.createRadialGradient(grid/2,grid/2,grid*.16,grid/2,grid/2,grid*.58);
      tone.addColorStop(0,'#090d2236');tone.addColorStop(.8,'#0b11211a');tone.addColorStop(1,'#13112104');
      p.fillStyle=tone;p.fillRect(0,0,grid,grid);
      last={grid,z,img}
    }
    if(last.token!==token||last.scene!==s){
      const out=g;g=stage.getContext('2d');
      g.save();
      try{
        g.drawImage(base,0,0);g.scale(grid/size,grid/size);
        (s.side?sideWorld:painters[z])(frame/24,s);
        night(s,frame/24);
        if(!reduced)for(const e of effects)if(e.id==='step')contact(e,z);
        last.token=token;last.scene=s
      }finally{g.restore();g=out}
    }
    return stage
  }
  function ground(s,effects,time){
    const layer=paint(s,effects,time),u=layer.width;
    g.save();g.imageSmoothingEnabled=!A.pixel;
    g.drawImage(layer,0,0,Blade.SIZE,Blade.SIZE);
    // Keep a dark continuation under the HUD when the camera is at an edge.
    for(const side of [-1,1]){
      const y=side===1?Blade.SIZE:0;
      if(side<0?cam.y>=0:cam.y+H/zoom<=Blade.SIZE)continue;
      g.save();g.translate(0,y);g.scale(1,-1);
      g.drawImage(layer,0,side<0?0:u*.7,u,u*.3,0,side<0?0:-360,Blade.SIZE,360);
      g.restore();
      const tint=gradient(0,y-side*38,0,y+side*105,'#09081800','#090818be','#090818fe');
      box(0,side<0?-360:y-38,Blade.SIZE,398,tint)
    }
    g.restore()
  }
  return {ground,paint,track}
})();
