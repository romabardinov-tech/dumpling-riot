/* Pixel stage. The skyline, architecture, playable surfaces and near silhouettes
   each have their own scroll rate. All positions share one integral pixel grid. */
const Panorama=(()=>{
  'use strict';
  const {min,max,round,floor,abs,cos,sin,PI}=Math,clamp=Crossing.clamp;
  const palettes=[
    ['#0c0d19','#171928','#303247','#515970','#9094a9','#d5d9dc','#30192c','#5a1c30','#be5750','#e07540'],
    ['#071318','#0d2329','#173c42','#326065','#82a299','#bcd9bd','#123543','#285451','#5ab3ac','#6ae4b9'],
    ['#0c0b17','#1a182b','#323149','#514e67','#8c8a9e','#d1c9ca','#30213d','#802039','#a43d51','#f36262'],
    ['#120c17','#21111e','#391f2c','#603744','#ab6970','#f0b592','#3b1725','#681729','#cf392f','#fc623d']
  ];
  const ink='#070711',rim='#ffe7ac',copper='#c78047';
  let q,p,z,V,H,Y,L,x0,t,stage,heldScene,world,still;
  let bloody=true;
  const lights=new Map();
  const surface=(w,h)=>{const a=document.createElement('canvas');a.width=w;a.height=h;return a};
  function rect(x,y,w,h,c){q.fillStyle=c;q.fillRect(round(x),round(y),round(w),round(h))}
  function line(x,y,b,d,c,w=1){
    const n=max(1,abs(round(b-x)),abs(round(d-y)));q.fillStyle=c;
    for(let i=0;i<=n;i++)q.fillRect(round(x+(b-x)*i/n),round(y+(d-y)*i/n),w,w)
  }
  function disk(x,y,r,c,b=r){
    for(let j=-b;j<=b;j++){
      const n=round(r*Math.sqrt(max(0,1-j*j/b/b)));
      rect(x-n,y+j,2*n+1,1,c)
    }
  }
  function glow(x,y,r,c,a=.42){
    if(!lights.has(c)){
      const img=surface(96,96),v=img.getContext('2d'),g=v.createRadialGradient(48,48,1,48,48,48);
      g.addColorStop(0,c);g.addColorStop(.33,c+'83');g.addColorStop(.67,c+'25');g.addColorStop(1,c+'00');
      v.fillStyle=g;v.fillRect(0,0,96,96);lights.set(c,img)
    }
    const alpha=q.globalAlpha;q.globalAlpha=alpha*clamp(a,0,1);
    q.drawImage(lights.get(c),round(x-r),round(y-r),r*2,r*2);q.globalAlpha=alpha
  }
  function polygon(vertices,c){
    // Fill each scanline without antialiasing so every edge fits the pixel lattice.
    const ys=vertices.map(v=>v[1]);
    for(let y=Math.ceil(min(...ys));y<max(...ys);y++){
      const xs=[];
      for(let j=0;j<vertices.length;j++){
        const [u,v]=vertices[j],[a,b]=vertices[(j+1)%vertices.length];
        if(y>=min(v,b)&&y<max(v,b))xs.push(round(u+(a-u)*(y-v)/(b-v)))
      }
      xs.sort((a,b)=>a-b);
      for(let j=0;j<xs.length;j+=2)rect(xs[j],y,xs[j+1]-xs[j],1,c)
    }
  }
  function vertical(x,y,w,h,a,b){
    const g=q.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b);rect(x,y,w,h,g)
  }
  function star(x,y,c,a=2){rect(x-a,y,a*2+1,1,c);rect(x,y-a,1,a*2+1,c);rect(x,y,1,1,'#ffffef')}
  function random(n){return Blade.rng((n+833)*1771+z*7323)}
  const range=(r,a,b)=>a+floor(r()*(b-a+1));
  function windowAt(x,y,w,h,lit,bar=true){
    rect(x-1,y-1,w+2,h+2,p[0]);rect(x,y,w,h,lit?p[9]:p[2]);
    if(lit){rect(x,y+1,w,1,rim);rect(x,y+h-2,w,2,z===2?'#9667fa':'#d36231')}
    if(bar){rect(x+floor(w*.5),y,1,h,p[0]);rect(x,y+floor(h*.49),w,1,p[0])}
    rect(x-2,y+h+1,w+4,1,p[3]);
  }
  function roof(x,y,w,h,r,near){
    const dark=near?p[0]:p[1],body=near?p[1]:p[2],edge=near?p[3]:p[4];
    const apex=round(x+w*(.23+r()*.45)),high=y-h;
    rect(x,y,w,L-y+65,body);
    rect(x+w-7,y,7,L-y+42,dark);
    if(near){
      for(let j=0;j<5;j++){
        rect(x+j*floor(w/4),y,2,L+35-y,dark);rect(x,y+4+j*19,w,2,dark)
      }
      line(x,y+20,x+12,y+5,dark,2);line(x+w-14,y+5,x+w-2,y+20,dark,2)
    }
    const cx=x+floor(w*.74);
    rect(cx,high+5,6,h,dark);rect(cx-1,high+4,8,2,body);rect(cx-1,high+4,8,1,edge);
    polygon([[x-6,y+2],[apex,high],[x+w+5,y+2]],dark);
    polygon([[apex,high+1],[x+w+3,y],[apex+6,y]],body);
    if(near)for(let k=0;k<51;k++){
      const n=r(),u=apex+(w+x+4-apex)*n;
      rect(u,high+h*(n+(1-n)*r()),range(r,1,4),1,r()>.6?p[2]:p[0])
    }
    line(x-6,y,apex,high,edge);line(apex,high,x+w+5,y,edge);
    rect(x-6,y+1,w+11,3,dark);
    if(h>21)windowAt(apex-2,high+h*.5,4,6,r()>.36,false);
    for(let j=0;j<3;j++)for(let i=0;i<floor((w-3)/15);i++){
      const a=x+5+i*15,b=y+9+j*19;
      if(r()>.12){
        const lit=r()>.67;
        windowAt(a,b,near?7:4,near?10:6,lit,near);
        if(near&&lit&&j<2&&a<x+w-13)world.windows.push({x:a,y:b})
      }
    }
    if(near&&r()<.65)world.smoke.push({x:cx+3,y:high+3})
  }
  function branch(x,y,dx,dy,w,n,r,bright){
    const b=x+dx,e=y+dy;
    const c=bright?p[2]:p[0];
    line(x,y,b,e,c,w);if(w>2)line(x+w-1,y,b+w-1,e,p[3],1);
    if(n===0){
      // Forked, wind-broken tips with trailing marsh moss.
      const k=sin(b*5)>.2?1:-1;
      for(let j=0;j<3;j++){
        const d=j===0?k:-k,v=j===0?0:4;
        const u=b+d*(5+v+j),a=e-2-j*3;
        line(b,e,u,a,p[0]);line(u,a,u+d*6,a-2-j*3,p[0]);
        if(j===1)line(u+d*4,a-5,u+d*10,a-6,p[1])
      }
      if(r()>.37)world.moss.push({x:b,y:e,len:range(r,12,52)});
      return
    }
    for(const dir of [-1,1]){
      branch(b,e,dx*.32+dir*range(r,9,24),dy*.58+range(r,-6,6),max(1,floor(w*.57)),n-1,r,bright)
    }
  }
  function pine(x,y,w,h,c,r){
    rect(x-1,y-h,3,h,c);
    for(let j=0;j<10;j++){
      const u=j/10,k=w*(.16+.86*u),v=y-h+u*h*.78;
      polygon([[x,v],[x+k,v+h*.21],[x+2,v+h*.17],[x-k,v+h*.22]],c);
      line(x,v,x+k+3,v+h*.18+range(r,-2,2),c)
    }
  }
  function arch(x,y,w,h,body,light,trim){
    const d=w/2,k=h*.42;
    for(let i=0;i<=d;i++){
      const n=round(k*(1-Math.sqrt(1-(1-i/d)**2)));
      for(const u of [x+i,x+w-i]){
        rect(u,y,1,n+4,body);rect(u,y+n+4,1,2,trim);rect(u,y+n+3,1,1,light)
      }
    }
    for(const u of [x-7,x+w-7]){
      rect(u,y-1,14,h,body);rect(u+1,y+1,2,h-2,light);rect(u+9,y+1,3,h-2,trim);
      for(const a of [y-4,y+k,y+h-10]){
        rect(u-4,a,22,6,trim);rect(u-3,a,20,2,light);rect(u,a+3,14,1,body)
      }
    }
  }
  function scaffold(x,y,w,far,r){
    const u=w*.5,shadow=far?p[1]:p[0],hi=far?p[3]:p[2];
    arch(x,y,w,L-y+77,far?p[2]:p[1],hi,shadow);
    for(let a=0;a<w;a+=11)rect(x+a,y-12,7,10,shadow);
    rect(x-6,y-5,w+11,4,shadow);rect(x-6,y-6,w+11,1,p[4]);
    if(z===2){
      for(const k of [.2,.5,.8]){
        const i=x+w*k,low=range(r,16,63);
        line(i,y,i,y+low,shadow);line(i-2,y+low,i+2,y+low,p[4]);
        rect(i-2,y+low+1,5,7,shadow);rect(i-1,y+low+2,3,4,p[9]);
        glow(i,y+low+4,12,p[9],.35)
      }
    }else{
      const k=x+u-7;rect(k,y-38,1,34,shadow);
      if(!far)world.pennants.push({x:k,y:y-36});
      if(far)polygon([[k+1,y-36],[k+22,y-33],[k+17,y-30],[k+27,y-27],[k+1,y-26]],p[7]);
      rect(k,y-37,2,2,rim)
    }
  }
  function landscape(far,width,height){
    const img=surface(width,height),c=q;q=img.getContext('2d');
    const r=random(far?4:6);
    if(z===0||z===3&&far){
      let x=-25;
      while(x<width){
        const w=range(r,far?27:46,far?58:86);
        const j=round(13*sin(x*.023));
        const y=L-(far?range(r,39,73):range(r,8,33))-j;
        const h=range(r,far?14:21,far?34:49);
        if(z===3){
          rect(x,y,w,height-y,p[2]);
          const u=x+w/2;
          polygon([[x-3,y],[u,y-h],[x+w+3,y]],p[1]);
          line(u,y-h,u,y-h-15,p[1]);windowAt(u-2,y+12,4,12,r()>.5,false)
        }else roof(x,y,w,h,r,!far);
        x+=w-range(r,0,9)+(far?0:range(r,0,38))
      }
    }else if(z===1){
      for(let x=-15;x<width;x+=range(r,6,22)){
        pine(x,L+48,range(r,11,24),range(r,far?60:50,far?136:85),far?p[2]:p[1],r)
      }
      if(!far)for(let x=14;x<width;x+=range(r,124,206)){
        branch(x,L+55,range(r,-26,26),-range(r,76,108),range(r,8,16),3,r,false)
      }
    }else{
      const w=far?93:148;
      for(let x=-21;x<width;x+=w){
        scaffold(x,L-(far?80:47),w,far,r);
        if(!far&&r()>.5){
          const y=L-98;
          rect(x-12,y,24,52,p[1]);rect(x-12,y,3,52,p[3]);
          polygon([[x-15,y],[x,y-47],[x+15,y]],p[0]);
          line(x,y-48,x+14,y,p[3]);
          rect(x-14,y,28,2,p[3]);rect(x-9,y+8,18,24,p[0]);rect(x-7,y+6,14,28,p[0]);
          rect(x-12,y+34,24,3,p[3]);rect(x-10,y+38,20,1,p[3]);
          if(z===2)world.bells.push({x,y:y+8});else windowAt(x-3,y+9,7,21,true);
        }
      }
    }
    q=c;return img
  }
  function masonry(a,r){
    const x=a.x,y=L+a.y,w=a.w;
    // Slabs are uneven, with a continuous two-pixel highlight along the collision top.
    rect(x,y,w,320,p[0]);
    for(let i=0;i<10;i++){
      let u=x;
      while(u<x+w){
        const n=min(range(r,11,26),w+x-u),b=y+10+i*8;
        rect(u,b,n-1,7,r()>.61?p[2]:p[1]);
        rect(u+1,b,max(0,n-3),1,p[r()>.35?2:3]);rect(u+1,b+6,n-2,1,p[0]);
        if(r()>.54)rect(u+1,b+1,range(r,1,3),2,p[0]);
        if(r()>.61)line(u+4,b+1,u+1,b+5,p[1]);
        u+=n
      }
    }
    if(z!==1)for(let i=x+21;i<x+w-37;i+=55){
      arch(i,y+19,40,58,p[1],p[3],p[0]);
      for(let j=0;j<40;j++){
        const k=round(16*(1-Math.sqrt(1-((j-20)/20)**2)));
        rect(i+j,y+24+k,1,70,p[0])
      }
      if(z===0)windowAt(i+17,y+34,8,15,r()>.5)
    }
    vertical(x,y+9,w,61,'#0a0a1800','#090b1afc');rect(x,y+70,w,242,'#090b1a');
    rect(x-2,y,w+4,9,ink);
    for(let u=x;u<x+w;){
      const k=min(x+w-u,range(r,10,21));
      rect(u,y,k-1,8,p[2]);rect(u,y,k-1,5,p[3]);
      rect(u,y+1,k-2,1,p[4]);rect(u+1,y+4,k-3,1,p[1]);
      rect(u+1,y+6,round(k*.56),1,p[3]);rect(u,y,1,5,p[4]);
      u+=k
    }
    rect(x,y-1,w,1,p[5]);rect(x,y,w,1,p[4]);
    rect(x,y-1,8,2,rim);rect(x+w-8,y-1,8,2,rim);
    if(z===1||z===0)for(let k=0;k<w;k++){
      const phase=sin(k*.071+x)+sin(k*.037),long=z===1;
      if(phase<(long?-.63:1.55)&&k>3&&k<w-4)continue;
      const len=range(r,1,5)+round(2*phase),at=x+k;
      if(long){
        rect(at,y-1,1,len+3,'#23463c');rect(at,y-2,1,2,'#719474');
        if(r()>.51)rect(at,y-3,1,1,'#bacbaa')
      }
      if(r()<.1){
        const n=range(r,7,long?43:19);
        for(let i=1;i<n;i++){
          const a=at+round(1.5*sin(i/4));rect(a,y+i,1,1,'#263543');
          if(i%4===0)rect(a-2,y+i,3,2,long?'#478453':'#4a6354')
        }
      }
    }
    for(const edge of [x,x+w-7]){
      rect(edge,y+8,7,29,p[0]);rect(edge+1,y+9,4,23,p[2]);
      for(let j=0;j<3;j++)rect(edge,y+9+7*j,6,2,p[3])
    }
  }
  function cache(s){
    const old=q;heldScene=s.map;L=206;
    world={smoke:[],windows:[],moss:[],bells:[],pennants:[]};
    world.back=landscape(true,round(s.map.width*.24)+680,344);
    world.mid=landscape(false,round(s.map.width*.55)+680,344);
    // Flat strips below the horizon are extended with the same base colour on tall displays.
    const blocks=world.blocks=surface(s.map.width,190);
    q=blocks.getContext('2d');L=61;
    for(const a of s.map.ground)masonry(a,random(a.x));
    L=206;q=old
  }
  function scenery(s,near){
    const img=near?world.mid:world.back,k=near?.55:.24;
    const off=round(x0*k),y=Y-L;
    q.save();q.globalAlpha=z>=2?(near?.59:.37):(near?.88:.51);
    q.drawImage(img,-off,y);
    if(near)life(off,y);
    if(y+344<H)rect(0,y+343,V,H,p[0]);
    if(near&&!still)for(const a of world.smoke){
      const x=a.x-off;if(x<-26||x>V+10)continue;
      for(let j=0;j<8;j++){
        const u=(t*.41+j/8+a.x*.003+20)%1;
        q.globalAlpha=.27*(1-u);
        disk(x+u*(24+sin(t*.72)*9)+sin(u*8+t)*4,a.y+y-u*37,round(2+u*6),'#9d94c1',round(2+u*4))
      }
    }
    q.restore();
    vertical(0,Y-112,V,159,'#15143000',near?p[0]+'c3':p[1]+'98')
  }
  function life(off,dy){
    // Each moving detail belongs to an architectural feature in the cached layer.
    q.save();
    for(const a of world.windows){
      const x=a.x-off,y=a.y+dy;
      if(x<-10||x>V+10)continue;
      const key=a.x*31+a.y,light=sin(2.2*t+key)*.09+.18;
      glow(x+3,y+3,11,'#ff9344',light);
      if(key%4)continue;
      const u=round(11*sin(t*.71+key))+3;
      if(u<1||u>5)continue;
      rect(x+u-1,y+2,3,3,p[0]);rect(x+u-1,y+5,3,5,p[0])
    }
    for(const a of world.moss){
      const x=a.x-off,y=a.y+dy;
      if(x<-17||x>V+17)continue;
      for(let j=0;j<a.len;j++){
        const swing=sin(t*1.6+x*.01-j*.055)*.12;
        const u=x+round(j*swing+sin(a.x+j*.2));
        rect(u,y+j,1,1,'#0e2427');
        if(j%5===1){
          const k=j%2?-1:1;
          rect(u+k,y+j,2,3,'#1d393d');rect(u+k,y+j-1,2,1,'#36585a')
        }
      }
    }
    for(const a of world.bells){
      const x=a.x-off,y=dy+a.y,swing=sin(t*1.73+a.x)*2.5;
      if(x<-19||x>V+19)continue;
      const u=round(x+swing);
      rect(x-6,y+1,13,2,p[2]);line(x,y+3,u,y+8,'#b48c7c',2);
      disk(u,y+10,5,'#b9987d');rect(u-5,y+10,11,7,'#946d65');
      rect(u-4,y+9,2,7,'#e2bf8c');rect(u-7,y+16,15,3,'#ddb384');
      rect(u-6,y+17,12,1,'#8e6d6c');disk(round(u+2*sin(t*1.73+a.x-.9)),y+20,2,rim)
    }
    for(const a of world.pennants){
      const x=a.x-off,y=dy+a.y;
      if(x<-36||x>V)continue;
      for(let j=1;j<=27;j++){
        const d=sin(t*4.3+a.x-j*.23);
        const h=12-round(j*.21)-(j>16?round(4*sin((j-16)*PI/11)):0);
        const v=round(j*.19+d*j*.12);
        rect(x+j,y+v,1,h,d<0?'#752137':'#a43243');
        rect(x+j,y+v,1,1,'#cc805f')
      }
    }
    q.restore()
  }
  function sparkles(s){
    // Weather is anchored in world space. A minute amount of near rain is
    // rendered separately, avoiding a single sheet stuck to the camera.
    for(let i=0;i<96;i++){
      const d=(i*313%101)/101;
      let u=(i*173.6-x0*.76+t*(z===0?-30:7)*d)%(V+50);if(u<0)u+=V+50;
      u-=25;const v=(i*88.77+t*(z===0?256+d*91:z===1?10:17))%H;
      if(z===0){line(u,v,u-1,v+4+4*d,i%3?'#a1cbff42':'#a6cbff76');continue}
      const y=z===1?v:H-v,x=u+6*sin(1.7*t+i);
      if(z===1&&i%3===0){rect(x,y,round(2+sin(t*3+i)),2,'#b67b45');rect(x+1,y-1,2,1,'#efa856')}
      else{
        const c=z===1?'#75e4c8':z===2?'#c2afc6':'#ff7344';
        if(i%5===0)glow(x,y,6,c,.53+.3*cos(t*4+i));
        rect(x,y,d>.8?2:1,1,d>.41?c:c+'8a')
      }
    }
  }
  function flight(x,y,phase,dir=1,rest=false){
    q.save();q.translate(round(x),round(y));q.scale(dir,1);
    const c=z===2?'#1a1135':'#16142f';
    if(rest){
      const look=sin(phase)>.6?2:0;
      line(-1,0,0,-3,c);line(2,0,2,-3,c);rect(-4,-6,8,5,c);
      line(-3,-5,-9,-3,c,2);rect(1+look,-9+look,5,5,c);rect(6+look,-7+look,3,1,c);
      rect(4+look,-8+look,1,1,rim);rect(-4,-6,5,1,p[3])
    }else{
      const k=floor(phase*14)%6,j=[-5,-3,0,2,4,0][k],v=[-6,-1,3,6,2,-3][k];
      for(const d of [1,-1]){
        line(0,0,d*4,j,c,2);line(d*4,j,d*7,v,c);line(d*3,j+1,d*6,v+1,c)
      }
      rect(-3,0,7,2,c);rect(2,0,3,1,c)
    }
    q.restore()
  }
  function skies(s){
    const pic=art.distance,full=max(194,round(Y*1.04)),h=min(full,245),w=round(h*3.99),top=full-h;
    const travel=x0/max(1,s.map.width-V);
    const inset=clamp(w*[.305,.359,.52,.662][z]-V*(z===0&&V>367?.37:.59),0,w-V);
    // Keep landmarks within the panorama without ever mirroring or repeating it.
    const dest=z===3?max(0,inset-V*(top?.21:.56)):min(w-V,inset+max(111,V*.49));
    const offset=round(inset+(dest-inset)*travel);
    q.imageSmoothingEnabled=false;
    rect(0,0,V,H,p[1]);
    const sy=[1,314,627,941][z];
    if(top){
      vertical(0,0,V,top,p[0],p[1]);
      for(let i=0;i<34;i++){
        const x=(i*173+1430-offset)%(V+28)-14,v=(i*71)%top;
        rect(x,v,1,1,sin(t+i)>.36?p[5]:p[3])
      }
    }
    q.drawImage(pic,1,sy,1252,310,-offset,top,w,h);
    if(top){
      vertical(0,top,V,z===0?22:47,p[1],p[1]+'00');
      for(let j=0;j<4;j++){
        const x=(j*213+t*5+1700-offset)%(V+289)-143;
        q.save();q.translate(round(x),top-14-j%2*34);q.scale(1,.17);
        glow(0,0,124,p[3],.29);q.restore()
      }
    }
    vertical(0,full-28,V,28,p[1]+'00',p[1]);
    if(z===0||z===3){
      const x=w*(z===0?.302:.665)-offset;
      glow(x,top+h*.234,61,z===0?'#aab5e4':'#ce1835',.09)
    }
    if(z===2){
      for(let j=0;j<4;j++){
        const x=round(j*230-offset+126+6*sin(t+j));
        polygon([[x,0],[x+14,0],[x-85,Y],[x-130,Y]],'#fff9e70d');
        polygon([[x+19,0],[x+22,0],[x-74,Y],[x-83,Y]],'#fff9e713')
      }
    }
    if(z!==2)for(let j=0;j<6;j++){
      const x=(t*(12+j%2*4)+j*115+240-x0*.14+1200)%(V+340)-170,y=round(top+h*(.16+.085*(j%3)));
      for(let i=0;i<13;i++)rect(x+i*7,y+round(sin(i+j)*3),round(9+15*sin(i*.27)),1+(i%3),'#a2a3cb09')
    }
    if(z!==2)for(let j=0;j<6;j++){
      const x=(t*18+V*.5+14*j-x0*.21+2400)%(V+110)-40;
      q.save();q.globalAlpha=.72;q.translate(round(x),round(top+h*.385+cos(t+j*.6)*4+sin(j*3)*6));
      const u=round(cos(t*6+j*2)*2);
      line(-3,u,0,1,p[1]);line(0,1,3,u,p[1]);q.restore()
    }
    scenery(s,false);
    // Fog between the spires, roofs and nearest trees.
    for(let j=0;j<6;j++){
      const u=(j*136+1250+t*(3+j%2)-x0*.34)%(V+244)-116;
      q.save();q.translate(round(u),Y-48-j%3*13);q.scale(1,.21);glow(0,0,130,p[5],.14);q.restore()
    }
    scenery(s,true);
    if(z===2)for(let i=0;i<4;i++)flight((t*42+i*118+600)%(V+100)-30,100+sin(t*3+i)*8+i*12,t+i);
    for(let i=0;i<s.map.ground.length;i++){
      const a=s.map.ground[i],x=a.x+27,y=Y+a.y;
      if(x-x0<-200||x-x0>V+245)continue;
      if(z===0&&i%3===2){
        const d=abs(x-s.hero.x);
        if(d>36&&!a.bird)flight(x-x0,y-1,t*3,1,true);
        else if(!still){
          if(!a.bird)a.bird=s.t||.01;
          const v=s.t-a.bird;
          if(v<2.6)flight(x-x0+v*93,y-4-62*Math.sqrt(max(0,v)),t)
        }
      }
    }
  }
  function flame(x,y,blue=false,intensity=.7){
    const c=blue?'#ae214d':'#fe6827',h=7+round(2*sin(t*9+x));
    glow(x,y-6,29,c,intensity);
    for(let i=0;i<h;i++){
      const a=(h-i)*.37,b=round(sin(t*7+x+i*.33)*i*.32);
      rect(x+b-a,y-i,2*a+1,1,i<3?rim:i<6?(blue?'#fa7275':'#ffb844'):c)
    }
    rect(x,y-4,2,4,'#ffffcd')
  }
  function lamp(x,y,lit=true,beacon=false){
    const bright=z===2?'#ff3e59':z===1?'#71ede3':'#f28340';
    if(lit)glow(x,y,beacon?42:32,bright,.46+sin(t*5+x)*.06);
    rect(x-5,y-7,11,14,ink);rect(x-4,y-5,9,10,lit?'#94452d':p[1]);
    rect(x-3,y-4,7,8,lit?bright:p[2]);rect(x-1,y-4,3,7,lit?'#fff5b4':p[3]);
    rect(x-6,y-7,13,2,p[0]);rect(x-5,y-7,10,1,copper);rect(x-3,y-9,7,2,ink);rect(x,y-10,1,2,rim);
    rect(x-5,y+5,11,1,copper);rect(x-2,y+7,5,2,p[0]);rect(x,y+9,1,3,copper);
    if(lit)glow(x,y,11,bright,.63);
    if(beacon)star(x,y-18+sin(t*3)*2,lit?rim:'#94fbff',3)
  }
  function post(x,y,lit=true,beacon=false){
    rect(x-2,y-64,5,65,ink);rect(x-1,y-61,1,60,p[4]);
    rect(x-5,y-10,11,9,p[0]);rect(x-4,y-10,9,2,p[3]);rect(x-3,y-7,7,6,p[1]);
    rect(x-3,y-59,24,3,ink);line(x+2,y-48,x+11,y-56,ink,2);
    rect(x-3,y-59,24,1,copper);rect(x+16,y-56,1,7,ink);
    for(let j=0;j<3;j++)rect(x-3,y-43-j*6,7,1,copper);
    rect(x-2,y-66,5,4,copper);rect(x,y-71,1,5,rim);
    lamp(x+16,y-41,lit,beacon)
  }
  function flag(x,y,c,dir=1){
    const speed=t*4.4+x;
    rect(x-1,y-66,3,66,p[0]);rect(x,y-65,1,62,p[4]);rect(x-2,y-68,5,3,copper);
    for(let i=0;i<30;i++){
      const k=sin(speed-i*.25),b=round(k*(i*.105)+i*.14);
      const h=i>22?14-round((i-22)*1.6):17;
      rect(x+(i+1)*dir,y-62+b,1,h,k<-.56?'#581835':k<.42?c:'#c93842');
      rect(x+(i+1)*dir,y-62+b,1,1,'#fb8755');
      rect(x+(i+1)*dir,y-63+b+h,1,1,'#4e142e');
      if(i>=6&&i<=15)rect(x+(i+1)*dir,y-53+b+abs(i-10)-5,1,11-2*abs(i-10),i>8&&i<13?c:rim)
    }
  }
  function ledge(a,x,y){
    const w=a.w;
    if(z===0){
      // A broken iron gallery. Its pale lip is always the solid surface.
      const mid=x+floor(w/2);
      for(const post of [x+4,x+w-6]){
        const end=post<mid?1:-1;
        rect(post-1,y-6,4,50,ink);rect(post,y-6,1,48,p[3]);
        rect(post-2,y+11,6,3,p[2]);rect(post-2,y+11,6,1,copper);
        line(post,y+28,post+end*17,y+5,ink,2);
        line(post+1,y+25,post+end*17,y+5,p[3]);
        polygon([[post-2,y-2],[post,y-9],[post+3,y-2]],p[1]);rect(post,y-8,1,4,p[4])
      }
      for(let i=0;i<w;i++){
        const u=i/w,rag=round(2*sin(i*.36)+1.2*sin(i*1.41));
        const size=round(17-abs(.5-u)*20+rag);
        const b=round(sin(t*3+i*.14)*1.75);
        if(i>7&&i<w-7&&i%23!==0){
          rect(x+i+b,y+7,2,size,ink);
          rect(x+i+b,y+7,1,size-2,i%8<3?'#3e1124':'#69192c');
          if(i%13>3)rect(x+i+b,y+size+2,1,1,'#a9644b')
        }
        rect(x+i,y,1,9,ink);rect(x+i,y+1,1,4,i%12===0?p[1]:p[2]);
        if(i%6===1)rect(x+i,y+3,1,1,copper)
      }
      for(let j=0;j<2;j++){
        const u=mid+(j?1:-1);
        line(mid,y+17,u+(j?3:-3),y+11,'#cc804f');line(u+(j?3:-3),y+11,mid,y+6,'#e1ac68')
      }
      rect(mid,y+8,1,8,rim);rect(x,y-1,w,1,p[5]);rect(x,y,w,1,p[4]);
      for(const u of [x,x+w-5])rect(u,y-1,5,2,'#d7a86f')
    }else{
      if(a.bob){
        for(const u of [x+6,x+w-7]){
          for(let j=0;j<13;j++)rect(u-1,y-46+j*4,2,2,p[5]+'73');
          star(u,y+13+sin(t*4+u)*2,'#9bfff1',2)
        }
      }else if(z!==1){
        rect(x+7,y+9,5,12,p[0]);rect(x+w-12,y+9,5,12,p[0]);
        for(let i=0;i<8;i++){
          rect(x+6+i,y+14+i*2,4,2,p[2]);rect(x+w-9-i,y+14+i*2,4,2,p[2])
        }
      }
      rect(x-1,y,w+2,10,ink);rect(x,y,w,7,p[2]);rect(x,y+1,w,3,p[3]);
      for(let i=3;i<w-3;i+=8){
        rect(x+i,y+2,1,5,p[1]);rect(x+i-1,y+2,1,3,p[4]);
        if(z===1){
          const h=7+round(5*cos(i));
          line(x+i,y+6,x+i+2,y+h+5,p[2]);rect(x+i,y+h+3,4,3,p[3]);rect(x+i-1,y+h,3,1,p[4]);
          rect(x+i,y-4,2,4,p[3]);rect(x+i+1,y-6,2,4,p[4])
        }
      }
      rect(x,y-1,w,2,a.bob?'#94f4ed':p[5]);
      for(const u of [x+3,x+w-5])rect(u,y+3,2,3,rim)
    }
  }
  function archway(x,y,open){
    const c=open?'#82fff1':'#ed5956';
    glow(x,y-30,55,c,.43);
    for(let j=0;j<68;j++){
      const w=j<26?round(21*Math.sqrt(1-(1-j/26)**2)):21;
      rect(x-w,y-68+j,w*2+1,1,p[0]);rect(x-w+1,y-68+j,2,1,p[5]);rect(x+w-2,y-68+j,2,1,p[3]);
      if(w>6)rect(x-w+5,y-64+j,w*2-10,1,open?'#133c52':'#31142b')
    }
    vertical(x-16,y-41,32,41,c+'11',c+'b0');
    for(let j=0;j<4;j++){
      const v=(t*.43+j/4)%1;
      rect(x-11+j*7,y-42*v-4,2,4,c);
    }
    for(const k of [-1,1]){const u=x+k*23;rect(u-4,y-46,9,46,p[1]);rect(u-3,y-46,3,46,p[3]);
      for(let j=0;j<5;j++)rect(u-5,y-42+j*10,11,2,p[4]);flame(u,y-47,!open)}
    star(x,y-52,open?rim:c,5);
    const v=sin(t*4)*2;
    line(x-3,y-25+v,x+2,y-20+v,rim,2);line(x+2,y-20+v,x-3,y-15+v,rim,2)
  }
  function grave(x,y,dir){
    // Weathered memorial swords pierced into small cairns, deliberately
    // duller than the held blade and set behind the collision edge.
    q.save();q.translate(x,y);q.scale(dir,1);
    line(-5,-28,1,-1,ink,3);line(-3,-21,1,-1,p[3]);
    line(-2,-20,2,-1,p[2]);line(-10,-19,3,-22,ink,2);
    line(-10,-20,3,-23,p[4]);rect(-6,-30,4,3,copper);
    for(let i=0;i<11;i++){
      const v=sin(t*3-i*.36+x)*i*.25;
      rect(-5-i,-23+v+i*.35,1,3,i%4?'#5c172b':'#882434')
    }
    for(let j=0;j<4;j++){
      const a=round(8*cos(j*2.7)),h=2+j%3;
      disk(a,-2,5,p[1],h);rect(a-2,-2-h,4,1,p[3])
    }
    q.restore()
  }
  function lightGround(s){
    const h=s.hero,front=h.dir*12+h.x-x0;
    for(const a of s.map.ground){
      const x=a.x-x0,y=Y+a.y;
      if(x>V||x+a.w<0)continue;
      const lit=a.i===0&&z<3||a.i%4===2,marker=s.map.markers.findIndex(v=>v.i===a.i);
      if(lit&&z!==3||marker>=0&&marker<s.mark){
        const cx=x+(lit&&z!==3?30:47);
        const c=['#ff993c','#74e8c1','#ff3453','#fa7634'][z];
        glow(cx,y-34,52,c,.23);
        q.save();q.translate(cx,y+1);q.scale(1,.17);
        glow(0,0,30,c,.4+.06*cos(5.1*t+a.i));q.restore();
        for(let i=0;i<17;i++){
          const dx=round(14*sin(159*i+t*.9));
          rect(cx+dx,y+i%6,1+i%4,1,c+'78')
        }
      }
      const dx=front-x;
      if(dx>2&&dx<a.w-2&&Math.abs(h.y-a.y)<40){
        const bright=clamp(1-Math.abs(h.y-a.y)/40,0,1);
        q.save();q.translate(front,y+1);q.scale(1,.22);
        glow(0,0,21,'#fa3146',bright*.27);q.restore()
      }
    }
    if(h.stand===-1){
      let nearest=68;
      for(const a of s.map.all)if(h.x>=a.x&&h.x<=a.x+a.w&&h.y<a.y)nearest=min(nearest,a.y-h.y);
      if(nearest<68){
        q.save();q.globalAlpha=(1-nearest/68)*.78;
        disk(h.x-x0,Y+h.y+nearest,14-round(nearest*.08),ink,2);q.restore()
      }
    }
  }
  function wisp(x,y,j,hero){
    const d=x-hero;
    x+=Math.sign(d)*max(0,1-abs(d)/45)*12;
    y-=max(0,1-abs(d)/45)*18;
    const u=round(x+7*cos(t*.85+j)),v=round(y+4*sin(t*1.6+j));
    glow(u,v,17,'#44e9cc',.43+.06*sin(t*3+j));
    for(let k=0;k<11;k++){
      const a=u+round(sin(t*3+j-k*.5)*k*.36);
      rect(a,v-k,k<4?3:1,1,k<4?'#b8ffe5':k<8?'#58cba7':'#448c8f')
    }
    disk(u+1,v,2,'#90efc5',2);rect(u,v-1,2,2,'#e1fff6')
  }
  // Hinged hoops, dangling links and old iron are a common motif across
  // all districts. Keep the cage against the curb, under the first ledge.
  const clothColors=['#5b516b','#d7bd9e','#746181','#515065'];
  function chain(x,y,h,sway=0){
    for(let i=0;i<h;i+=4){
      const u=x+round(i/h*sway);
      rect(u-1,y+i,3,5,ink);rect(u,y+i,1,3,i%8?'#93828a':'#5d5056');
      if(i%8===0){rect(u+1,y+i+1,1,3,'#554355');rect(u-1,y+i+1,1,3,'#877968')}
    }
  }
  function witness(x,y,free=false){
    q.save();q.translate(x,y);
    if(free)q.scale(-1,1);
    const shade=clothColors[z],skin=['#a26954','#aa6651','#b69482','#b77f70'][z];
    const v=round(sin(t*2.7)*.67)+(free?-5:0);
    disk(-1,0,13,'#08050e',2);
    polygon([[-11,0],[-7,-15+v],[-3,-21+v],[5,-20+v],[9,-1],[2,0]],ink);
    polygon([[-9,-1],[-5,-18+v],[3,-19+v],[8,-1],[2,-3]],shade);
    for(let j=0;j<3;j++)line(1-j*2,-16+v,1-j*4,-1,'#291c2c',2);
    if(!free){
      line(-4,-9,-10,-4,ink,4);line(-10,-4,0,-1,'#393040',3);
      rect(-6,-4,6,2,shade)
    }
    const a=free?0:-2,b=-23+v;
    disk(a,b,7,ink,7);disk(a,b-1,6,z===1?'#833525':z===2?'#b88977':shade);
    rect(a-5,b,7,5,'#392332');rect(a-6,b,4,4,skin);rect(a-6,b+1,2,1,'#22111c');
    if(z===0||z===1){
      polygon([[a-8,b],[a-4,b-7],[a+3,b-6],[a+7,b+6],[a+2,b+4],[a-1,b-2]],shade);
      line(a-7,b-1,a-4,b-6,z?'#fae2ad':'#9a92a2')
    }
    if(z===2){rect(a-7,b-1,13,3,'#751524');line(a-6,b+1,a+5,b-1,'#c03e3b')}
    if(z===3||z===1)for(let i=0;i<6;i++)disk(a+4+i*.7,b+i*2,2,z===3?'#aea29e':'#ac593c',2);
    line(-5,-15+v,-8,-8+v,ink,4);line(-5,-15+v,-8,-8+v,shade,2);
    line(-7,-8+v,-2,-10+v,skin,2);
    if(!free){rect(-6,b+5,10,3,ink);rect(-5,b+5,8,1,copper);rect(-5,b+6,3,2,'#ef4239')}
    q.restore()
  }
  function prison(s){
    const x=Crossing.witnesses[z].x-x0,y=Y;
    if(x<-53)return;
    const free=s.verdict==='free',v=s.fx.find(a=>a.id==='verdict'),u=v?v.age/v.life:1;
    const light=free?'#7ddacf':'#f52b28';
    glow(x,y-15,44,light,s.verdict?.19:.37);
    for(const d of [-1,1]){
      const k=x+d*16;
      line(k,y-37,k,y,ink,3);line(k,y-36,k,y-1,'#61485a');
      line(k,y-36,x,y-43,ink,3);line(k,y-36,x,y-43,'#a78372');
      rect(k-1,y-39,5,2,copper);
      const ox=x+d*22;rect(ox-1,y-6,3,6,'#946549');rect(ox-1,y-6,2,5,rim);
      disk(ox,y-9+round(sin(t*6+d)*.6),1,'#ffb241',2);glow(ox,y-8,11,'#ff9732')
    }
    rect(x-17,y-35,36,3,ink);rect(x-17,y-35,36,1,'#947571');
    rect(x-18,y-2,38,3,ink);rect(x-17,y-2,36,1,'#765564');
    chain(x+11,y-35,23,sin(t*2)*2);
    if(!s.verdict)witness(x,y);
    else if(free&&v){
      q.save();q.globalAlpha=clamp((1-u)*2,0,1);
      witness(round(x-u*u*64),y,u>.2);q.restore()
    }else if(!free){
      disk(x,y-4,9,'#30192a',3);disk(x-4,y-6,4,'#a18c7b',4);
      rect(x-7,y-6,2,2,ink);rect(x-4,y-6,2,2,ink);rect(x-6,y-3,4,2,'#8e7862')
    }
    for(let i=0;i<4;i++){
      const a=i/3,k=x-14+round(a*28),l=free?x+14-round((1-a)*28*(1-1.42*min(1,u*4))):k;
      rect(l,y-33,2,31,'#0e0716d4');rect(l+1,y-33,1,30,'#6952649e');
      rect(l,y-33,2,2,'#b1916e')
    }
    if(!free){
      line(x-15,y-4,x+14,y-14,'#140c1b',3);
      for(let j=0;j<8;j++)rect(x-14+j*4,y-4-j*1.35,3,1,copper);
      rect(x-4,y-13,8,9,ink);rect(x-3,y-12,6,7,'#97493e');rect(x-2,y-11,4,1,rim);
      if(!s.verdict)star(x,y-9,'#ff402e',2)
    }
    if(!s.verdict&&z===0)star(x,y-42+sin(t*3),rim,2);
    if(!v)return;
    for(let i=0;i<15;i++){
      const f=clamp((u-i%6*.043)*1.45,0,1);
      const dx=free?sin(i*4.8)*(12+24*f):f*(s.hero.x-x0-x);
      const dy=free?24*f*f-(10+i%6*6)*sin(f*3.14):-sin(f*PI)*(22+i%7*4)-11*f;
      if(f>=1||dy>=9)continue;
      rect(x+dx+cos(i+7*f)*6,y-10+dy,2,3,free?rim:'#e5313d')
    }
    glow(x,y-17,56,light,1-u)
  }
  function gibbet(x,y,index){
    // Wrought-iron hooks hanging from ruined archways. A slow pendulum
    // moves the restraint and its short free tail as a single piece.
    const flip=index%2?1:-1;
    q.save();q.translate(x,y);q.scale(flip,1);
    const dark='#100c19',bronze='#564252';
    rect(-3,-93,8,93,dark);rect(-2,-90,2,86,bronze);
    line(0,-62,21,-84,dark,5);line(1,-62,21,-83,bronze);
    rect(-8,-88,45,6,dark);rect(-6,-88,39,1,bronze);
    for(let j=0;j<3;j++){rect(-5,-81+j*5,12,2,bronze);rect(-6,-7+j*3,14,2,dark)}
    for(let j=0;j<2;j++){
      const height=j?21:34,step=sin(t*1.62+index+j*.81)*(j?2:4);
      const px=30-j*13;
      chain(px,-82,height,step);const u=px+round(step),v=-82+height;
      disk(u,v,4,dark,5);
      line(u,v+3,u-3,v+8,dark,2);line(u-3,v+8,u-7,v+5,dark,2);line(u-7,v+5,u-7,v+1,bronze);
      rect(u-2,v-2,4,1,bronze)
    }
    for(let j=0;j<3;j++){
      const u=-9+j*9,v=-4-abs(j%2)*4;
      disk(u,v,4,'#877468',4);rect(u-3,v,2,2,dark);rect(u,v,2,2,dark);
      rect(u-1,v+2,1,1,dark);rect(u-2,v+3,4,2,'#675650')
    }
    q.restore()
  }
  // Story landmarks lie behind the collision plane and follow the street.
  function lintel(x,y,h,stone){
    const color=stone?p[3]:'#6c4550';
    rect(x-24,y-h,42,h,ink);
    for(let i=0;i<6;i++){
      const u=x+i*5-15;
      rect(u,y-h,4,h,i%2?p[1]:p[0]);
      rect(u,y-h,1,h,i%2?p[2]:p[1])
    }
    for(const dy of [-h+4,-h+13,-20,-12,-6]){
      rect(x-23,y+dy,43,5,ink);rect(x-21,y+dy,38,1,color);
      rect(x-19,y+dy+2,38,2,p[1]);rect(x+13,y+dy+2,2,1,copper)
    }
    rect(x+15,y-h,3,h,p[0]);rect(x+14,y-h,1,h,color)
  }
  function infirmary(origin,ground){
    const r=random(228);
    q.save();q.translate(origin,ground);
    lintel(7,0,124,false);
    rect(-15,-105,24,76,'#201321');
    for(let j=0;j<21;j++){
      const dx=range(r,-12,7);rect(dx,-96+j*3,range(r,2,5),1,j%3?p[2]:'#512c32')
    }
    // The boarded door has three bent nail heads. Its sign swings on two stays.
    for(const a of [-1,1]){
      const x=a<0?-11:23;
      line(x,-67,x-a*32,-30,ink,7);
      line(x+1,-67,x-a*32+1,-30,'#4a2d32',5);
      line(x,-66,x-a*32,-29,'#7e5141')
    }
    for(const [u,v] of [[22,-65],[18,-61],[20,-31]])rect(u,v,2,2,'#d7a677');
    for(let i=-1;i<=1;i++)line(-8,-88+i,34,-102+i,ink,4);
    for(let i=0;i<4;i++){
      const u=22+i*6;
      line(u,-94,u-12,-59,ink,3);line(u,-93,u-12,-59,p[2])
    }
    line(-20,-123,59,-89,ink,7);line(-20,-125,61,-90,p[3]);
    for(let j=0;j<23;j++){
      const u=j*4-24,v=-124+j*1.72;
      line(u,v,u+1,v+6,ink,3);line(u+2,v,u+2,v+3,p[3]);rect(u+1,v,2,1,p[4])
    }
    rect(-9,-85,74,5,ink);rect(-9,-85,72,1,'#774647');rect(-3,-81,62,1,p[2]);
    for(const k of [14,19,32,55,61])rect(k,-84,1,1,copper);
    const sway=round(2*sin(t*1.96));
    for(const k of [37,55])chain(k,-81,10,sway);
    q.save();q.translate(46+sway,-62);
    disk(0,0,13,ink,11);disk(0,0,11,'#885039',10);disk(0,0,10,'#311927',9);
    for(let i=-7;i<8;i+=3)rect(-7,i,15,1,'#5e2e31');
    for(const a of [-1,1]){
      line(-6,-6*a,6,6*a,ink,2);line(-6,-6*a,6,6*a,'#d9a268')
    }
    disk(0,-2,5,ink,5);disk(0,-2,4,'#d9a268',4);
    rect(-2,1,5,3,'#c27c4f');rect(-3,-3,2,2,ink);rect(1,-3,2,2,ink);rect(0,0,1,2,ink);
    rect(-2,-6,5,1,rim);rect(-1,11,3,3,copper);rect(0,14,1,3,copper);
    q.restore();
    // A discarded wheelbarrow and shovel in the light of the old door.
    disk(27,-8,8,ink);disk(27,-8,7,'#5e3840');disk(27,-8,6,ink);
    for(let i=0;i<6;i++)line(27,-8,27+6*sin(1.047*i),-8+6*cos(1.047*i),'#8c6146');
    rect(26,-9,3,3,p[3]);
    line(37,-4,45,-29,ink,3);line(37,-4,45,-29,'#86524a');
    line(43,-30,48,-28,ink,2);line(43,-30,48,-28,copper);
    polygon([[33,-4],[32,-12],[42,-9],[38,-3],[34,-1]],p[2]);line(32,-12,42,-9,p[4]);
    q.restore()
  }
  function votiveTree(x,y,free){
    q.save();q.translate(x,y);
    const r=random(449);
    for(const [px,py,u,v,n] of [[-13,-85,19,-57,19],[15,-52,5,-11,15],[10,-20,-1,-1,22],
      [4,-69,55,-107,10],[41,-90,74,-88,5],[2,-60,-25,-130,15]]){
      line(px,py,u,v,ink,n);
      for(let j=0;j<6;j++){
        const a=range(r,0,n-1);
        line(px+a,py,u+a,v,j%2?'#153433':'#0e2329')
      }
    }
    for(let j=0;j<10;j++){
      const u=range(r,15,65),v=range(r,0,8);
      line(9,-20,u,-v,ink,5);line(10,-20,u,-v,'#2f5046',1)
    }
    for(let i=0;i<35;i++){
      const x=i*2+9,y=-90-round(11*sin(i*.158))-range(r,0,9),n=range(r,6,48);
      for(let j=0;j<n;j+=2){
        const u=x+round(j*.06*sin(t*1.58-i*.17+j*.07));
        rect(u,y+j,1,3,'#0c1a21');
        if(j%8===0){rect(u-1,y+j,2,3,'#1c413f');rect(u-1,y+j,1,1,'#436153')}
      }
    }
    for(const [j,l] of [[35,27],[54,41],[70,23]]){
      const sway=round(3*sin(t*1.59+j*.07)),v=-89+l;
      line(j,-89,j+sway,v,'#917253');rect(j-1+sway,v-2,3,2,'#be6c4a');
      const u=j+sway;
      for(let k=0;k<8;k++)rect(u-1+sin(k*.6+t*3),v+k,3,1,k===3?'#ce4240':'#b09a79');
      glow(u,v+8,15,free?'#7bfff4':'#80c696',.4)
    }
    for(let i=0;i<19;i++){
      const u=range(r,-12,44),v=-range(r,5,16);
      line(u,0,u+4,v,p[2]);rect(u+4,v,2,2,'#739565')
    }
    q.restore()
  }
  function reliquary(x,y){
    q.save();q.translate(x,y);
    lintel(4,0,173,true);
    // Hooded mourner with the scales of the court and an extinguished eye.
    for(let j=0;j<3;j++){
      const u=5-j*7;
      rect(u,-119,3,115,p[2]);rect(u,-119,1,112,p[3])
    }
    polygon([[8,-18],[18,-75],[35,-86],[51,-68],[57,-16]],ink);
    polygon([[14,-20],[21,-71],[36,-79],[48,-65],[53,-20]],p[2]);
    for(const k of [19,26,32,39,45])line(k,-21,31,-67,k%2?p[1]:p[3],2);
    disk(34,-87,18,'#855446');disk(34,-87,17,ink);disk(34,-87,15,'#47172e');
    for(let i=0;i<12;i++){
      const a=i*PI/6;
      line(34,-87,34+14*cos(a),-87+14*sin(a),p[0]);
      rect(34+17*cos(a),-87+17*sin(a),1,1,'#dba55c')
    }
    polygon([[21,-69],[23,-91],[32,-99],[43,-95],[48,-73],[35,-64]],p[1]);
    polygon([[24,-75],[27,-89],[34,-93],[41,-87],[44,-78],[36,-70]],ink);
    line(23,-91,32,-99,p[4]);line(32,-99,43,-95,p[3]);line(27,-87,42,-84,'#bd6760',2);
    for(const k of [20,48]){
      line(k,-70,35,-52,p[1],6);line(k,-70,35,-53,p[3]);
      line(k,-71,34,-56,p[4])
    }
    line(34,-56,58,-70,p[2],4);line(34,-57,58,-71,p[4]);
    rect(56,-76,3,9,'#806251');line(42,-74,72,-74,copper);
    for(const u of [45,69]){
      line(u,-74,u-4,-61,p[3]);line(u,-74,u+4,-61,p[3]);
      rect(u-5,-61,11,2,'#a0735b');rect(u-3,-59,7,2,p[2])
    }
    for(let j=0;j<4;j++){
      rect(9-j*2,-20+j*5,51+j*4,5,p[1]);rect(9-j*2,-20+j*5,51+j*4,1,p[3])
    }
    for(const [u,h] of [[18,14],[24,8],[42,7],[49,12],[53,9]]){
      rect(u,-h-21,2,h,p[4]);rect(u,-h-21,1,h,p[5]);flame(u,-h-21,false,.22)
    }
    glow(42,-31,39,'#ffa14c',.35);
    q.restore()
  }
  function standard(x,y){
    q.save();q.translate(x,y);
    lintel(3,-1,148,true);
    for(const u of [0,20,47]){
      rect(u,-113,2,97,ink);rect(u,-116,1,100,'#91413e');
      polygon([[u-3,-109],[u+1,-125],[u+4,-109]],p[3]);rect(u,-122,1,9,copper)
    }
    rect(-11,-103,70,5,ink);rect(-9,-103,68,1,copper);
    for(let j=0;j<38;j++){
      const n=round(55-abs(19-j)*.76+sin(j*3.47)*3);
      if(j%15===0)continue;
      for(let k=0;k<n;k++){
        if((k+j)%4&&k<n-2&&k%3)continue;
        const wave=sin(j*.32+t*2+k*.056),u=9+j+round(k*.066*wave);
        const col=j===1||j===36||k>n-5&&k<n-3?'#bc6b46':wave>.37?'#7a1529':wave>-.38?'#571123':'#3e1123';
        rect(u,-98+k,2,3,col)
      }
    }
    for(let j=0;j<=16;j++){
      const n=round(3+8*abs(cos(j*PI/8))**3);
      rect(21+j,-72-n,1,n,j%3?'#c37845':'#ffe19b');rect(21+j,-71,1,2,'#d28858')
    }
    for(const u of [28,39,45]){
      line(u,-2,u-5,-28,ink,3);line(u,-2,u-5,-28,p[3]);
      line(u,-14,u+6,-10,ink,3)
    }
    polygon([[17,-28],[57,-28],[49,-17],[26,-17]],p[0]);
    rect(17,-29,41,3,ink);rect(17,-29,41,1,copper);rect(25,-18,24,1,'#89392d');
    for(let j=-3;j<=3;j++){
      q.save();q.translate(36+j*4,-30);q.scale(1.55,1.42+.5*sin(j+t*4));flame(0,0,false,.12);q.restore()
    }
    glow(37,-33,41,'#ec4624',.39);
    q.restore()
  }
  function landmark(s){
    // Unlike the tiled roofs this layer is in world space. Keep the entrances
    // and their storytelling details grounded when the hero jumps.
    if(x0<100){
      const at=-x0;
      if(z===0)infirmary(at,Y);
      else if(z===1)votiveTree(at,Y,s.verdict==='free');
      else if(z===2)reliquary(at,Y);
      else standard(at,Y)
    }
    for(const j of [4,8]){
      const a=s.map.ground[j],x=a.x-x0,y=Y+a.y;
      if(x>V+12||x<-136)continue;
      if(z===0){
        // Sheets left out in the rain. A torn hem moves more than its line.
        for(let i=0;i<118;i++){
          const v=y-98+round(sin(i*PI/118)*15);
          rect(x+i,v,2,1,p[2]);
          const u=i%33;
          if(u<5||u>26||i>=99)continue;
          const len=26+(floor(i/33)%2)*8-(u%9===1?6:0);
          const light=j===4&&i<33?'#65414c':'#2e2c43';
          for(let k=0;k<len;k+=3)rect(x+i+round(sin(t*3+i*.09)*k*.13),v+k,2,3,u%7<2?p[1]:light)
        }
        for(const u of [x,x+117]){rect(u-1,y-101,4,91,p[0]);rect(u,y-97,1,88,p[2])}
      }else if(z===1)votiveTree(x+51,y,s.verdict==='free');
      else if(z===2)reliquary(x+58,y);
      else standard(x+56,y)
    }
  }
  function environment(s){
    landmark(s);
    const map=s.map;
    for(const a of map.ground){
      const x=a.x-x0,y=Y+a.y,w=a.w;
      if(x>V+16||x+w<-28)continue;
      if(a.i===0&&z<=1)lamp(x+29,y-41);
      if(a.i%4===2){
        if(z===3)flag(x+11,y,'#96243b');
        else post(x+14,y)
      }
      if(a.i%4===1)gibbet(x+17,y,a.i);
      if(z===3&&a.i%2)flag(x+w-16,y,'#94213a',-1);
      if(z===1){
        for(let i=0;i<2;i++)wisp(x+43+w*i*.56,y-19-9*i,a.i*4+i,s.hero.x-x0);
        if(a.i%3===0)grave(x+w-30,y,-1)
      }
      if(z===3&&a.i||z===0&&a.i%3===1)grave(x+floor(w*.35),y,a.i%2?1:-1);
      const n=map.markers.findIndex(m=>m.i===a.i);
      if(n>=0)post(x+31,y,s.mark>n,true);
      if(z===2){
        for(let i=0;i<5;i++){
          const h=7+round(4*sin(i*8.15));
          rect(x+w-27+i*5,y-h,3,h,p[4]);rect(x+w-27+i*5,y-h,1,h,p[5]);
          if(i%2)flame(x+w-26+i*5,y-h,true)
        }
      }
      for(let j=7;j<w-6;j+=7){
        if(sin((a.x+j)*.11)<.35)continue;
        const u=j+x,r=round(sin(t*2.7+j)*1.5);
        const h=z===1?10:4;
        for(let v=-1;v<2;v++)line(u,y,u+v*3+r,y-h+abs(v)*2,p[2]);
        if(z===1){rect(u+1+r,y-h,3,2,p[4]);if(j%3===0)rect(u+r,y-h-2,2,2,'#ffeaa2')}
      }
      if(z===1&&a.i%2===0)for(let j=0;j<3;j++){
        const u=x+w-25+6*j,v=y-j*3-3;
        rect(u,v,2,10,'#81a698');disk(u+1,v,4,'#28759a',2);rect(u-2,v-1,6,1,'#73ffe9');glow(u,v,10,'#43ffd8',.5)
      }
    }
    prison(s);
    if(x0+V>map.gate-111){
      archway(map.gate-x0,Y,Crossing.gatesOpen(s));
      if(Crossing.gatesOpen(s)&&s.verdict==='free')witness(map.gate-x0+35,Y,true)
    }
    if(Y+127<H)rect(0,Y+126,V,H,'#090b1a');
    q.drawImage(world.blocks,-x0,Y-61);
    if(z===0&&!still){
      for(const a of map.ground){
        const x=round(a.x-x0),y=Y+a.y;
        if(x>V||x+a.w<0)continue;
        for(let i=0;i<7;i++){
          const phase=t*1.72+i*.618+a.i,progress=phase-floor(phase);
          if(progress>.29)continue;
          const u=x+6+floor((i*179+floor(phase)*67)%(a.w-11));
          const d=round(14*progress);
          rect(u-d,y-1,2*d+1,1,'#c7e4ffb0');
          for(const j of [-1,1])rect(u+j*d,y-2-3*sin(progress*10.8),1,1,'#aac1e4a0')
        }
      }
    }
    for(const a of map.ledges)if(a.x-x0+a.w>-3&&a.x-x0<V+3)ledge(a,round(a.x-x0),Y+round(a.y));
    for(const [j,b] of map.shards.entries()){
      if(b.got||b.x<x0-12||b.x>x0+V+12)continue;
      const x=b.x-x0,y=round(Y+b.y+1.4*cos(t*3+j)),width=round(1+2*abs(sin(t*3+j*.31)));
      glow(x,y,13,'#ffb326',.3);
      for(let i=-5;i<=5;i++){
        const w=round(width*(1-abs(i)/6));
        rect(x-w,y+i,w*2+1,1,'#9b552a');rect(x-w,y+i,w+1,1,i<1?'#fff590':'#ed8731');
        rect(x,y+i,1+w,1,'#ffbe39');if(i<=1)rect(x-w,y+i,1,1,rim)
      }
      rect(x,y-3,1,5,rim);if((floor(t*8)+j*2)%17===1)star(x-3,y-3,'#fffabe',2)
    }
    for(const item of map.hearts)if(!item.got){
      if(item.x<x0||item.x>x0+V)continue;
      glow(item.x-x0,Y+item.y,13,'#ff3858');heart(item.x-x0,Y+item.y+2*sin(3*t),true)
    }
  }
  function heart(x,y,full){
    const rows=['.aaa.aaa.','abbbabbba','abcbbbbba','abbbbbbba','.abbbbba.','..abbba..','...aba...','....a....'];
    const col={a:full?'#822641':'#55445c',b:full?'#fa4a5a':'#1a1b30',c:full?'#ffe9c4':'#28213a'};
    for(let i=0;i<rows.length;i++)for(let j=0;j<9;j++){
      const c=col[rows[i][j]];if(c)rect(x+j-4,y+i-4,1,1,c)
    }
  }
  // Native pixel flipbooks. Each key defines both feet relative to the hips.
  const strides=[
    [-9,-3,8,0,0],[-10,-6,5,0,1],[-8,-10,2,0,0],[-3,-11,-1,0,-1],
    [3,-8,-4,0,-2],[7,-5,-7,-1,-1],[8,0,-9,-3,0],[5,0,-10,-6,1],
    [2,0,-8,-10,0],[-1,0,-3,-11,-1],[-4,0,3,-8,-2],[-7,-1,7,-5,-1]
  ];
  const executioner=['#130d1c','#301b2c','#583345','#af8474','#ff4039','#791827','#dda45f'];
  const uniforms=[
    ['#161527','#33324a','#595b7a','#bab9bf','#ff4249','#922137','#e7bb78'],
    ['#141728','#22314a','#566b8b','#c2cde1','#40639d','#283751','#ceaf77'],
    ['#121e27','#1c4641','#488468','#bde5b2','#8be4c5','#174639','#c7b581'],
    ['#1a1733','#41315e','#85538d','#d5d9ff','#cd6cff','#611e6c','#7af1ff'],
    ['#1b0e1a','#381b2b','#875031','#d79352','#ca162b','#591127','#ffda86']
  ];
  // Keys are tick, spine lean, hip drop, wrist x/y and blade angle.
  // The hand and trail share the same interpolated pose and blade length.
  const swordLength=36;
  const strokes=[
    [[0,0,0,8,-17,-35],[2,-3,2,6,-28,-106],[4,-5,3,1,-35,-153],
     [5,-2,2,5,-36,-111],[6,3,1,13,-30,-57],[7,7,3,18,-20,0],
     [8,8,4,17,-16,20],[10,7,4,13,-15,21],[13,4,3,11,-16,14],
     [16,1,1,10,-16,-13],[18,0,0,8,-17,-35]],
    [[0,0,0,8,-17,-35],[2,-2,3,4,-15,8],[4,-5,4,-2,-13,17],
     [5,-3,4,3,-13,18],[6,3,3,12,-16,18],[7,6,0,17,-20,-5],
     [8,4,-2,15,-26,-55],[10,0,-2,7,-32,-106],[12,-2,-1,5,-30,-117],
     [15,0,1,8,-21,-68],[18,0,0,8,-17,-35]],
    [[0,0,0,8,-17,-35],[2,-3,2,0,-18,-9],[4,-6,4,-8,-19,0],
     [5,-4,4,-5,-19,0],[6,3,3,7,-20,-2],[7,9,3,19,-21,0],
     [8,10,4,20,-21,0],[10,9,5,19,-20,1],[12,7,4,15,-20,2],
     [15,2,2,8,-17,-9],[18,0,0,8,-17,-35]],
    [[0,0,0,8,-18,-42],[3,-4,-1,2,-33,-145],[5,1,-1,6,-34,-119],
     [6,4,0,12,-29,-64],[7,7,1,18,-18,6],[8,8,1,16,-14,41],
     [10,6,1,12,-12,72],[13,4,0,10,-13,52],[16,2,0,9,-17,0],[18,0,0,8,-17,-32]]
  ];
  function keyAt(cut,f,clearance){
    const keys=strokes[cut];
    let j=1;while(j<keys.length-1&&keys[j][0]<f)j++;
    const a=keys[j-1],b=keys[j],span=b[0]-a[0],u=clamp((f-a[0])/span,0,1);
    // Monotone cubic interpolation rounds the arc at reversals without
    // overshooting the wrist or the point during the contact frame.
    function slope(j,i){
      const a=keys[j-1],b=keys[j],c=keys[j+1];
      if(!a||!c)return 0;
      const l=(b[i]-a[i])/(b[0]-a[0]),r=(c[i]-b[i])/(c[0]-b[0]);
      return l*r>0?2*l*r/(l+r):0
    }
    const mix=i=>a[i]+(b[i]-a[i])*u*u*(3-2*u)+span*u*(1-u)*((1-u)*slope(j-1,i)-u*slope(j,i));
    const x=mix(3),y=mix(4),angle=mix(5)*PI/180;
    const maxAngle=Math.asin(clamp((clearance-y-1.6)/swordLength,0,1));
    const safe=min(angle,maxAngle);
    return {x,y,dx:cos(safe),dy:sin(safe),length:swordLength,lean:round(mix(1)),drop:round(mix(2))}
  }
  function thrust(f){
    const l=clamp((f-4)/3,0,1),v=clamp((14-f)/5,0,1),x=28+l*28,y=-21;
    q.save();q.globalAlpha*=v;
    if(f<7){
      const size=round(4+(f-3)*2);
      glow(x,y,28,'#fd1927',.56);star(x,y,'#ffb070',size);
      line(x-2,y-2,x+3,y+3,rim)
    }
    if(f>=5){
      const a=round(7*l);
      for(const dir of [-1,1]){
        polygon([[-21,y+dir*6],[x-11,y+dir*a],[x+5,y],[2,y+dir]],'#991138a9');
        polygon([[-5,y+dir*3],[x-10,y+dir*(a-1)],[x+6,y],[0,y]],'#ff334599');
        line(-14,y+dir*4,x-2,y+dir*2,'#ff9b61');
        line(x-13,y+dir*3,x+7,y,'#ffd392');
        // A narrow ellipse shed from the point, breaking into sparks.
        for(let i=0;i<27;i++){
          const u=i*.12,b=(i%9);
          const height=7+(f-5)*2.5;
          if(f>8&&b<f-8)continue;
          rect(x-12-(f-6)*4+cos(u)*height*.32,y+dir*sin(u)*height,1,2,i%5?'#ff3e42':'#ffb45c')
        }
        for(let j=0;j<4;j++){
          const offset=(j*31+f*10)%59;
          const h=dir*(j*4+7);
          rect(offset-23,y+h,6+j*3,1,j===0?rim:'#f53749')
        }
      }
      glow(x,y,28,'#ff6037',.74);star(x,y,'#fff6bb',5)
    }
    q.restore()
  }
  function impact(x,y,dir,cut,u){
    const strong=cut===2,side=cut===1?-1:1;
    q.save();q.translate(round(x),round(y));q.scale(dir,1);
    // Only a connecting edge creates a burst. No full-screen white frames.
    if(still){if(u<.4)star(0,0,rim,4);q.restore();return}
    q.globalAlpha=clamp(1.35-u*1.35,0,1);
    if(u<.44){
      const v=1-u/.44,l=strong?31:21;
      glow(0,0,strong?40:26,'#ff6528',.87*v);
      for(let j=0;j<6;j++){
        const a=j*PI/3+side*.27,b=l*v*(j%3===0?1:.64);
        const dx=cos(a),dy=sin(a);
        polygon([[-dy*3,dx*3],[dx*b,dy*b],[dy*3,-dx*3]],'#ffb342');
        line(0,0,dx*b*.86,dy*b*.86,'#fffbd8')
      }
      disk(0,0,round(v*5)+1,'#fffce1')
    }
    const r=(1-(1-u)**2);
    for(let i=0;i<(strong?23:14);i++){
      const alpha=i*2.39+cut*.4,length=(strong?35:18)+i*13%21;
      const dx=cos(alpha)*length+11,dy=sin(alpha)*length*.77-10;
      const n=max(0,r-(1-u)*.19);
      const color=i%4===0?'#ff4239':i%3===0?'#fff3b1':'#ff9c49';
      line(dx*n,dy*n+18*u*u,dx*r,dy*r+19*u*u,color);
      if(i%3===1&&u<.53)rect(dx*r,dy*r+19*u*u,2,1,'#fff6ca')
    }
    q.restore()
  }
  function edgeTrail(cut,f,clearance){
    if(f<4||f>15||still)return;
    if(cut===2){thrust(f);return}
    const rise=cut===1;
    const end=min(f,cut===3?10:9),start=max(rise?4.65:3.74,f-5.7);
    if(start>=end)return;
    const opacity=clamp((end-start)/2,0,1)*clamp((15-f)/5,0,1);
    const n=max(3,round((end-start)*16)),path=[];
    for(let i=0;i<=n;i++)path.push(keyAt(cut,start+(end-start)*i/n,clearance));
    q.save();q.globalAlpha*=opacity;
    const hot='#ff3248';
    const point=(k,d)=>[k.x+(k.length+d)*k.dx,k.y+(k.length+d)*k.dy];
    function ribbon(outer,inner,color,from=0,to=n){
      const shape=[];
      for(let i=from;i<=to;i++)shape.push(point(path[i],outer(i/n)));
      for(let i=to;i>=from;i--)shape.push(point(path[i],inner(i/n)));
      polygon(shape,color)
    }
    const thick=rise?10:13;
    ribbon(u=>1+3*u,u=>-26*u,'#7c062560');
    ribbon(u=>.8,u=>-thick*u,'#a20d33bd');
    ribbon(u=>.1,u=>-(thick-4)*u,hot);
    ribbon(u=>.4,u=>-4.8*u,'#ff9992');
    ribbon(u=>.8,u=>.4-2.9*u,'#fff5cf',floor(n*.21));
    ribbon(u=>-thick*u-4,u=>-thick*u-4-1.6*u,'#f03843c4',floor(n*.38));
    // Separated glints and cinders on the outside of the swept tip.
    for(let i=1;i<n;i+=3){
      const k=path[i],a=point(k,3+((i*3)%7)),b=point(path[i+1],3+((i*3)%7));
      line(...a,...b,i%2?hot:'#ffc176')
    }
    if(f>5&&f<10)glow(...point(path[n],-9),21,'#ff382d',.5);
    q.restore()
  }
  function sword(x,y,dx,dy,length,frame,heavy){
    const pt=(a,b)=>[x+dx*a-dy*b,y+dy*a+dx*b];
    const seg=(a,b,d,e,color)=>line(...pt(a,b),...pt(d,e),color);
    const shape=(v,col)=>polygon(v.map(([a,b])=>pt(a,b)),col);
    const live=frame>=5&&frame<=10,tip=length;
    const ruby=live?'#ffd294':'#ff3841',edge=live?'#fffbd9':'#ffe6c0';
    // Dark fuller, broken gold inlay, white cutting edge, pierced wing guard.
    if(!still)glow(...pt(tip*.69,0),live?19:13,'#ff203c',live?.46:.23);
    shape([[-7,-1],[5,-2],[9,-4],[tip-6,-3],[tip+1,0],[tip-6,4],[9,4],[5,2],[-7,2]],ink);
    shape([[4,-1],[9,-3],[tip-5,-2],[tip,0],[tip-6,3],[8,3],[5,1]],live?'#ff9452':'#9b2539');
    shape([[6,0],[10,-2],[tip-3,0],[10,2]],live?'#ff3040':'#501932');
    seg(8,-2,tip-6,-2,'#b2b6ca');seg(tip-6,-2,tip,0,edge);
    seg(7,2,tip-6,2,edge);seg(tip-6,2,tip,0,'#fff4d8');
    seg(7,1,tip-4,1,ruby);seg(11,-1,tip-5,-1,'#ed384b');
    for(let a=11;a<tip-5;a+=6)seg(a,-1,a+2,1,live?'#fffada':'#ffc470');
    for(const dir of [-1,1]){
      shape([[3,0],[2,dir*5],[9,dir*8],[6,dir*4],[8,0]],ink);
      seg(4,0,4,dir*5,'#ce7637');seg(4,dir*5,8,dir*7,'#ffd582');
      seg(5,dir,6,dir*4,'#ffe9a8');
      if(heavy&&live)seg(6,dir*3,11,dir*7,'#fff5b9')
    }
    seg(-6,-1,2,-1,'#a96a4a');seg(-5,-2,-5,2,'#ffd687');
    const [u,v]=pt(5,0);
    disk(u,v,3,'#56202a');disk(u,v,2,'#ff3048');rect(u,v-1,1,2,'#ffefbd');
    if((frame===4||frame===7)&&!still)star(...pt(tip-1,0),edge,frame===4?2:3);
    if(frame<0&&!still){
      const u=(t*12)%50;
      if(u>9&&u<tip-4)star(...pt(u,1),'#ffe9ad',u%4<1?2:1)
    }
  }

  function actor(s,a,player,fall=0){
    const h=s.hero,k=player?s.k:a.k,boss=k===4;
    const elite=!player&&a.headsman;
    const c=elite?executioner:uniforms[k],face=a.dir,x=round(a.x-x0),y=Y+round(a.y);
    if(x<-76||x>V+76)return;
    const run=player?h.stand>=0&&abs(h.vx)>12:a.walk,air=player&&h.stand<0;
    const progress=player?h.step:a.stride,wind=!player&&a.wind>0;
    const strike=player?h.attack>0:!!a.swipe;
    const tick=player?Crossing.attackFrame(h):-1;
    const clearance=air&&s.map?s.map.all.reduce((v,p)=>h.x>p.x-3&&h.x<p.x+p.w+3&&p.y>=h.y?
      min(v,p.y-h.y):v,46):0;
    const motion=player&&strike?keyAt(h.cut,tick,clearance):null;
    const u=strike&&!player?1-a.swipe/.24:0;
    const forward=player&&h.dash>0,flinch=a.hit>0;
    const phase=floor(progress*12/46)%12;
    // Keep an existing running contact foot. A planted slash extends the
    // leading foot, bends both knees, then brings the weight over the hips.
    const feet=forward?[11,0,-12,-2,5]:air?h.vy<0?[6,-8,-6,-2,-1]:[8,-3,-6,-6,0]:
      motion&&!run?[tick<5?6:tick<14?(h.cut===2?14:11):8,0,-7,0,0]:
      wind||(!player&&strike)?[8,0,-7,0,wind?3:2]:run?strides[phase]:[5,0,-5,0,round(sin(t*3+(player?0:a.i))*.66)];
    const [fx,fy,bx,by,bob]=feet;
    const hitProgress=flinch?clamp(1-a.hit/(player?.21:.23),0,1):1;
    const spring=sin(PI*Math.sqrt(hitProgress))*(1-hitProgress);
    const stagger=round((a.stagger||4)*spring*1.65*(a.hurtDir||1)*face);
    const slump=fall?Math.min(1,fall*2.15):0;
    const tilt=fall?round(-7*sin(slump*PI)+6*slump*slump):
      (motion?motion.lean:wind?-3:forward?6:strike?round(sin(u*PI)*4):run?3:0)+stagger;
    const weight=motion&&!air&&!run?round(tilt*.35):0;
    const pelvis=-14+(fall?round(slump*7):motion?motion.drop:bob+(player&&h.land>0?round(3*h.land/.108):0));
    const chest=pelvis-10+(fall?round(slump*slump*4):0);
    q.save();
    if(fall)q.globalAlpha=clamp((1-fall)*1.8,0,1);
    const scale=boss?1.54:elite?1.21:1;
    q.translate(x,y);q.scale(face*scale,scale);q.translate(weight,0);
    if(!air)disk(0,-1,13,'#060414ac',2);
    if(motion){
      edgeTrail(h.cut,tick,clearance);
      if(!still&&tick>=5&&tick<=11){
        glow(7,-17,38,'#fc1a37',.27);
        if(!air){q.save();q.scale(1,.17);glow(18,-2,39,'#ff2541',.55);q.restore()}
      }
    }
    if(!still&&player&&h.shield&&floor(s.clock*13)%2===0)q.globalAlpha=.7;
    const limb=(x,y,d,e,color,w)=>{
      line(x-1,y-1,d-1,e-1,ink,w+2);line(x,y,d,e,color,w);
      line(x,y,d,e,c[2])
    };
    function leg(x,y,far){
      x-=weight;
      const knee=round(x*.51+3+(motion?tilt*.46:0)+slump*3),d=far?c[1]:c[2];
      limb(-2,pelvis-1,knee-2,pelvis+3,d,4);
      limb(knee-1,pelvis+4,x-2,y-3,far?c[0]:c[1],3);
      rect(x-2,y-3,7,3,ink);rect(x-1,y-3,4,2,d);rect(x+3,y-2,2,1,c[2]);
      if(!far){rect(knee-2,pelvis+4,4,1,c[3]);rect(x-2,y-5,4,1,c[6])}
    }
    const scarf=player?'#ff3e43':c[4],shade=player?'#941c36':c[5];
    if(!player&&k===3)glow(0,chest,29,'#c38fff',.47);
    if(boss||player||elite){
      // A torn, double-lined cloak follows the acceleration of the body.
      const cloth=boss?'#610e29':'#291529',fold=boss?'#ae2134':'#542033';
      const trail=(player?round(h.flow*6)+2:run?7:2)+(motion?round(4*sin(tick*PI/18)):0);
      const left=-14-trail-round(2*sin(t*4.3)),bottom=player?round(-3-h.flow*5+min(2,h.cloth*.37)):run?-7:-3;
      polygon([[tilt-5,chest-3],[left+5,chest+6],[left-4,bottom-4],[left+3,bottom-6],
        [left,bottom],[left+9,bottom-3],[-7,bottom+1],[-3,pelvis],[0,chest]],ink);
      polygon([[tilt-5,chest-1],[left+6,chest+7],[left-1,bottom-5],[left+6,bottom-7],
        [left+2,bottom-1],[-10,bottom-4],[0,chest+1]],cloth);
      line(tilt-6,chest,left+5,bottom-10,fold);line(left+5,bottom-10,left-1,bottom-5,fold);
      if(boss){
        for(let i=0;i<6;i++)line(-8+i,chest+5,left+4+i,bottom-6+i%3*2,i%3?cloth:fold);
        glow(0,-29,33,'#f91c23',.33)
      }
    }
    if(player)glow(-2,chest,30,'#ffae46',.21);
    // Two tails lag the neck independently during take-off and braking.
    for(let j=0;j<2;j++){
      const len=(player?23+round(h.flow*7):run?21:14)-j*6+(motion?round(7*sin(tick*PI/18)):0);
      for(let i=len;i>=0;i--){
        const v=i/len,bend=sin(t*6-i*.22+j)*3.2;
        const whip=motion?sin((tick-5-v*3)*.37)*8:0;
        const lag=player?7-h.flow*5+v*h.cloth:run?1:7;
        const yy=chest-2+v*(lag+bend+4*j-whip*.74);
        rect(tilt-4-i,yy-1,2,j?4:5,ink);rect(tilt-4-i,yy,2,j?2:3,shade);
        if(!j)rect(tilt-4-i,yy,2,1,sin(i*.23+t)>.21?'#cf5947':scarf)
      }
    }
    leg(bx,by,true);
    polygon([[-5+tilt,chest-3],[-13,pelvis+4],[-14,pelvis+7],[-7,pelvis+5],[-3,pelvis+7],[1,pelvis],[-1,chest-4]],c[0]);
    line(-5+tilt,chest,-11,pelvis+4,c[2]);
    leg(fx,fy,false);
    const elbow=motion?3+round(tilt*.9):run?round(4*sin(phase*.5236)):2;
    limb(tilt-6,chest+1,-9+tilt-elbow,chest+6,c[1],4);
    limb(-9+tilt-elbow,chest+6,-7-elbow,chest+8,c[2],3);
    polygon([[tilt-7,chest-2],[tilt+5,chest-3],[6,pelvis+3],[-6,pelvis+3]],ink);
    for(let i=0;i<13;i++){
      const shift=round((1-i/12)*tilt);
      rect(shift-5,chest-1+i,10,1,i%4===1?c[1]:c[2]);
      rect(shift-5,chest-1+i,4,1,c[1]);
      if(i<7)rect(shift+3,chest-1+i,2,1,c[3])
    }
    line(-4+tilt,chest-1,3,pelvis,'#613134',2);line(-3+tilt,chest-1,4,pelvis,c[6]);
    rect(-6,pelvis-3,13,3,ink);rect(-5,pelvis-3,11,1,'#915039');rect(1,pelvis-3,3,3,c[6]);rect(2,pelvis-2,1,1,ink);
    const hx=tilt+(run?2:1),hy=chest-8+round(slump*3);
    const mask=k===0||k===2||k===3;
    disk(hx-1,hy,8,ink,8);disk(hx-1,hy,7,c[1],7);
    if(mask){
      polygon([[hx-9,hy+2],[hx-6,hy-8],[hx-2,hy-9],[hx+3,hy-7],[hx+8,hy-1],[hx+2,hy+3]],c[2]);
      line(hx-7,hy-5,hx-3,hy-9,c[3]);line(hx-3,hy-9,hx+3,hy-7,c[3]);
      line(hx+3,hy-7,hx+7,hy-2,c[3]);
      line(hx-5,hy-5,hx+2,hy-4,c[1],2);
      polygon([[hx-3,hy+3],[hx,hy-2],[hx+7,hy-2],[hx+6,hy+4],[hx,hy+7]],ink)
    }else{
      rect(hx-6,hy-3,14,9,c[2]);rect(hx+1,hy-6,3,11,c[3]);
      rect(hx-3,hy-1,11,3,ink);rect(hx-6,hy-3,14,1,c[6]);
      for(let i=0;i<3;i++)rect(hx+2+i*2,hy+3,1,3,c[0]);
      polygon([[hx-4,hy-6],[hx-8,hy-12],[hx-12,hy-11],[hx-14,hy-6],[hx-10,hy-9],[hx,hy-7]],c[4])
    }
    if(elite){
      // A brass death mask under the hood of the crown's jailer.
      polygon([[hx-13,hy+3],[hx-9,hy-8],[hx-3,hy-12],[hx+8,hy-6],[hx+10,hy+2],[hx+3,hy-2],[hx-5,hy+2],[hx-10,hy+10]],ink);
      polygon([[hx-12,hy+3],[hx-6,hy-9],[hx-3,hy-10],[hx+7,hy-5],[hx-4,hy-3],[hx-8,hy+1]],'#842038');
      line(hx-11,hy,hx-5,hy-9,'#be3c40');line(hx-4,hy-10,hx+7,hy-5,c[3]);
      line(hx-6,hy-6,hx+3,hy-4,'#4e132a',2);
      polygon([[hx-3,hy-3],[hx+7,hy-3],[hx+8,hy+3],[hx+4,hy+8],[hx,hy+3]],'#98705b')
    }
    if(boss){
      for(let j=-1;j<2;j++){const v=hx+j*6;line(v,hy-6,v+j,hy-13+abs(j)*3,c[6],2)}
      rect(hx-6,hy-8,14,3,c[6]);rect(hx,hy-8,3,3,c[4])
    }
    if(mask){
      // Embroidered hood and a sliver of reflected light on the mask.
      line(hx-8,hy-3,hx-6,hy+3,c[1],2);
      line(hx-6,hy+4,hx-2,hy-3,c[0]);
      line(hx-2,hy-3,hx+6,hy-2,c[6]);line(hx,hy+5,hx+5,hy+3,c[1]);
      rect(hx-2,hy,1,3,c[2])
    }else{
      rect(hx-3,hy-1,11,3,ink);
      rect(hx-6,hy+1,3,5,c[1]);rect(hx-5,hy+1,1,4,c[6]);
      line(hx,hy+2,hx+1,hy+6,c[1]);
      if(boss){
        polygon([[hx-9,hy-4],[hx-12,hy-15],[hx-6,hy-10],[hx-4,hy-16],[hx,hy-9],
          [hx+4,hy-18],[hx+6,hy-9],[hx+10,hy-13],[hx+7,hy-3]],ink);
        for(let j=0;j<4;j++){
          const a=hx-7+4*j,d=hy-[13,15,16,12][j],b=a+[-4,-2,2,4][j];
          polygon([[a-2,hy-5],[b,d],[a+3,hy-4]],c[2]);
          line(a,hy-6,b,d,c[6]);rect(b,d,1,2,'#fff8c6')
        }
        rect(hx-8,hy-6,16,2,c[3]);rect(hx-7,hy-5,15,1,c[6]);
        disk(hx+2,hy-6,2,'#611024');rect(hx+2,hy-7,1,3,'#ff3344');
        rect(hx,hy+2,8,4,c[0]);line(hx-2,hy+3,hx+4,hy+6,c[3]);
        for(let i=0;i<3;i++)rect(hx+2+i*2,hy+2,1,2+i%2,c[2]);
        glow(hx+5,hy,10,'#fb2917',.56)
      }
    }
    if(elite){
      line(hx,hy-1,hx+7,hy-2,ink,2);
      for(let j=0;j<3;j++)rect(hx+1+j*2,hy+2,1,j===1?4:3,ink);
      rect(hx-2,hy-4,8,1,c[6]);line(hx,hy+2,hx+4,hy+6,c[6]);
      glow(hx+4,hy,7,'#ff1b16',.65)
    }
    if(boss&&a.life<=4){
      for(let j=0;j<4;j++)for(let n=0;n<8;n++){
        const d=9-j*5,v=sin(t*8-.36*n+j)*2;
        rect(hx+d+v,hy-8-n*2,2,2,n>4?'#eb223e94':'#ff4120df')
      }
      glow(hx,hy-7,35,'#f91c23',.46)
    }
    rect(hx+2,hy,4,1,player?'#fff4bf':'#ff493d');rect(hx+4,hy-1,2,1,rim);
    rect(tilt-6,chest-3,13,4,shade);rect(tilt-5,chest-3,11,2,scarf);
    rect(tilt+4,chest-2,2,2,rim);
    let angle=run?(player?.24:.54):-.61;
    if(air)angle=h.vy<0?-.92:.52;
    if(forward)angle=h.riposte?-.24:.06;
    if(wind)angle=-2.21+2.12*clamp(1-a.wind/.105,0,1)**2;
    if(strike&&!player)angle=-.09+.64*sin(min(1,u*.97)*PI)-.45*u;
    if(elite&&!run&&!wind&&!strike)angle=-1.24;
    if(fall)angle=elite?-.12:.12;
    if(player&&!motion)angle=min(angle,Math.asin(clamp((clearance-chest-7.5)/swordLength,0,1)));
    const work=player&&!motion&&!forward&&!flinch&&s.pick;
    const swing=work?clamp(1-work.t/.22,0,1):0;
    const lift=sin(PI*swing);
    const handX=work?round(tilt+10-lift*5):motion?round(motion.x):round(tilt+(wind?1:forward?15:strike?10:run?8-elbow:8));
    const handY=work?round(chest+4-lift*9):motion?round(motion.y):round(chest+(wind?-6:strike?-1+4*sin(u*PI):6));
    // Solve the sword arm in local space from shoulder to wrist. A bent
    // elbow leads the recovery. The arm is near extension on impact.
    const ax=tilt-2,ay=chest+1,dx=handX-ax,dy=handY-ay;
    const lengthXY=Math.max(.01,Math.hypot(dx,dy));
    const bend=Math.sqrt(Math.max(0,7.7**2-lengthXY**2*.25));
    const ex=round((ax+handX)*.5-dy*bend/lengthXY)-1;
    const ey=round((ay+handY)*.5+Math.abs(dx)*bend/lengthXY)-1;
    limb(tilt-4,chest,ex,ey,c[2],4);
    limb(ex,ey,handX-1,handY-1,c[1],4);
    const shoulder=tilt-4;
    polygon([[shoulder-4,chest+5],[shoulder-2,chest-1],[shoulder+3,chest-1],[shoulder+6,chest+4],[shoulder+1,chest+6]],c[0]);
    rect(shoulder-2,chest,6,4,c[2]);rect(shoulder-2,chest,5,1,c[3]);
    rect(shoulder-3,chest+3,7,1,c[6]);rect(shoulder+1,chest+1,2,1,c[1]);
    if(boss){
      polygon([[shoulder+4,chest+3],[shoulder-8,chest+4],[shoulder-12,chest-6],[shoulder-5,chest-3],[shoulder-3,chest-6]],c[0]);
      line(shoulder-11,chest-5,shoulder-4,chest-2,c[3]);line(shoulder-8,chest+3,shoulder+4,chest+3,c[6]);
      line(shoulder-6,chest,shoulder+1,chest+1,c[2],2)
    }
    if(player){
      const dx=motion?motion.dx:cos(angle),dy=motion?motion.dy:sin(angle);
      if(work){
        const rad=Math.atan2(work.y-h.y+18,Math.max(3,abs(work.x-h.x)))+.4-1.95*lift;
        const v=cos(rad),u=sin(rad);
        const pt=(i,j)=>[handX+i*v-j*u,handY+i*u+j*v];
        const seg=(i,j,k,l,c,w)=>line(...pt(i,j),...pt(k,l),c,w);
        seg(-6,-1,18,-1,ink,4);seg(-6,0,18,0,'#aa6641',2);seg(-3,0,17,0,'#e1a361',1);
        if(!work.tool){
          for(let j=-10;j<=10;j++){
            const i=18-round(.05*j*j);
            seg(i-3,j,i,j,ink,3);seg(i-2,j,i,j,'#647892',2);seg(i,j,i+1,j,j<1?rim:'#a4c2c7',1)
          }
        }else{
          polygon([pt(13,-6),pt(19,-6),pt(19,7),pt(13,7)],'#5d637a');
          seg(19,-5,19,6,'#b3c2c6',2);seg(13,-6,19,-6,rim,1)
        }
      }else sword(handX,handY,dx,dy,swordLength,tick,h.cut===2)
    }else{
      const ux=cos(angle),uy=sin(angle);
      const blade=(dx,dy)=>[handX+ux*dx-uy*dy,handY+uy*dx+ux*dy];
      const seg=(from,to,c,w)=>line(...blade(...from),...blade(...to),c,w);
      if(elite){
        seg([-11,-1],[29,-1],ink,4);seg([-10,0],[28,0],'#753829',2);
        seg([-8,-1],[29,-1],c[3],1);
        for(let j=0;j<3;j++)seg([15+j*3,-1],[15+j*3,2],c[6],1);
        polygon([[17,-11],[23,-7],[30,-10],[34,-3],[31,8],[21,11],[24,4],[22,-3]].map(v=>blade(...v)),ink);
        polygon([[20,-9],[24,-5],[29,-8],[32,-3],[30,7],[24,9],[26,3],[24,-2]].map(v=>blade(...v)),'#686073');
        seg([29,-8],[32,-3],rim,1);seg([32,-3],[30,7],'#ffeace',1);
        seg([30,7],[23,9],c[3],1);seg([25,-3],[28,3],c[6],1);
        if(bloody){seg([30,0],[29,5],'#aa1132',1);seg([28,5],[26,7],'#c90a20',2)}
      }else{
      seg([-5,0],[26,0],ink,3);seg([5,-1],[24,-1],ink,3);
      seg([5,0],[25,0],c[4],2);seg([5,-1],[24,-1],c[3],1);
      seg([5,2],[21,2],c[2],1);seg([22,1],[27,0],'#fff4df',1);
      seg([4,-4],[4,5],ink,2);seg([4,-4],[4,4],'#ffcd79',1);seg([4,-4],[2,-5],copper,1);
      }
      if(strike&&u<.65){
        for(let j=0;j<21;j++){
          const a=angle-j*.086;
          rect(handX+26*cos(a),handY+26*sin(a),2,3,j<8?rim:'#fc674aaa')
        }
      }
    }
    rect(handX-2,handY-2,5,5,c[0]);rect(handX-1,handY-1,3,2,c[3]);
    if(flinch&&!still)glow(2,-22,23,'#ffb478',.48);
    q.restore();
    if(!player&&!fall){
      if(wind){
        const k=1-a.wind/a.delay;
        const cue=Crossing.exposed(s,a),cy=y-(boss?103:elite?70:60);
        if(cue){
          const u=x+face*(boss?18:13),v=y-(boss?52:elite?39:32);
          glow(u,v,24,'#ffb724',.76);star(u,v,'#fff493',5);line(u-12,v,u+12,v,rim);
          star(x,cy,'#ffe17b',4)
        }else{rect(x-1,cy-5,3,6,'#ff6847');rect(x-1,cy+3,3,2,'#ff6847')}
        const w=Crossing.reach(a)+6;rect(x-(face<0?w:0),y-3,w,2,'#e1424c86');rect(x-(face<0?w*k:0),y-3,w*k,2,'#ffca88')
      }
      if(boss||elite||a.life<a.max){const w=boss?55:elite?33:22,yy=y-(boss?88:elite?57:47);
        rect(x-w/2-1,yy-1,w+2,5,ink);rect(x-w/2,yy,w*a.life/a.max,2,boss?'#ffd477':'#ff6656');
        if(elite)for(let j=1;j<=2;j++)rect(x-w/2+w*j/3,yy,1,2,ink)
      }
    }
  }
  function fallen(s){
    // Buckling knees, shoulder recoil and drifting ash. The silhouette stays
    // out of the hit list from the instant enemy life reaches zero.
    for(const a of s.fx){
      if(a.id!=='depart')continue;
      const u=a.age/a.life,d=a.dir;
      const m=a.body,boss=m.k===4;
      m.x=clamp(a.x+d*(1-(1-u)**5)*(boss?5:11),m.left-12,m.right+12);
      if(!still&&u<.95)actor(s,m,false,u);
      if(still)continue;
      const x=m.x-x0,y=Y+a.y;
      q.save();q.globalAlpha=clamp(2-u*2,0,1);
      for(let j=0;j<(boss?29:19);j++){
        const f=clamp(u*1.35-j%5*.1,0,1);
        const b=x+(j%8-4)*2+f*d*(11+j%13)+5*sin(j+f*7);
        const v=y-4-j%12*(boss?3:2)-f*(15+j%9*3);
        rect(b,v,j%3===0?2:1,2,j%4?ink:boss?'#ff8b38':'#c99984')
      }
      q.restore()
    }
  }
  function haze(){
    // Mist in the wells under the bridges. It stays below the playable lip.
    for(let j=0;j<7;j++){
      const x=round((j*155+t*(4+2*(j%3))+1350-x0*.92)%(V+229))-100;
      const y=Y+28+j%3*13+round(4*sin(t*.71+j));
      q.save();q.translate(x,y);q.scale(1,.17);
      glow(0,0,121,z===3?'#da3753':z===1?'#61cec4':'#8291c2',.22);q.restore()
    }
  }
  function stalker(s){
    const a=s.shade;if(!a)return;
    const f=a.wind?1-a.wind/.47:0,u=round(a.x-x0),v=round(Y+a.y);
    q.save();
    q.globalAlpha=still?1:clamp(a.age*4,.2,1);
    q.translate(u,v);q.scale(a.dir,1);
    glow(-4,0,42,'#9b062f',.61);
    // Split mantle dissolving into black feathers.
    for(let i=0;i<9;i++){
      const n=-10+i*2;
      for(let j=0;j<12;j++){
        const d=round(j*(2.5+.7*sin(i*3.1)));
        const y=n+round(j*j*.076+sin(j*.44-t*7+i*.2)*j*.44);
        rect(-4-d,y,7-j*.42,4,j%3===0&&i%2?'#241123':ink);
        if(i%3===1&&j%2)rect(-6-d,y-1,4,1,'#651130')
      }
    }
    const bob=round(1.7*sin(t*5));
    q.translate(0,bob);
    polygon([[-27,-10],[-8,-18],[-3,-13],[9,-8],[13,7],[1,13],[-12,16]],'#090614');
    polygon([[-22,-9],[-6,-15],[3,-10],[-7,-4]],'#54142b');
    for(let j=0;j<4;j++)line(-11,1+j*3,-1,5+j*3,'#574051');
    // Ivory mask and narrow, open jaws.
    polygon([[-7,-7],[-4,-13],[5,-14],[12,-9],[11,-4],[7,1],[9,9],[3,7],[-3,1]],'#9a736f');
    polygon([[-6,-9],[5,-14],[10,-10],[2,-7]],'#efd2a6');
    line(-5,-9,-11,-19,ink,3);line(-4,-10,-10,-21,'#be9688');
    line(-5,-8,-14,-13,'#c7a67d');
    line(2,-5,9,-7,ink,3);line(7,-2,9,5,ink,3);
    rect(5,-5,4,1,'#ff432c');
    for(let j=0;j<3;j++)rect(6+j*2,-2,1,2+j%2,rim);
    glow(7,-5,9+round(10*f),'#ff1a04',.8);
    line(-4,1,-10,12,ink,4);line(-9,12,9+12*f,9,ink,3);
    line(-8,12,8+12*f,9,'#836367');
    for(let i=0;i<3;i++)line(10+12*f,8+i,16+14*f,3+i*3,'#ccb78e');
    chain(-12,10,14,round(-6-4*sin(5*t)));
    q.restore();
    if(a.wind){
      const x=u+96*a.dir;
      rect(min(x,u),v,97,1,'#ff595294');
      rect(u+(a.dir<0?-96*f:0),v,96*f,2,'#ff6c48');
      star(x,v,rim,2);star(u+5*a.dir,v-6,'#ff8e63',2+round(f*3))
    }
  }
  function shadeFx(a,x,y,u){
    if(a.id==='lash'){
      const d=a.dir,f=still?1:1-u*u;
      for(let i=0;i<17;i++){
        const b=x+(a.x2-a.x)*i*f/16,v=y+round(sin(i*.5)*u*13);
        rect(b-3,v-1,6,3,ink);rect(b-2,v,5,1,i%2?copper:rim);
        if(i===16){line(b,v,b-5*d,v-8,rim,2);line(b,v,b-3*d,v+5,copper,2)}
      }
    }else{
      glow(x,y,34,'#67fbda',.88*(1-u));
      if(!still)for(let i=0;i<32;i++){
        const u1=x+cos(i*7.7)*(u*42),v=y+sin(i*14)*u*36;
        rect(u1,v,6*(1-u),3,i%4?ink:'#a7fff5')
      }
    }
  }
  function stains(s){
    if(!bloody)return;
    for(const a of s.marks){
      const x=a.x-x0,y=Y+a.y,d=a.dir;
      if(x<-90||x>V+90)continue;
      const age=s.clock-a.at,f=still?1:clamp((age-.12)*2,0,1);
      if(f<=0)continue;
      q.save();
      q.beginPath();q.rect(round(a.left-x0),y-4,a.right-a.left,23);q.clip();
      const color=age<6?'#9b0e2b':'#5f1026';
      for(let j=0;j<(a.heavy?18:8);j++){
        const u=x+d*(6+round((j*23%39-9)*f)),v=y+(j%3-1);
        disk(u,v,1+round((j%5)*f),j%2?'#5c001b':color,1);
        if(j%4===0){
          const l=round((j%9+2)*(still?1:clamp((age-.22)*1.1,0,1)));
          rect(u,v,2,l,'#6d0a22');rect(u,v,1,l,color);
          if(l>2)rect(u,v+l-1,2,2,'#ac1830')
        }else if(j%3===0)rect(u,v-1,2,1,'#e84440')
      }
      q.restore()
    }
  }
  function gore(a,x,y,u){
    if(!bloody||still)return;
    const seed=round(a.x*47),f=a.age,dir=a.dir;
    for(let i=0;i<(a.heavy?39:19);i++){
      const vx=dir*((i*61+seed)%143+25)*(i%6===0?-.38:1);
      const vy=(((i+3)*47+seed)%155-127)*(a.heavy?1:.73);
      const v=y+vy*f+307*f*f,b=x+vx*f;
      if(v>Y+a.ground)continue;
      const tail=Math.max(0,f-.016*(i%3+1)*(1-u));
      const bx=x+vx*tail,by=y+vy*tail+307*tail*tail;
      line(bx,by,b,v,i%3?'#87051b':'#c61625',i%4?1:2);
      rect(b,v,i%4?1:2,2,i%5?'#b31528':'#f54c3a')
    }
  }
  function peril(s){
    for(const a of s.map.thorns){
      const x=round(a.x-x0),y=Y+a.y;
      if(x<-34||x>V+34)continue;
      const w=round(19*min(1,a.age/.72));
      rect(x-19,y-2,39,3,'#3b0019');rect(x-w,y-2,2*w+1,2,'#ff3141');
      glow(x,y,30,'#ff0717',.47);
      if(a.age<.72){
        for(let i=0;i<5;i++){
          const v=still?7:2+floor((a.age*32+4*i)%18);
          rect(x-16+i*8,y-v,1,2,'#ffad78')
        }
        if(a.age>.52)rect(x-w,y-3,w*2+1,1,'#ffedd2');
        continue
      }
      const f=clamp(min((a.age-.7)*18,(1.17-a.age)*4.5),0,1);
      for(let j=-1;j<2;j++){
        const u=x+12*j,h=round((43-14*abs(j))*f);
        const point=u+j*5;
        polygon([[u-7,y],[point,y-h],[u+8,y]],'#350b1b');
        polygon([[u-4,y],[point,y-h],[u+3,y]],'#bf1125');
        line(u-4,y,point,y-h,'#ff965b');line(point,y-h,u+5,y-2,'#fb3632');
        line(u-4,y-8,u-10,y-h*.54,'#ae172a',2)
      }
    }
    for(const a of s.map.waves){
      q.save();q.translate(round(a.x-x0),round(Y+a.y));q.scale(a.dir,1);
      glow(0,0,39,'#fc1e27',.62);
      for(let i=-25;i<=25;i++){
        const f=1-(i/25)**2,w=round(19*f);
        rect(w-26-round(9*f),i,round(10*f)+1,1,'#790525');
        rect(w-26,i,round(6*f)+1,1,'#e11830');
        rect(w-26+round(5*f),i,2,1,'#ff926b');
        if(abs(i)<18)rect(w-25+round(5*f),i,1,1,'#fffada');
        if(i%5===0)rect(w-36-round(11*sin(23*t+i)),i,4,1,'#ff5239')
      }
      q.restore()
    }
  }
  function riposte(a,x,y,u){
    if(still)return;
    const d=a.dir,w=abs(a.x2-a.x),f=min(1,u*7);
    q.save();q.globalAlpha=clamp(1.43-u*1.65,0,1);
    q.translate(x,y-20);q.scale(d,1);
    const l=round(w*f);
    glow(l-13,0,54,'#fc3725',.47);
    polygon([[-28,13],[l+23,-8],[l+7,-2],[-8,10]],'#94112a');
    polygon([[-26,8],[l+19,-11],[l+26,-8],[8,6]],'#ff4330');
    line(-19,8,l+31,-10,'#ffa653',2);
    line(-15,8,l+37,-11,'#fff9d5');
    line(-8,4,l+8,-7,'#fffbe8');
    for(let i=1;i<13;i++){
      const b=round(l*(i/13)),v=round((i*37%18-9)*(1+u*3));
      rect(b,v,6,1,i%3?'#df1d24':rim)
    }
    q.restore()
  }
  function ward(s){
    const h=s.hero,x=h.x-x0,y=Y+h.y-20;
    if(s.ward){
      for(let j=0;j<s.ward;j++){
        const u=x-17*h.dir+j*7+round(2*cos(t*2.7+j*3)),v=y-14-j*6+sin(t*3+j)*2;
        glow(u,v,11,'#5bfdda',.49);
        star(u,v,'#a4ffea',2)
      }
    }
    if(!still&&s.hp<=1&&s.mode==='play'){
      const c=.16+.18*Math.pow(.5+.5*cos(t*7.9),4);
      q.save();q.globalAlpha=c;
      vertical(0,H*.68,V,H*.32,'#bc072400','#bc0724');
      vertical(0,0,V,H*.21,'#bc0724','#bc072400');
      q.restore()
    }
  }
  function finishing(s){
    const h=s.hero,mate=!h.swap&&Crossing.target(s);
    if(mate){
      const d=mate.x-h.x;
      for(let j=0;j<12;j++){
        const a=(j/12+t*.9)%1;
        rect(h.x-x0+d*a,Y+h.y-21+(mate.y-h.y)*a-9*sin(a*PI),2,1,'#93ffef')
      }
      star(mate.x-x0,Y+mate.y-60+sin(t*3)*2,'#acfff7',3)
    }
    for(const m of s.map.pulses)for(let i=0;i<4;i++)flame(round(m.x-x0-i*4*m.dir),m.y+Y);
    for(const a of s.fx){
      const u=a.age/a.life,x=a.x-x0,y=Y+a.y;
      if(a.id==='depart'||a.id==='verdict')continue;
      if(a.id==='spray'){gore(a,x,y,u);continue}
      if(a.id==='return'){riposte(a,x,y,u);continue}
      if(a.id==='exile'||a.id==='lash'){shadeFx(a,x,y,u);continue}
      if(a.id==='soul'){
        const b=x+(a.x2-a.x)*u,c=y+(a.y2-a.y)*u-28*sin(u*PI);
        star(b,c,'#8efffd',5);glow(b,c,33,'#58faff',.86);continue
      }
      if(a.id==='clash'){
        impact(x,y,a.dir,a.cut,u);
        continue
      }
      q.save();q.globalAlpha=1-u*u;
      const under=['jump','step','land','dash'].includes(a.id);
      if(under){
        for(let i=0;i<6;i++)rect(x-a.dir*(4+i*4)*u,y-u*(1-u)*((i*5)%9+1)*4-2,i%3+1,2,p[5]+'bb')
      }else{
        const cy=y-(a.id==='treasure'?0:22);
        for(let i=0;i<13;i++){
          const r=u*(9+(7*i)%23);
          rect(x+r*cos(i*9.41+i*.24),cy+r*sin(8.67*i)-u*10,2,2,i%2?rim:a.c)
        }
        glow(x,cy,34,a.c,.56)
      }
      q.restore()
    }
    ward(s);haze();sparkles(s);
    // Near-camera silhouettes live below the collision line. Parallax framing
    // should never be mistaken for a second solid platform.
    vertical(0,Y+21,V,max(1,H-Y-21),'#07081900','#060817f8');
    for(let i=0;i<32;i++){
      const x=round(34+i*175-x0*1.27),y=Y+54+round(9*sin(72*i));
      if(x<-190||x>V+67)continue;
      const c='#070919';
      if(z===1){
        for(let j=0;j<19;j++){
          const u=x+j*8,v=y+round(9*cos(j*6.8+1.6*t));
          line(u,H,u+sin(t+j)*3,v,c,3);disk(u,v,10,c,7)
        }
      }else{
        rect(x-6,y-9,13,H,c);rect(x-9,y-7,18,4,c);rect(x-7,y+6,15,2,p[1]);
        disk(x,y-11,4,c);rect(x-2,y-14,4,1,p[2]);
        for(let j=0;j<175;j+=5){
          const a=y+round(27*sin(j*PI/175)+j/175*9*(sin(72*(i+1))-sin(72*i)));
          rect(x+j,a,6,3,c);rect(x+j+1,a-1,4,1,p[1])
        }
      }
    }
    const rimWidth=round(V*.18);
    if(!world.border||world.border.width!==rimWidth){
      const old=q,b=world.border=surface(rimWidth,1);
      q=b.getContext('2d');const fade=q.createLinearGradient(0,0,rimWidth,0);
      fade.addColorStop(0,'#03040e85');fade.addColorStop(.38,'#03040e3a');fade.addColorStop(1,'#03040e00');
      rect(0,0,rimWidth,1,fade);q=old
    }
    q.drawImage(world.border,0,0,rimWidth,H);
    q.save();q.translate(V,0);q.scale(-1,1);q.drawImage(world.border,0,0,rimWidth,H);q.restore();
    if(s.mode==='fall')rect(0,0,V,H,'rgba(9,6,19,'+(.78*(1-s.wait/.54))+')')
  }
  function paint(s,width,height,elapsed,reduced=false,exact=false,touch=false,blood=true){
    bloody=blood;
    z=s.level;p=palettes[z];V=width;H=height;
    if(!stage)stage=surface(V,H);
    if(stage.width!==V||stage.height!==H){stage.width=V;stage.height=H}
    q=stage.getContext('2d');q.imageSmoothingEnabled=false;
    if(heldScene!==s.map)cache(s);
    const h=s.hero;
    Y=round(H*(H>V*1.35?.64:H>V?.69:touch?.668:.76));
    t=reduced?0:elapsed;still=reduced;
    const goal=clamp(h.x-V*(h.dir<0?.57:.345),0,s.map.width-V);
    if(!Number.isFinite(s.cam)||exact||abs(s.cam-goal)>V*.72)s.cam=goal;
    else if(s.camTick!==s.clock||s.lastWidth!==V){
      s.cam+=(goal-s.cam)*(1-Math.exp(-max(0,s.clock-(s.camTick||0))*9.8));
      s.cam=clamp(s.cam,0,s.map.width-V)
    }
    s.lastWidth=V;s.camTick=s.clock;
    const jolt=!still&&s.fx.find(e=>e.id==='clash'&&e.age<.11);
    const recoil=jolt?jolt.dir*(jolt.cut===2?3:1.6)*(1-jolt.age/.11)*cos(jolt.age*66):0;
    x0=round(clamp(s.cam+recoil,0,s.map.width-V));
    skies(s);
    // Let the camera follow tall optional jumps independently of the skyline.
    const extra=max(0,round(56-Y-h.y));
    Y+=extra;
    environment(s);
    lightGround(s);stains(s);peril(s);fallen(s);
    for(const m of s.map.foes)if(m.life)actor(s,m,false);
    if(h.dash>0&&!still){
      for(const i of [3,2,1]){
        q.save();q.globalAlpha=.28/i;q.translate(-i*h.dir*12,0);actor(s,h,true);q.restore()
      }
    }
    stalker(s);actor(s,h,true);finishing(s);
    return stage
  }
  // Sandbox coordinates use the same native pixels and flipbook poses.
  function expedition(s,width,height,cam,reduced,blood,draw){
    bloody=blood;z=Hollows.skyType(s.lastArea);p=palettes[z];V=width;H=height;
    if(!stage)stage=surface(V,H);
    if(stage.width!==V||stage.height!==H){stage.width=V;stage.height=H}
    q=stage.getContext('2d');q.imageSmoothingEnabled=false;
    t=reduced?0:s.clock;still=reduced;x0=round(cam.x);Y=-round(cam.y);
    draw({q,p,V,H,t,x0,y0:-Y,rect,line,disk,polygon,glow,star,vertical,arch,chain,flame,lamp,
      flag,flight,grave,hero:()=>actor(s,s.hero,true)});
    return stage
  }
  return {paint,expedition,place:(x,y)=>[(x-x0)/V,(Y+y)/H]}
})();
