/* Pixel stage. The skyline, architecture, playable surfaces and near silhouettes
   each have their own scroll rate. All positions share one integral pixel grid. */
const Panorama=(()=>{
  'use strict';
  const {min,max,round,floor,abs,cos,sin,PI}=Math,clamp=Crossing.clamp;
  const palettes=[
    ['#11132c','#252444','#3f426b','#626e94','#9eadd0','#dadbe0','#312748','#83445a','#ee7655','#ffa350'],
    ['#0c1826','#102d37','#1c464a','#397063','#789c6b','#ced486','#233446','#30535d','#8ad3b5','#7beeca'],
    ['#130f29','#292040','#483764','#705484','#9683ad','#cfbadc','#31284e','#67388c','#b691ff','#d698ff'],
    ['#1a1025','#3b1b31','#5c3040','#8c494f','#c87553','#efbf79','#491e34','#882636','#ee5a41','#ff8a2c']
  ];
  const ink='#0b0c1d',rim='#ffe7ac',copper='#c78047';
  let q,p,z,V,H,Y,L,x0,t,stage,heldScene,world,still;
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
        const lit=r()>.46;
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
      const pal=bright?['#1f5353','#377567','#59956d','#a9b969']:['#102333','#204644','#2f6553','#679158'];
      for(let j=0;j<16;j++){
        const u=b+range(r,-14,14),v=e+range(r,-8,8),d=range(r,4,11);
        disk(u,v,d,pal[j%3],range(r,3,7));
        for(let l=0;l<4;l++)rect(u+range(r,-d,d),v-4+range(r,-2,2),range(r,1,4),2,pal[3])
      }
      if(r()>.45){
        const k=range(r,8,35);
        world.moss.push({x:b,y:e,len:k+12});
        for(let j=0;j<k;j++){const u=b+round(1.7*sin(j*.28));rect(u,e+j,1,1,p[2]);if(j%3===0)rect(u-2,e+j,3,2,p[3])}
      }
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
        rect(at,y-1,1,len+3,'#316349');rect(at,y-2,1,2,'#92b65c');
        if(r()>.51)rect(at,y-3,1,1,'#d7d977')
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
    q.save();q.globalAlpha=z>=2?(near?.61:.43):(near?.87:.65);
    q.drawImage(img,-off,y);
    if(near)life(off,y);
    if(y+344<H)rect(0,y+343,V,H,p[0]);
    if(near&&!still)for(const a of world.smoke){
      const x=a.x-off;if(x<-26||x>V+10)continue;
      for(let j=0;j<8;j++){
        const u=(t*.41+j/8+x*.003+20)%1;
        q.globalAlpha=.27*(1-u);
        disk(x+u*24+sin(u*8+t)*4,a.y+y-u*37,round(2+u*6),'#9d94c1',round(2+u*4))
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
        rect(u,y+j,1,1,'#214939');
        if(j%5===1){
          const k=j%2?-1:1;
          rect(u+k,y+j,2,3,'#31624f');rect(u+k,y+j-1,2,1,'#60965b')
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
        const c=z===1?'#96fdb2':z===2?'#eeccff':'#ffb075';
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
    const inset=clamp(w*[.313,.276,.513,.662][z]-V*(z===0&&V>367?.37:.59),0,w-V);
    // Keep landmarks within the panorama without ever mirroring or repeating it.
    const dest=z===3?max(0,inset-V*(top?.21:.56)):min(w-V,inset+max(111,V*.49));
    const offset=round(inset+(dest-inset)*travel);
    q.imageSmoothingEnabled=false;
    rect(0,0,V,H,p[1]);
    const sy=[1,315,628,942][z];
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
      const x=w*(z===0?.313:.665)-offset;
      glow(x,top+h*.234,61,z===0?'#ffe9b8':'#fb623e',.17)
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
      for(let i=0;i<13;i++)rect(x+i*7,y+round(sin(i+j)*3),round(9+15*sin(i*.27)),1+(i%3),'#d0cbf016')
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
      q.save();q.translate(round(u),Y-48-j%3*13);q.scale(1,.21);glow(0,0,130,p[5],.26);q.restore()
    }
    scenery(s,true);
    if(z===2)for(let i=0;i<4;i++)flight((t*42+i*118+600)%(V+100)-30,100+sin(t*3+i)*8+i*12,t+i);
    for(let i=0;i<s.map.ground.length;i++){
      const a=s.map.ground[i],x=a.x+(i?27:128),y=Y+a.y;
      if(x-x0<-200||x-x0>V+245)continue;
      if(z===0&&(i===0||i%3===2)){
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
  function flame(x,y,blue=false){
    const c=blue?'#8f5bff':'#fe6827',h=7+round(2*sin(t*9+x));
    glow(x,y-6,29,c,.7);
    for(let i=0;i<h;i++){
      const a=(h-i)*.37,b=round(sin(t*7+x+i*.33)*i*.32);
      rect(x+b-a,y-i,2*a+1,1,i<3?rim:i<6?(blue?'#eea1ff':'#ffb844'):c)
    }
    rect(x,y-4,2,4,'#ffffcd')
  }
  function lamp(x,y,lit=true,beacon=false){
    const bright=z===2?'#e792ff':z===1?'#a3ffb2':'#ff9743';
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
      for(const u of [x+4,x+w-7]){
        rect(u,y+4,4,48,ink);rect(u+1,y+4,1,48,'#80504a');
        rect(u-1,y+19,6,2,copper)
      }
      for(let i=0;i<w;i++){
        const odd=floor((i+4)/11)%2,a=round(2*sin((i+4)%11*PI/11));
        rect(x+i,y,1,13+a,ink);
        rect(x+i,y+1,1,8,odd?'#913147':'#e99e6e');
        rect(x+i,y+2,1,5,odd?'#d34844':'#f3c58a');
        rect(x+i,y+9,1,3+a,odd?'#701b38':'#a25449')
      }
      rect(x,y-1,w,2,'#fcd59e');
      for(const u of [x,x+w-4]){rect(u,y-5,4,5,copper);rect(u+1,y-6,2,2,rim)}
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
  function environment(s){
    const map=s.map;
    for(const a of map.ground){
      const x=a.x-x0,y=Y+a.y,w=a.w;
      if(x>V+16||x+w<-28)continue;
      if(a.i===0||a.i%4===2){
        if(z===3)flag(x+11,y,'#96243b');
        else post(x+14,y)
      }
      if(z===3&&a.i%2)flag(x+w-16,y,'#94213a',-1);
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
    if(x0+V>map.gate-65)archway(map.gate-x0,Y,Crossing.gatesOpen(s));
    if(Y+127<H)rect(0,Y+126,V,H,'#090b1a');
    q.drawImage(world.blocks,-x0,Y-61);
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
  const uniforms=[
    ['#161527','#33324a','#595b7a','#bab9bf','#ff4249','#922137','#e7bb78'],
    ['#181b35','#2e4371','#6885ab','#c2e0ed','#5292e1','#334760','#f5d686'],
    ['#121e27','#1c4641','#488468','#bde5b2','#8be4c5','#174639','#c7b581'],
    ['#1a1733','#41315e','#85538d','#d5d9ff','#cd6cff','#611e6c','#7af1ff'],
    ['#250f24','#4f1c33','#ad6734','#f8ca77','#ff4348','#8e142d','#fff3ad']
  ];
  function actor(s,a,player){
    const h=s.hero,k=player?s.k:a.k,boss=k===4;
    const c=uniforms[k],face=a.dir,x=round(a.x-x0),y=Y+round(a.y);
    if(x<-76||x>V+76)return;
    const run=player?h.stand>=0&&abs(h.vx)>12:a.walk,air=player&&h.stand<0;
    const progress=player?h.step:a.stride,wind=!player&&a.wind>0;
    const strike=player?h.attack>0:!!a.swipe;
    const u=strike?1-(player?h.attack/.304:a.swipe/.24):0;
    const forward=player&&h.dash>0,flinch=a.hit>0;
    const phase=floor(progress*12/46)%12;
    const [fx,fy,bx,by,bob]=forward?[11,0,-12,-2,5]:air?h.vy<0?[6,-8,-6,-2,-1]:[8,-3,-6,-6,0]:
      strike||wind?[8,0,-7,0,wind?3:2]:run?strides[phase]:[5,0,-5,0,round(sin(t*3+(player?0:a.i))*.66)];
    const tilt=flinch?-3:wind?-3:forward?6:strike?round(sin(u*PI)*4):run?3:0;
    const pelvis=-13+bob+(player&&h.land>0?3:0),chest=pelvis-10;
    q.save();
    q.translate(x,y);q.scale(face*(boss?1.54:1),boss?1.54:1);
    if(!air)disk(0,-1,13,'#060414ac',2);
    if(player&&h.shield&&floor(s.clock*13)%2===0)q.globalAlpha=.7;
    const limb=(x,y,d,e,color,w)=>{
      line(x-1,y-1,d-1,e-1,ink,w+2);line(x,y,d,e,color,w);
      line(x,y,d,e,c[2])
    };
    function leg(x,y,far){
      const knee=round(x*.51+3),d=far?c[1]:c[2];
      limb(-2,pelvis-1,knee-2,pelvis+3,d,4);
      limb(knee-1,pelvis+4,x-2,y-3,far?c[0]:c[1],3);
      rect(x-2,y-3,7,3,ink);rect(x-1,y-3,4,2,d);rect(x+3,y-2,2,1,c[2]);
      if(!far){rect(knee-2,pelvis+4,4,1,c[3]);rect(x-2,y-5,4,1,c[6])}
    }
    const scarf=player?'#ff3e43':c[4],shade=player?'#941c36':c[5];
    if(!player&&k===3)glow(0,chest,29,'#c38fff',.47);
    if(player)glow(-2,chest,30,'#ffae46',.21);
    // Two tails lag the neck independently during take-off and braking.
    for(let j=0;j<2;j++){
      const len=(player?23:14)-j*6+(run||forward?7:0);
      for(let i=len;i>=0;i--){
        const v=i/len,bend=sin(t*6-i*.22+j)*3.2;
        const yy=chest-2+v*((run||forward?1:7)+bend+4*j+(air?clamp(-h.vy*.023,-8,7):0));
        rect(tilt-4-i,yy-1,2,j?4:5,ink);rect(tilt-4-i,yy,2,j?2:3,shade);
        if(!j)rect(tilt-4-i,yy,2,1,sin(i*.23+t)>.21?'#fa7652':scarf)
      }
    }
    leg(bx,by,true);
    polygon([[-5+tilt,chest-3],[-13,pelvis+4],[-14,pelvis+7],[-7,pelvis+5],[-3,pelvis+7],[1,pelvis],[-1,chest-4]],c[0]);
    line(-5+tilt,chest,-11,pelvis+4,c[2]);
    leg(fx,fy,false);
    const elbow=(run?round(4*sin(phase*.5236)):2);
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
    const hx=tilt+(run?2:1),hy=chest-8;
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
    if(boss){
      for(let j=-1;j<2;j++){const v=hx+j*6;line(v,hy-6,v+j,hy-13+abs(j)*3,c[6],2)}
      rect(hx-6,hy-8,14,3,c[6]);rect(hx,hy-8,3,3,c[4])
    }
    rect(hx+2,hy,4,1,player?'#fff4bf':'#ff7161');rect(hx+4,hy-1,2,1,rim);
    rect(tilt-6,chest-3,13,4,shade);rect(tilt-5,chest-3,11,2,scarf);
    rect(tilt+4,chest-2,2,2,rim);
    const swing=player?h.swing:1;
    let angle=run?.54:-.61;
    if(air)angle=h.vy<0?-.92:.67;
    if(forward)angle=.06;
    if(wind)angle=-2.21;
    if(strike)angle=player?(u<.26?-.85-u*4.65:u<.55?-2.06+(u-.26)*10.06:.86-(u-.55)*3.2)*swing:-1.9+min(1,u*2.6)*2.87;
    const handX=round(tilt+(wind?1:forward?15:strike?10:run?8-elbow:8)),handY=round(chest+(wind?-6:strike?-1+4*sin(u*PI):6));
    limb(tilt-4,chest,tilt-1,chest+5,c[2],4);
    limb(tilt-1,chest+5,handX-1,handY,c[1],4);
    rect(tilt-5,chest,6,4,c[2]);rect(tilt-5,chest,5,1,c[3]);
    const ux=cos(angle),uy=sin(angle);
    const blade=(dx,dy)=>[handX+ux*dx-uy*dy,handY+uy*dx+ux*dy];
    const seg=(from,to,c,w)=>line(...blade(...from),...blade(...to),c,w);
    seg([-5,0],[26,0],ink,3);seg([5,-1],[24,-1],ink,3);
    seg([5,0],[25,0],player?'#ff3748':c[4],2);
    seg([5,-1],[24,-1],player?'#ffdbbd':c[3],1);
    seg([5,2],[21,2],player?'#952335':c[2],1);seg([22,1],[27,0],'#fff4df',1);
    seg([4,-4],[4,5],ink,2);seg([4,-4],[4,4],'#ffcd79',1);seg([4,-4],[2,-5],copper,1);
    rect(handX-2,handY-1,5,4,c[0]);rect(handX-1,handY-1,3,2,c[3]);
    if(strike&&u>.27&&u<.71){
      const start=player&&swing<0?-1:1;
      for(let j=0;j<20;j++){
        const a=angle-j*.097*start;
        rect(handX+26*cos(a),handY+26*sin(a),2,3,j<8?rim:'#fc674aaa');
        rect(handX+29*cos(a),handY+29*sin(a),2,2,'#ff614682')
      }
    }
    if(flinch)glow(2,-22,27,'#fff4ce',.79);
    q.restore();
    if(!player){
      if(wind){
        const k=1-a.wind/a.delay;
        rect(x-1,y-(boss?80:55),3,6,'#ffce69');rect(x-1,y-(boss?72:47),3,2,'#ffce69');
        const w=boss?70:43;rect(x-(face<0?w:0),y-3,w,2,'#e1424c86');rect(x-(face<0?w*k:0),y-3,w*k,2,'#ffca88')
      }
      if(boss||a.life<a.max){const w=boss?55:22,yy=y-(boss?69:47);
        rect(x-w/2-1,yy-1,w+2,5,ink);rect(x-w/2,yy,w*a.life/a.max,2,boss?'#ffd477':'#ff6656')}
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
      if(a.id==='soul'){
        const b=x+(a.x2-a.x)*u,c=y+(a.y2-a.y)*u-28*sin(u*PI);
        star(b,c,'#8efffd',5);glow(b,c,33,'#58faff',.86);continue
      }
      if(a.id==='swing')continue;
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
    sparkles(s);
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
    if(s.mode==='fall')rect(0,0,V,H,'rgba(9,6,19,'+(.78*(1-s.wait/.54))+')')
  }
  function paint(s,width,height,elapsed,reduced=false,exact=false,touch=false){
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
    s.lastWidth=V;s.camTick=s.clock;x0=round(s.cam);
    skies(s);
    // Let the camera follow tall optional jumps independently of the skyline.
    const extra=max(0,round(56-Y-h.y));
    Y+=extra;
    environment(s);
    for(const m of s.map.foes)if(m.life)actor(s,m,false);
    if(h.dash>0&&!still){
      for(const i of [3,2,1]){
        q.save();q.globalAlpha=.28/i;q.translate(-i*h.dir*12,0);actor(s,h,true);q.restore()
      }
    }
    actor(s,h,true);finishing(s);
    return stage
  }
  return {paint}
})();
