/* One continuous landscape for the chapter selector. The route and the hit
   areas use the same anchors. Two different compositions, never a cropped map. */
const Itinerary=(()=>{
  'use strict';
  const {min,max,sin,cos,abs,round,floor}=Math;
  const sheets=[];
  function carve(tall){
    const w=tall?208:456,h=tall?198:137;
    const c=Cut.paper(w,h),ctx=c.getContext('2d'),rand=Blade.rng(271828);
    const night='#0a0913',deep='#181521',slate='#343043',grey='#655462',dust='#9a6d61',amber='#eda756',ivory='#ffdf99';
    const pins=tall?[[51,55],[156,55],[51,151],[156,151]]:[[54,78],[167,78],[287,78],[401,78]];
    function r(x,y,a,b,color){
      ctx.fillStyle=color;ctx.fillRect(round(x),round(y),round(a),round(b))
    }
    function l(x,y,u,v,col,size=1){
      const n=max(1,abs(x-u),abs(y-v));
      for(let j=0;j<=n;j++)r(x+(u-x)*j/n,y+(v-y)*j/n,size,size,col)
    }
    function disc(x,y,s,col){
      for(let j=-s;j<=s;j++){
        const a=round(Math.sqrt(s*s-j*j));
        r(x-a,y+j,a*2+1,1,col)
      }
    }
    function pine(x,y,d,b){
      r(x,y-d,1,d,b);
      for(let j=1;j<d-2;j++){
        const k=round(j*.24-rand()*1.7);
        if(k>0)r(x-k,y-d+j,k*2+1,1,b)
      }
    }
    function range(base,end,level){
      for(let i=0;i<end-base;i++){
        const tint=['#10101b','#1b1827','#302434','#443042','#68404a','#994847','#c15d45'];
        const dist=i/(end-base);
        r(0,base+i,w,1,tint[min(6,floor(1.2+dist*7))]);
        for(let j=0;j<w/17;j++)if(rand()>.15)r(rand()*w,base+i,1+rand()*12,1,rand()>.5?'#ffcf8818':'#0e071826')
      }
      const sun=level===1?w-39:tall?88:325,yy=end-(tall?27:44),rad=tall?14:23;
      disc(sun,yy,rad,'#c45b42');disc(sun,yy,rad-2,level===1?'#5e1d30':'#f69854');
      for(let j=0;j<20;j++)r(sun-rand()*rad*2,yy+rand()*rad,rand()*40,1,'#65223459');
      for(let j=0;j<3;j++){
        let edge=4;
        for(let x=0;x<w;x++){
          const a=abs(sin(x*.046+j*4));
          edge=max(0,min(6,edge+rand()*3-1.5));
          const y=end-floor(5+11*a+sin(x*.07)*4+edge+(2-j)*(tall?7:10));
          const k=[grey,slate,deep][j];r(x,y,1,end-y+2,k);
          if(rand()>.45)r(x,y,1,1,[dust,grey,slate][j]);
          if(j===2&&rand()<.52)pine(x,y+3,rand()*9+4,deep)
        }
      }
      for(let x=0;x<w;x++){
        const edge=end+sin(x*.055)*3+sin(x*.152)*3+rand()*2-4;
        r(x,edge,1,end+(tall?51:65)-edge,night);
        if(rand()<.09)pine(x,edge+2,rand()*11+6,night)
      }
    }
    range(0,tall?53:76,0);
    if(tall)range(94,149,1);
    function turret(x,y,h,roof,wide=9){
      const y0=y-h,u=floor(wide/2);
      r(x-u,y0,wide,h+4,night);r(x-u,y0,2,h,slate);r(x-u+1,y0,1,h-1,grey);
      r(x-u-1,y0,wide+2,3,deep);r(x-u-1,y0,wide+2,1,dust);
      for(let j=0;j<h-7;j+=8){
        if(rand()<.7)r(x+1,y0+j+4,1,3,amber);
        if(rand()<.55)r(x-1,y0+j+4,1,2,'#ac4343');
        r(x-u,y0+j+5,2,1,deep)
      }
      if(roof){
        l(x-u-2,y0-1,x,y0-roof,night);l(x+u+1,y0-1,x,y0-roof,night);
        for(let j=0;j<roof;j++){
          const a=round((u+2)*(j/roof)**1.55);
          r(x-a,y0+j-roof,a*2+1,1,night);r(x-a,y0+j-roof,1,1,j%4?grey:dust)
        }
        r(x,y0-roof-5,1,6,night);r(x,y0-roof-6,1,1,ivory)
      }else for(let j=-u;j<=u;j+=3)r(x+j,y0-3,2,3,night)
    }
    function willow(x,y,k){
      for(let j=-3;j<=3;j++)l(x+j,y,x-5,y-21,night,2);
      for(let j=0;j<11;j++){
        const a=j*.45+2.55,xx=x+sin(a)*21*k,yy=y-24+cos(a*1.35)*9*k;
        l(x-4,y-15,xx,yy,night,2);l(xx,yy,xx+4,yy-5,night);
        for(let u=-6;u<7;u++){
          const len=2+rand()*14;
          r(xx+u,yy-4+abs(u)*.6,1,len,u%3?'#192726':'#33504a');
          if(rand()>.5)r(xx+u,yy-4+abs(u)*.6,1,2,'#65816c');
          if(rand()>.7)r(xx+u,yy+len-3,1,1,'#96b771')
        }
      }
    }
    function banner(x,y){
      r(x,y,1,15,deep);
      for(let u=1;u<14;u++){
        const v=sin(u*.42)*1.5;
        r(x+u,y+v,1,6-floor(u/4),'#921b35');r(x+u,y+v,1,1,'#eb583a')
      }
    }
    for(const [j,[x,y]] of pins.entries()){
      if(j===0){
        turret(x-13,y,16,9,10);turret(x+4,y,tall?24:33,12,10);
        turret(x+16,y,12,7);turret(x-5,y,18,8);
        for(let m=-31;m<29;m+=8)turret(x+m,y+3,4+rand()*6,5,8);
        banner(x+4,y-(tall?43:52))
      }else if(j===1){
        willow(x+3,y,1);willow(x-15,y+6,.68);
        for(let m=0;m<8;m++)pine(x+17+m*2,y,9+rand()*21,night);
        for(let m=0;m<6;m++)r(x-20+rand()*39,y-4-rand()*16,1,1,'#8dc69b')
      }else if(j===2){
        turret(x-14,y,28,12,7);turret(x+14,y,28,12,7);
        turret(x-21,y,13,7,5);turret(x+21,y,13,7,5);
        for(let u=-11;u<=11;u++){
          const v=y-37+abs(u);
          r(x+u,v,1,y-v+5,deep);r(x+u,v,1,1,grey)
        }
        disc(x,y-22,7,'#ad3d44');disc(x,y-22,5,'#4c182e');
        for(let m=0;m<8;m++)l(x,y-22,x+6*sin(m*.785),y-22+6*cos(m*.785),'#eb7751');
        disc(x,y-22,2,ivory);r(x-3,y-10,7,11,night);
        for(const a of [-8,8])r(x+a,y-12,1,8,'#a63c3e')
      }else{
        turret(x+2,y,tall?33:39,0,14);turret(x-11,y,24,0);
        turret(x+15,y,21,0);turret(x-18,y,13,7);turret(x+24,y,16,8);
        banner(x+4,y-(tall?44:51));banner(x-12,y-34);
        r(x-2,y-14,6,14,'#5d1326');r(x,y-12,1,12,'#fc5b3e');
        for(let m=0;m<20;m++)r(x+rand()*28-14,y-14-rand()*34,1,1,'#e86135')
      }
      for(let u=-31;u<=31;u++){
        const v=round((1-abs(u)/33)*4+rand()*3);
        r(x+u,y-v,1,6+v,night);if(rand()>.5)r(x+u,y-v,1,1,slate)
      }
    }
    for(let i=0;i<3;i++){
      const [x,y]=pins[i],[u,v]=pins[i+1];
      for(let j=0;j<45;j++){
        if(j%2)continue;
        const t=j/44,wrap=tall&&i===1;
        const xx=wrap?x+64*sin(t*6.28)+(u-x)*t:x+(u-x)*t;
        const yy=wrap?y+4+(v-y)*t:y+3+sin(t*3.14159)*6+sin(t*12.566)*2;
        r(xx,yy,2,1,wrap?'#cc925d':'#91634d')
      }
    }
    // Uneven ink at the margins leaves the live game visible underneath.
    for(let i=0;i<w;i++){
      ctx.clearRect(i,0,1,round(rand()*4+2+2*cos(i*.2)));
      ctx.clearRect(i,h-1-round(rand()*3+2+sin(i*.1)*2),1,9)
    }
    for(let j=0;j<h;j++)for(const d of [0,1]){
      const n=round(rand()*4+2+sin(j*.37)*2);ctx.clearRect(d?w-n:0,j,n,1)
    }
    return {c,pins}
  }
  function show(s,x,y,w,h,tall){
    const j=Number(tall),{c,pins}=sheets[j]||(sheets[j]=carve(tall));
    const dx=w/c.width,dy=h/c.height;
    Cut.print(c,x,y,w,h);
    const size=tall?w/2:w/4;
    pins.forEach(([u,v],i)=>{
      const cx=x+dx*u,cy=y+dy*(v+3),on=i===s.level,done=s.book.maps[i]?.cleared;
      const hot=button('route'+i,Crossing.names[i],x+size*(i%(tall?2:4))+2,
        y+(tall&&i>=2?h/2:0)+2,size-4,(tall?h/2:h)-4);
      const mark=hot?'#fff5cd':on?'#fb784a':done?'#ffd983':'#ad8371';
      const k=min(2.4,dx);
      if(hot||on)glow(cx,cy,31*k,hot?'#ff9b50':'#f23324',.33);
      for(let p=-6;p<=6;p++){
        const a=6-abs(p);
        box(round(cx-a*k),round(cy+p*k),round((2*a+1)*k),Math.ceil(k),a>0?mark:Cut.black);
        if(a>1)box(round(cx-(a-2)*k),round(cy+p*k),round((2*a-3)*k),Math.ceil(k),on?'#7b1023':Cut.black)
      }
      if(done)Cut.stamp('crown',cx,cy,k*.62);
      else box(round(cx-k),round(cy-k),round(3*k),round(3*k),on||hot?Cut.cream:mark);
      const col=hot||on?Cut.cream:'#d0bca7';
      const title=Crossing.names[i],ty=cy+dy*15;
      if(tall||size<212){
        const [first,second]=title.split(' ');
        Cut.type(first,cx,ty,min(13,dy*7.3),col,'center',size-14);
        Cut.type(second,cx,ty+dy*10,min(13,dy*7.3),col,'center',size-14)
      }else label(title,cx,ty+2,22,col,'center','head',size-14);
      if(!tall){
        const fate=on?s.verdict:s.book.maps[i]?.verdict;
        const tint=fate==='blood'?'#ff8e69':fate==='free'?'#8ed7bb':mark;
        const caption=hot?(on?'Продолжить':done?'Снова':'Перейти'):Crossing.witnesses[i].name;
        Cut.type((A.touch?'':String(i+1)+' · ')+caption,cx,cy+dy*(size<212?39:33),min(12,dy*7),tint,'center',size-14)
      }
    })
  }
  return {show}
})();
