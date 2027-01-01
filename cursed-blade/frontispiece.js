/* A blade left on the battlements. The far citadel and the ironwork are
   printed once. Only the torn sash, ash, candle wicks and blade light move. */
const Frontispiece=(()=>{
  'use strict';
  const {min,max,round,floor,sin,cos}=Math;
  const dark='#080812',iron='#191625',blue='#353046',glint='#a37565';
  const trim=['#231422','#533036','#96503d','#d49152','#ffd284','#fff7cc'];
  const steel=['#161324','#382838','#694251','#99707b','#d5aa9b','#ffe7c1'];
  let held;
  function paint(w,h,vertical){
    const c=Cut.paper(w,h),ctx=c.getContext('2d'),rand=Blade.rng(275);
    const x=round(w*(vertical?.395:.68)),y=h-37;
    const at=v=>x+round(v*.245);
    const r=(x,y,w,h,t)=>{ctx.fillStyle=t;ctx.fillRect(round(x),round(y),round(w),round(h))};
    const ray=(x,y,u,v,col,d=1)=>{
      const n=max(abs(u-x),abs(v-y));
      for(let j=0;j<=n;j++)r(x+(u-x)*j/n,y+(v-y)*j/n,d,d,col)
    };
    const dot=(x,y,rad,col)=>{
      for(let v=-rad;v<=rad;v++){
        const span=round(Math.sqrt(rad*rad-v*v));r(x-span,y+v,span*2+1,1,col)
      }
    };
    // Offset the red eclipse so the guard cuts across the edge of the disc.
    ctx.imageSmoothingEnabled=false;
    const bw=round(h*3.99),sun=at(151)+32;
    ctx.drawImage(art.distance,1,941,1252,310,sun-round(bw*.665),0,bw,h);
    r(0,0,w,h,'#09081931');
    for(let i=0;i<180;i++){
      const u=rand()*w,v=rand()*h*.56;
      r(u,v,1,1,i%3?'#d8675530':'#ffaf6140')
    }
    function spire(u,v,side,roof,lit){
      const size=round(side*.5);
      r(u-size,v,side,h-v,iron);
      r(u-size,v,side*.4,h-v,dark);
      r(u+size-1,v,1,h-v,blue);
      for(let j=0;j<roof;j++){
        const a=round((size+2)*(j/roof)**1.68);
        r(u-a,v-roof+j,a*2+1,1,dark);
        if(j%3)r(u+a,v-roof+j,1,1,j%7?blue:glint)
      }
      r(u,v-roof-13,1,16,dark);r(u-2,v-roof-9,5,1,dark);
      for(let j=0;j<3;j++){
        r(u-size-2,v+j*3,side+4,2,dark);r(u-size-2,v+j*3,side+4,1,j?blue:glint)
      }
      for(let j=13;j<h-v;j+=16){
        if(rand()<.18)continue;
        r(u-2,v+j-2,5,11,dark);r(u,v+j-4,1,3,dark);
        if(lit&&rand()>.21){r(u,v+j,1,6,'#ed5932');r(u,v+j+2,1,2,'#fcc479')}
      }
    }
    const axis=x-(vertical?67:82);
    for(const [u,v,a,b] of [[-60,55,18,24],[-41,77,18,35],[-24,102,12,39],[3,86,26,41],
      [-9,125,17,45],[14,111,12,36],[28,74,16,24],[144,85,18,37],[173,65,21,23]]){
      spire(axis+u,h-v,a,b,b>30)
    }
    for(let u=-2;u<w;u++){
      const v=h-round(21+sin(u*.056)*4+sin(u*.132)*2+rand()*2);
      r(u,v,1,h-v,dark);
      if(u%4<2)r(u,v-3,1,3,iron)
    }
    // A broad double edged blade, two recessed channels, inlaid runes.
    const tip=151;
    const band=(u,v,d,e,color)=>r(at(v)+u,y-v,d,e,color);
    for(let v=0;v<=tip;v++){
      const width=min(12,6+floor(v/6));
      for(let u=-width-1;u<=width+1;u++){
        const a=abs(u),light=sin(v*.052+u*.074)*.95-.52;
        const face=a>width?0:a===width?5:a>width-3?4:a===1?3:a===0?1:a<5?2:u<0?1:3;
        const shade=clamp(round(face+light+(rand()-.5)*.8),0,5);
        band(u,v,1,1,a>width?dark:steel[shade])
      }
      if(v>8&&v<144){
        band(-2,v,5,1,'#490e24');
        band(-1,v,2,1,'#9b1123');
        if(v%15>2)band(0,v,1,1,'#f5312b')
      }
      if(v%19===2)band(-12,v,3,1,steel[2]);
      if(v>118)for(const d of [-1,1]){
        const a=round((v-118)*.29);
        band(d*(13-a),v,1,1,trim[3]);band(d*(14-a),v,1,1,trim[1])
      }
    }
    for(let j=25;j<137;j+=21){
      for(let k=-5;k<=5;k++){
        const n=round((5-abs(k))*.63);
        band(-n-1,j+k,n*2+3,1,'#541023');band(-n,j+k,1,1,'#ffb56a');band(n,j+k,1,1,'#ee3831')
      }
    }
    // Wire binding and end stops on the leather grip.
    for(let v=153;v<204;v++){
      const b=v%5;
      band(-6,v,13,1,dark);band(-4,v,9,1,trim[b?1:2]);
      band(-3+floor(b/2),v,2,1,trim[0]);band(3,v,1,1,trim[b?2:4]);
      if(v<168||v>196){
        band(-7,v,15,1,trim[b?1:4]);band(2,v,3,1,trim[3]);
        if(b===2)band(-6,v,13,1,trim[0])
      }
    }
    function jewel(cx,cy,n){
      for(let v=-n;v<=n;v++){
        const a=round((n-abs(v))*.76);
        r(cx-a-3,cy+v,2*a+7,1,dark);r(cx-a-1,cy+v,2*a+3,1,v<0?trim[4]:trim[2]);
        if(a>0){
          r(cx-a+1,cy+v,a*2-1,1,'#530d24');r(cx-a+1,cy+v,a,1,v<0?'#ec382c':'#af162a');
          r(cx,cy+v,1,1,v<0?'#ffb759':'#f43129')
        }
      }
      r(cx-2,cy-3,2,3,'#fff2bb')
    }
    jewel(at(207),y-207,9);
    const u=at(tip),v=y-tip;
    for(const d of [-1,1]){
      // Hand-filed quillons. The outer tines turn back towards the grip.
      for(let j=3;j<64;j++){
        const off=j*.076+sin(j*.066)*6-max(0,j-48)*.84;
        const a=u+d*j,b=round(v+off+j*.18*d),n=round(max(1,10-j*.125));
        r(a,b-n-2,1,n*2+5,dark);r(a,b-n,1,n*2+1,trim[1]);
        r(a,b-n,1,n,trim[2]);r(a,b-n,1,1,trim[4]);
        r(a,b-1,1,2,trim[j%6?3:4]);r(a,b+n-2,1,1,trim[2]);
        if(j%12===0)r(a,b-n-2,1,n*2+4,trim[0])
      }
      for(let j=1;j<=4;j++){
        const a=u+d*(14+j*8),b=v+7+j*1.6*d;
        ray(a,b,a+d*8,b+13-j,dark,5);ray(a+1,b,a+d*8,b+13-j,trim[3],2);
        ray(a+3,b,a+d*9,b+10-j,trim[2])
      }
      jewel(u+d*62,v-12+d*11,5)
    }
    dot(u,v,18,dark);dot(u,v,16,trim[3]);dot(u,v,14,trim[1]);
    for(let i=0;i<16;i++)r(u+14*cos(i*PI/8),v+14*sin(i*PI/8),2,2,trim[i%2?4:2]);
    jewel(u,v,15);
    // Broken slate at the point. Keep the highest edge irregular.
    for(let j=0;j<92;j++){
      const u=x+round((rand()-.5)*253),v=y+round(abs(u-x)*.31)+rand()*28;
      const n=6+round(rand()*17),a=2+round(rand()*6);
      r(u-n,v,n*2,36,dark);r(u-n,v,n*2,a,iron);r(u-n,v,n*2,1,blue);
      if(j%3===0)r(u,v,n,1,glint)
    }
    const candles=[];
    for(const [u,v,h] of [[-54,18,18],[-48,22,10],[-36,19,15],[51,19,27],[61,25,11],[74,28,21],[84,29,8]]){
      const xx=x+u,yy=y+v-h;
      r(xx-2,yy-2,7,h+3,dark);r(xx-1,yy,5,h,trim[2]);r(xx,yy,2,h,trim[3]);
      r(xx-1,yy,4,2,trim[4]);r(xx+3,yy,1,5,trim[4]);r(xx+1,yy-4,1,4,dark);
      candles.push([xx+1,yy-4])
    }
    return {c,x,y,u,v,candles}
  }
  function show(){
    const dh=portrait?min(.71*H,W*1.49):H;
    const h=portrait?305:288,w=round(h*W/dh),scale=W/w;
    if(!held||held.c.width!==w||held.c.height!==h)held=paint(w,h,portrait);
    const {c,u,v,candles}=held;
    Cut.print(c,0,0,W,dh);
    g.save();g.scale(scale,scale);
    const t=reduced?0:clock;
    for(const [x,y] of candles){
      const f=round(4+sin(t*6+x)*1.6);
      glow(x,y-2,24,'#fe6a20',.4+.12*sin(t*4+x));box(x-1,y-f,3,f,'#fea12a');
      box(x,y-f-2,1,f+3,'#fff3af')
    }
    glow(u,v,32,'#df0726',.3+.11*sin(t*2.7));
    // The scarf catches a gust after the narrow binding.
    for(let i=0;i<min(180,w-u+4);i++){
      const sway=sin(i*.068-t*2.8),y=round(v-19+(sway*.21-.18)*min(80,i)+sin(i*.14-t*3)*min(2,i*.1));
      const n=max(1,round(10-i*.06));
      const at=u+6+i;
      box(at,y,1,n,'#56142b');box(at,y,1,round(.5*n),sway<-.45?'#9a1627':'#ce2e30');
      if(i%11>3)box(at,y,1,1,'#d75746');
      if(i<101)box(at,y+n+round(i*.093*(1+sin(t*3+i*.06))),1,2,'#731326')
    }
    g.restore()
  }
  return {show}
})();
