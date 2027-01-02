/* Native pixel layers of the open world. No full-size image of the terrain
   exists. Each frame draws the visible grid and a one-cell margin only. */
const Underworld=(()=>{
  'use strict';
  const B=Hollows,{T,W,H,cell,noise,wall}=B;
  const {min,max,abs,round,floor,sin,cos,PI}=Math;
  const ink='#090914',gold='#ecb770',ivory='#ffedbd',ice='#89fadc';
  const tones=[
    ['#0e0e1e','#1c1c31','#2d2b41','#464056','#7a6a6d','#846744','#c0935e','#f4c888'],
    ['#091822','#0e2529','#173339','#2c4445','#536456','#336352','#71a36c','#d2daa0'],
    ['#14121f','#242237','#403548','#5a4551','#87645e','#8b6564','#b0907c','#e7c89b'],
    ['#190d19','#2c1322','#42202b','#652931','#9c4137','#a84034','#e06842','#ffc371'],
    ['#131022','#211b36','#322747','#4d3e61','#725a7e','#705161','#b17776','#edbe92'],
    ['#081220','#102231','#193645','#285461','#397b82','#377867','#71c591','#bef8bc'],
    ['#0e0c20','#1c1934','#30264b','#473769','#625087','#6e5986','#aa86ba','#e3c9e6'],
    ['#180d1a','#2e1623','#462335','#6a3040','#9c4748','#9d3e36','#ef7140','#ffbe65'],
    ['#13112b','#22213c','#393655','#4f5173','#7c7290','#786889','#c2acc8','#ffeabe']
  ];
  const stones=new Map(),trees=new Map();
  function texture(area,kind,n){
    const key=area*100+kind*10+n;
    if(stones.has(key))return stones.get(key);
    const sheet=Cut.paper(T,T),ctx=sheet.getContext('2d'),r=Blade.rng(key+86),p=tones[area];
    const rect=(x,y,w,h,t)=>{ctx.fillStyle=t;ctx.fillRect(round(x),round(y),round(w),round(h))};
    const built=kind===B.BRICK||kind===B.BASE;
    rect(0,0,T,T,p[0]);
    if(built){
      for(let j=0;j<2;j++)for(let u=-1;u<=1;u++){
        const x=u*T+(j?9:0),y=9*j;
        rect(x+1,y,T-1,8,p[2]);rect(x+1,y+1,T-1,5,p[3]);
        rect(x+2,y,13,1,p[4]);rect(x+2,y+7,11,1,p[1]);
        rect(x+3,y+1,4,1,p[3]);rect(x+14,y+3,2,1,p[2])
      }
      if(kind===B.BASE){rect(1,1,2,2,gold);rect(14,1,2,2,gold)}
    }else{
      const k=kind===B.SOIL?1:0;
      rect(0,0,T,T,p[k]);
      for(let j=0;j<6;j++){
        const x=floor(r()*16)-1,y=floor(r()*17)-1,w=4+floor(r()*8),h=2+floor(r()*5);
        rect(x,y+1,w,h,p[k+1]);rect(x+1,y,w-2,1,p[k+1]);rect(x+1,y,w/2,1,p[k+2]);
        rect(x+3,y+h,w*.47,1,p[k]);rect(x+w-1,y+h-1,1,2,p[k])
      }
      for(let j=0;j<7;j++)rect(r()*T,r()*T,r()>.4?1:2,1,r()>.6?p[k+2]:p[0]);
      if(kind===B.ORE)for(let j=0;j<3;j++){
        const u=[4,12,8][j],v=[11,5,8][j]+n%3;
        for(let i=0;i<6;i++){
          const w=i===0||i===5?1:2;
          rect(u-i*.5-w,v+i,w*2+2,1,'#48122c');rect(u-i*.5-w,v+i,w,1,i<3?'#ffc775':'#ed4d35');
          rect(u-i*.5,v+i,w,1,i<4?'#ef3442':'#9f2439')
        }
        rect(u-1,v,2,2,'#fff1c1')
      }
    }
    stones.set(key,sheet);return sheet
  }
  function arbor(area,kind){
    const key=area*10+kind;
    if(trees.has(key))return trees.get(key);
    const c=Cut.paper(166,198),ctx=c.getContext('2d'),r=Blade.rng(777+key*319),p=tones[area];
    const rect=(x,y,w,h,t)=>{ctx.fillStyle=t;ctx.fillRect(round(x)+83,round(y)+198,round(w),round(h))};
    const leaves=area===1||area===5?['#0b171f','#103035','#1f4542','#335450','#4d7862','#90ac6b']:
      area===4?['#100f20','#261935','#402846','#684353','#965564','#df9174']:
      ['#110f1c','#331628','#58182b','#83252f','#bc4136','#ea7144'];
    function tuft(x,y,d){
      for(let j=0;j<6;j++){
        const u=x+(r()-.5)*d,v=y+(r()-.5)*d*.57;
        for(let k=-8;k<8;k++){
          const a=round((8-abs(k)*.54)*d/19+r()*3);
          rect(u-a,v+k,2*a+1,1,leaves[k<-6?3:k<1?2:1])
        }
        for(let k=0;k<36;k++)rect(u+(r()-.5)*d,v+r()*17-11,r()*3+1,r()*2+1,leaves[k%6])
      }
    }
    function arm(x,y,dx,dy,size,order){
      const len=max(abs(dx),abs(dy)),bend=(r()-.5)*len*.52;
      for(let j=0;j<=len;j++){
        const f=j/len,bx=x+dx*f+sin(PI*f)*bend,v=y+dy*f;
        const w=max(1,size*(1-f*.47));
        rect(bx-w,v-w,w*2,w*2,ink);rect(bx-w*.6,v-w*.6,w*1.1,w*1.2,p[1]);
        if(r()>.3)rect(bx+w*.48,v,1,round(w*.6)+1,p[3])
      }
      if(order>0){
        for(const d of [-1,1])arm(x+dx,y+dy,d*(9+r()*12)+dx*.28,-11-r()*18,size*.53,order-1)
      }else if(kind!==0||area===1)tuft(x+dx,y+dy,17+r()*14)
    }
    arm(0,0,-6,-64-kind*4,11,2);arm(0,-29,26,-32,7,2);arm(-3,-34,-23,-25,6,2);
    for(let i=-3;i<=3;i++)for(let j=0;j<18;j++){
      const x=round(i*j*.57);rect(x,-18+j,4,19-j,ink);rect(x,-18+j,2,2,p[3])
    }
    for(let k=0;k<80;k++){
      const x=round((r()-.5)*97),v=round(-84-r()*31);
      if(area===1||area===4){
        const len=r()*77;rect(x,v,1,len,leaves[1]);
        for(let j=0;j<len;j+=3)rect(x+sin(j*.32),v+j,r()>.42?1:3,2,leaves[j%5])
      }
    }
    trees.set(key,c);return c
  }
  function draw(s,b){
    const {q,V,H:height,t,x0,y0,rect:R,line:L,polygon:poly,disk:D,glow:G,star,vertical:fade,chain,flame}=b;
    const h=s.hero,px=round(h.x)-x0,py=round(h.y)-y0;
    const area=s.lastArea,p=tones[area],echo=s.echo;
    const left=max(0,floor(x0/T)-1),right=min(W-1,left+Math.ceil(V/T)+2);
    const top=max(0,floor(y0/T)-1),bottom=min(H-1,top+Math.ceil(height/T)+2);
    const near=(x,y,r=100)=>x>-r&&x<V+r&&y>-r&&y<height+r;
    const seed=s.seed,roll=(x,y)=>noise(x,y,seed);
    const floorY=s.sky[floor(h.x/T)]*T-y0;
    function sky(){
      const z=B.skyType(area),full=round(min(height*.81,300)),w=round(full*4);
      const n=[.305,.359,.52,.665][z],c=V*(area===0?.60:.64);
      const off=round(clamp(w*n-c+sin((x0+V/2-B.MID*T)*.0014)*w*.12,0,w-V));
      const y=round((floorY-height*.55)*.17+(height>400?height*.218:0)-5);
      R(0,0,V,height,p[1]);
      q.drawImage(art.distance,1,[1,314,627,941][z],1252,310,-off,y,w,full);
      if(y>0){
        fade(0,0,V,y,'#090919',p[1]);fade(0,y,V,39,p[1],p[1]+'00');
        for(let j=0;j<51;j++)R((31*j+V*100-round(x0*.021))%V,round(y*roll(2,j)),1,1,p[4])
      }
      fade(0,y+full*.71,V,height*.29,p[0]+'00',p[0]);
      // Copper light gathers along the roofline as the eclipse thins.
      const light=B.daylight(s),clock=B.time(s),dusk=sin(light*PI);
      if(light>0){
        q.save();
        q.globalAlpha=light*.44;
        fade(0,0,V,height,'#414971','#ffce8a');
        q.globalAlpha=1;
        G(V*.60,y+full*.26,138,'#ffb56a',.51*light);
        q.globalAlpha=dusk*.51;
        fade(0,y,V,full*.68,'#67254000','#fb7646');
        q.restore()
      }
      // Slowly changing cloud bands. The vista scrolls less than foreground spires.
      for(let j=0;j<4;j++){
        const x=(t*4+j*197-x0*.13+80000)%(V+217)-108;
        q.save();q.translate(round(x),round(y+63+23*j));q.scale(1,.17);G(0,0,115,p[6],.085);q.restore()
      }
      const anchor=round(height*(height>V?.52:.60)+(floorY-height*.56)*.31);
      for(let a=0;a<2;a++){
        const k=a?.57:.27,shift=floor(x0*k),spacing=a?63:36;
        for(let j=floor(shift/spacing)-1;j<=floor((shift+V)/spacing)+1;j++){
          const x=j*spacing-shift,w=spacing+7;
          const roof=anchor-round(21+roll(j,502)*42)+a*17;
          if(area===1||area===4){
            const color=a?'#0c1820':'#173036';
            for(let u=0;u<w;u+=10){
              const v=roof-round(roll(j,u)*27);
              R(x+u,v,2,121,color);
              for(let i=0;i<7;i++)poly([[x+u,v+i*9],[x+u-6-i*2,v+i*12+16],[x+u+7+i*2,v+i*12+16]],color)
            }
          }else if(area===2){
            const high=round(roll(j,4)*38);
            for(let i=0;i<63;i++){
              const u=x+round((1-cos(i*.025))*24),v=roof+60+high-i*1.55;
              R(u,v,10-round(i*.12),2,a?p[1]:p[2]);R(u,v,1,2,p[4])
            }
          }else{
            const body=a?p[0]:p[1],edge=a?p[2]:p[3],u=x+round(w*roll(j,92)*.55+w*.16);
            R(x,roof+8,w,134,body);
            R(x+6,roof-11,4,24,body);
            poly([[x-4,roof+8],[u,roof-16],[x+w,roof+8]],body);
            L(x-4,roof+8,u,roof-16,edge);L(u,roof-16,x+w,roof+8,edge);
            if(j%3===0)R(u,roof-29,1,15,body);
            for(let k=0;k<4;k++){
              const xx=x+5+k*11;
              R(xx,roof+14,4,9,edge);
              if(roll(j,k)>.7){R(xx,roof+15,3,6,'#a55639');R(xx,roof+16,2,1,'#ffb566')}
            }
          }
        }
      }
      fade(0,anchor-69,V,116,p[0]+'00',p[0]+'be');
      if(clock>140&&clock<225&&!reduced){
        q.save();
        q.globalAlpha=clamp(min((clock-140)/7,(225-clock)/9),0,1);
        for(let i=0;i<125;i++){
          const speed=143+roll(i,33)*105;
          const u=(i*41-t*speed*.27+1600000-x0*.63)%(V+28)-13;
          const v=(i*71+t*speed+3000-y0*.37)%(height+19)-10;
          const dy=cell(s,floor((x0+u)/T),floor((y0+v)/T))===B.AIR;
          if(dy)L(u,v,u-2,v+6,i%2?'#b8c5ed68':'#8390bc45')
        }
        q.restore()
      }
      for(let i=0;i<5;i++){
        const u=(t*18+i*47-x0*.07+40000)%(V+118)-50;
        b.flight(u,anchor-87+sin(t+i)*4+cos(i*4)*7,t+i*.3)
      }
    }
    function vault(){
      const col=[0,0,0,0,0,'#1ad1b7','#8957ff','#f34420'][area]||'#359a96';
      R(0,0,V,height,p[0]);fade(0,0,V,height,p[0],p[2]);
      for(let row=0;row<height/148+1;row++){
        const yy=round(row*148-(y0*.17)%148);
        for(let j=-1;j<=V/106+1;j++){
          const x=round(j*106-(x0*.21)%106);
          G(x+48,yy+61,85,col,.2);
          if(area===6){
            b.arch(x,yy,106,140,p[1],p[3],p[0]);
            for(const a of [-1,1]){
              const u=x+53+a*13;
              R(u-5,yy+43,11,63,p[3]);R(u-3,yy+45,7,55,p[2]);
              for(let i=0;i<4;i++)R(u-5,yy+49+i*9,11,1,p[4])
            }
          }else{
            for(let u=0;u<106;u+=11){
              const len=round(roll(x+floor(x0*.21)+u,65)*63)+6;
              poly([[x+u-9,yy],[x+u+11,yy],[x+u,yy+len]],p[1]);
              poly([[x+u-10,yy+149],[x+u+17,yy+149],[x+u,yy+147-len]],p[1]);
            }
            if(area===5)for(let k=0;k<3;k++){
              const u=x+20+k*17,v=yy+59+sin(k*4)*18;
              R(u,v,4,84,p[2]);D(u,v,21,p[2],11);D(u,v,18,p[3],7);
              R(u-12,v+3,26,2,p[4])
            }
            if(area===7){
              R(x+55,yy+11,8,138,'#69152a');R(x+57,yy+11,3,138,'#c73629');
              for(let i=0;i<7;i++)R(x+56,yy+(i*29+round(t*53))%144,4,6,'#ff853b');
              G(x+57,yy+72,91,'#dc4521',.32)
            }
          }
        }
      }
      R(0,0,V,height,'#0609156e')
    }
    if(area>=5&&area<=7)vault();else sky();
    if(echo){
      R(0,0,V,height,'#08305270');
      for(let i=0;i<6;i++){
        const u=(i*91+round(sin(t+i)*12)+20000-x0*.13)%(V+100);
        poly([[u,0],[u+11,0],[u-94,height],[u-129,height]],'#57ffc510')
      }
    }
    for(let i=0;i<s.trees.length;i++){
      const a=s.trees[i],x=a.x*T+9-x0,y=a.y*T-y0;
      if(s.chopped.has(i)||!near(x,y,206))continue;
      q.drawImage(arbor(B.region(s,a.x,a.y),a.kind),x-83,y-198);
      for(let j=0;j<9;j++){
        const f=(t*.24+j*.137+roll(i,j))%1;
        R(x+30*sin(i+j)+24*f+cos(f*7+j)*5,y-92+f*92,2,1,echo?ice:area===1?p[6]:'#c63838')
      }
    }
    function gem(x,y,color){
      for(let j=-6;j<=6;j++){
        const w=round((6-abs(j))*.54);
        R(x-w,y+j,2*w+1,1,ink);R(x-w,y+j,w,1,color);R(x,y+j,1,1,ivory)
      }
    }
    function bell(x,y,lit){
      const color=lit?(echo?ice:'#ffc460'):'#bb8572';
      const wood='#522f36',tint='#986452';
      for(const d of [1,-1]){
        const u=x+d*22;
        R(u-4,y-87,9,87,ink);R(u-3,y-85,5,84,wood);R(u-2,y-85,1,80,tint);
        L(u,y-54,x+2*d,y-76,ink,5);L(u,y-55,x+2*d,y-77,tint);
        for(const v of [10,14,66,79]){R(u-6,y-v,13,3,ink);R(u-5,y-v,11,1,'#ac8156')}
        R(u-7,y-9,15,8,p[2]);R(u-7,y-10,15,2,p[4]);
        for(let i=0;i<11;i++){
          const u2=u+d*(i+3),v=round(21-i*.83+3*sin(i*.88));
          const f=round(sin(t*3+i*.4)*2);
          R(u2+f,y-75,2,v,ink);R(u2+f,y-75,1,v-2,i%5?'#83162e':'#c83731')
        }
        chain(x+8*d,y-79,13,0);b.lamp(u+d*9,y-22,lit)
      }
      R(x-36,y-84,73,6,ink);R(x-35,y-84,71,1,tint);R(x-34,y-81,68,1,wood);
      for(let u=-37;u<=37;u++){
        const v=round(y-107+abs(u)*.61);
        R(x+u,v,1,8,ink);R(x+u,v,1,3,u%5?p[3]:p[4]);
        R(x+u,v+1,1,1,u%7?gold:ink)
      }
      R(x-1,y-119,3,16,ink);R(x,y-118,1,13,gold);gem(x,y-110,color);
      const swing=round(sin(t*1.44)*(s.pulse*11+1));
      q.save();q.translate(x+swing,y-64);
      D(0,2,8,ink,7);R(-11,2,22,18,ink);
      for(let k=0;k<22;k++){
        const w=round(9+max(k-13,0)*.64);
        R(-w,k,2*w+1,1,ink);R(-w+1,k,w*2-2,1,'#784335');
        R(-w+2,k,w*.72,1,'#b67638');R(-w+4,k,2,1,color);
        R(4,k,w*.34,1,'#532436')
      }
      for(let v of [1,5,17,21]){
        const w=v>15?14:10;
        R(-w,v,2*w+1,2,ink);R(-w+1,v,2*w-1,1,color)
      }
      L(2,7,-1,12,ink,2);L(-1,12,3,14,ink,2);L(3,14,0,20,ink,2);
      R(-14,23,29,2,'#391e23');D(swing,26,3,color);R(-9,23,19,1,color);
      if(lit){G(0,24,43,color,.37);gem(0,39+sin(t*2)*2,color);G(0,39,12,color,.73)}
      q.restore()
    }
    function reliquary(x,y,i,lit){
      const c=B.voices[i][4],dull=lit?c:p[4];
      q.save();q.translate(x,y);
      const n=lit?1:.5,cy=-71+round(sin(t*1.6+i)*3);
      G(0,-62,129,c,.45*n);
      for(const d of [-1,1]){
        for(let j=0;j<3;j++){
          const u=(67+j*24)*d,v=-75+j*18;
          R(u-6,v,12,-v,p[1]);R(u-6,v,2,-v,p[4]);
          R(u-8,v-3,16,5,gold);R(u-8,v+4,16,3,p[3]);
          if(lit||echo)flame(u,v-4,true,.46);
          else D(u,v-11,4,dull,8)
        }
        chain(d*65,-168,86,2*d);
        for(let k=0;k<8;k++){
          const a=k*.28+.21,u=d*round(sin(a)*49),v=-65-round(cos(a)*49);
          L(u,v,u*1.12,-65-(65+v)*1.12,p[5],3);
          if(k%2===0)D(u,v,2,dull)
        }
        for(let j=0;j<10;j++){
          const r=sin(j*3.1+t*.9)*5;
          R(d*(24+j*10)+r,-((t*(15+j)+j*13)%139),1,3,dull)
        }
      }
      for(let j=0;j<4;j++){
        R(-39+6*j,-7-7*j,78-12*j,7,ink);
        R(-38+6*j,-7-7*j,76-12*j,2,j===3?c:p[3])
      }
      D(0,cy,30,ink);D(0,cy,28,p[3]);D(0,cy,26,ink);
      G(0,cy,40,c,n*.65);
      // Six distinct constellations cut into the central stone.
      const rune=[
        [[0,-19],[-11,1],[-9,9],[0,16],[9,9],[11,1],[0,-19],[0,12]],
        [[-17,-14],[-12,8],[0,17],[12,8],[17,-14],[8,1],[0,6],[-8,1],[-17,-14]],
        [[-15,-8],[0,-13],[9,-11],[13,-6],[15,5],[6,-4],[0,-4],[-14,14],[1,-10]],
        [[0,18],[0,2],[-13,-5],[-16,-16],[-6,-12],[0,1],[7,-14],[16,-17],[13,-5],[0,2]],
        [[-20,0],[-8,-10],[8,-10],[20,0],[8,10],[-8,10],[-20,0]],
        [[-19,-7],[-2,1],[18,-15],[13,-4],[4,2],[13,1],[9,6],[1,8],[-4,17],[-6,6],[-19,-7]]
      ][i];
      for(let j=1;j<rune.length;j++){
        const [u,v]=rune[j-1],[a,b]=rune[j];L(u,v+cy,a,b+cy,c,2)
      }
      if(i===4)D(0,cy,4,ivory,8);
      if(!lit)gem(0,-30,c);
      else for(const d of [-1,1])star(32*d,cy,c);
      q.restore()
    }
    for(const [i,a] of s.marks.entries()){
      const x=a.x*T+9-x0,y=a.y*T-y0;
      if(near(x,y,170)){
        if(a.voice==null)bell(x,y,s.lit.has(i));else reliquary(x,y,a.voice,s.lit.has(i))
      }
    }
    for(const a of s.shafts){
      const x=a.x*T-x0,y=a.y*T-y0;
      if(!near(x,y,170))continue;
      const u=x-a.w*T-6;
      L(u,y-2,u,y-38,ink,4);L(u,y-2,u,y-38,'#825349');R(u-3,y-39,35,3,ink);R(u-2,y-39,33,1,gold);
      chain(u+23,y-36,10);b.lamp(u+23,y-17,true);
      for(let d=0;d<3;d++)L(u-1,y-4-d*4,u+5,y-4-d*4,'#ba8144');
      const v=x+(a.w+1)*T+12;b.grave(v,y,-1)
    }
    if(s.camp){
      const x=s.camp.x*T+9-x0,y=s.camp.y*T-y0;
      if(near(x,y,99)){
        q.save();q.translate(x,y);
        // A stitched canvas shelter, a pole with three pennants and a fire pit.
        const cloth='#852839',rim='#ce7750';
        L(-10,-50,-10,-1,ink,3);L(-9,-54,-9,-2,'#ac8159');
        for(let i=0;i<3;i++){
          const v=-52+i*5;
          for(let j=0;j<14-i*2;j++)R(-10-j,v+sin(t*3+j*.25)*1.5,1,3,i%2?gold:cloth)
        }
        G(2,-21,68,'#f76738',.38);
        poly([[-31,0],[-13,-42],[0,-40],[17,0]],ink);
        poly([[-29,-2],[-12,-41],[-6,-40],[-1,-3]],cloth);
        poly([[-10,-37],[-2,-38],[16,-2],[9,-1]],'#4e202e');
        for(let i=0;i<3;i++)L(-26+i*7,-3,-10+i,-38,i===0?rim:'#a24138');
        L(15,-2,-2,-41,rim);L(8,-2,-8,-38,gold);
        L(-29,-1,-11,-43,'#a97b51',2);
        L(-15,-45,15,-2,'#aa8c68');
        L(-10,-42,-6,-29,'#c7a250');
        for(let i=0;i<7;i++)R(-27+i*3,-6,2,2,gold);
        L(19,-1,25,-25,ink,3);L(19,-2,25,-25,gold);
        L(26,-23,14,-23,'#c6895c',2);
        chain(17,-22,8);D(17,-11,5,ink,4);R(12,-15,11,2,'#83636a');
        for(let i=0;i<6;i++)D(9+i*3,-2,2,p[4],2);
        G(17,-7,51,'#ff9856',.72);flame(17,-5,true,.44);
        for(let j=0;j<11;j++){
          const v=(j*5+t*18)%48;
          R(18+sin(j+v*.34)*3+v*.11,-v-7,1,1,v<19?gold:'#a9a0a685')
        }
        q.restore()
      }
    }
    const lights=[];
    for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
      const a=cell(s,i,j);if(!a)continue;
      const x=i*T-x0,y=j*T-y0,n=roll(i,j);
      if(a===B.ROPE){
        R(x+6,y,6,T,ink);R(x+7,y,3,T,'#82513d');
        for(let v=1;v<18;v+=5)L(x+6,y+v+2,x+10,y+v,'#dcac68');
        continue
      }
      if(a===B.LAMP){
        R(x+6,y+6,5,12,ink);R(x+6,y+7,2,11,'#aa6543');
        flame(x+8,y+7,false,.34);lights.push([x+8,y+6,'#ffb156',73]);continue
      }
      if(a===B.ECHO||a===B.ROOT||a===B.BOARD){
        const solid=B.ledge(a,echo),c=a===B.ECHO?ice:gold;
        if(solid){
          R(x,y,T,6,ink);R(x,y,T-1,4,a===B.ECHO?'#287787':'#603933');R(x,y,T-1,1,c);
          R(x+4,y+2,1,1,c);R(x+14,y+3,1,1,c);
          if(a===B.ECHO){G(x+9,y,19,'#4ef4ce',.37);R(x+5,y+6,7,1,'#62baaf')}
          else{R(x+2,y+5,3,4,ink);R(x+2,y+5,1,3,'#9b6150')}
        }else{
          const drift=sin(2.4*t+i*.52)*2;
          for(let k=0;k<4;k++)R(x+k*5,y+drift+1,2,1,c+'a4');
          if(i%3===0){star(x+9,y+drift,c);G(x+9,y+drift,13,c,.35)}
        }
        continue
      }
      if(a===B.VEIL){
        R(x,y,T,T,echo?'#0c504449':'#271638');
        for(let k=0;k<2;k++){
          const ox=x+k*10+4,c=echo?'#89ffd59e':'#d783ff';
          R(ox,y,1,T,c);R(ox+2,y,1,T,echo?'#34987d62':'#6c4673');
          L(ox,y+1,ox+4,y+7,c);L(ox+4,y+7,ox,y+13,c)
        }
        if(!echo&&j%3===0)G(x+6,y+4,26,'#ab36e7',.23);
        continue
      }
      const style=B.region(s,i,j),pal=tones[style];
      q.drawImage(texture(style,a,floor(n*7)),x,y);
      const above=!wall(cell(s,i,j-1),echo);
      if(above){
        const dirt=a===B.SOIL,build=a===B.BRICK||a===B.BASE;
        R(x,y,T,2,build?'#b39a8b':pal[5]);R(x,y,T,1,pal[7]);
        for(let k=0;k<6;k++){
          const u=x+k*3,v=floor(roll(i+k,j+51)*4)+2;
          if(!build){
            R(u,y+1,2,v,pal[5]);R(u,y,2,2,pal[6]);R(u,y,2,1,pal[7])
          }
          if(dirt&&n<.69){
            const dy=1+round(v*.9*cos(i+k*.4));
            if(dy>0)L(u,y-1,u+sin(t+k)*1.6,y-1-dy,pal[k%2?5:6])
          }
        }
        if(!build&&n<.16){
          R(x+5,y-3,8,3,pal[2]);R(x+6,y-4,5,1,pal[4]);
          R(x+4,y-2,2,2,pal[3]);R(x+12,y-2,3,2,pal[3])
        }
        if(style===5&&n<.30||style===7&&n<.17){
          const c=style===5?'#5efedf':'#ff793d';
          for(let j=0;j<3;j++){
            const u=x+j*6,v=y-4-round(roll(i+j,j)*9);
            R(u,v,2,y-v,pal[4]);D(u,v,4,pal[3],3);R(u-3,v-2,7,2,c);R(u-1,v-3,3,1,ivory)
          }
          G(x+8,y-7,30,c,.43)
        }
      }
      for(const d of [-1,1])if(!wall(cell(s,i+d,j),echo)){
        const u=x+(d>0?T-1:0);
        R(u,y+1,1,T-1,pal[4]);R(u-d,y+4,1,10,pal[3]);
        for(let k=0;k<4;k++)R(u-d,y+1+k*4,2,1,n>.52?ink:pal[4])
      }
      if(!wall(cell(s,i,j+1),echo)){
        R(x,y+T-3,T,3,ink);
        if(n<.37&&a!==B.BRICK){
          const len=round(4+n*26);
          poly([[x+2,y+16],[x+10,y+16],[x+3,y+T+len]],pal[1]);
          L(x+8,y+16,x+3,y+T+len,pal[3]);
          if(n<.19){
            const v=round((t*.51+i*.14)%1*46);
            R(x+3,y+T+len+v,1,2,pal[6])
          }
        }
      }
      if(a===B.ORE){
        if(n>.7)G(x+9,y+9,17,'#fc5423',.31);
        if((floor(t*5)+i+j*27)%47===2)star(x+10,y+7,'#ffcd81')
      }
    }
    for(const [i,a] of s.caches.entries()){
      const x=a.x*T+9-x0,y=a.y*T-y0;if(!near(x,y,28))continue;
      const open=s.opened.has(i);
      if(!open)G(x,y-8,34,'#ffa733',.44);
      R(x-11,y-13,22,13,ink);R(x-10,y-12,20,10,'#602632');R(x-9,y-12,18,3,'#923c39');
      R(x-10,y-8,20,2,'#b87742');
      for(const d of [-1,1])R(x+d*7,y-14,2,13,'#c38445');
      if(!open){R(x-2,y-9,5,5,ivory);star(x,y-16+2*cos(t*3),gold)}
      else{R(x-10,y-14,20,6,ink);R(x-10,y-16,20,2,'#704e4b')}
    }
    for(const [i,a] of s.vaults.entries()){
      const x=a.x*T+9-x0,y=a.y*T-y0;if(!near(x,y,160))continue;
      if(i===4&&!B.bossReady(s)&&!s.found[i]){
        b.arch(x-54,y-127,108,127,p[1],p[3],p[0]);
        for(let k=0;k<4;k++){const u=x+(k-1.5)*22;chain(u,y-109,49);gem(u,y-55,s.found[k]?gold:p[3])}
      }else if(i!==4){
        for(let j=0;j<3;j++){
          R(x-22+5*j,y-6-j*6,44-10*j,6,ink);R(x-21+5*j,y-6-j*6,42-10*j,2,p[4])
        }
        for(const d of [-1,1]){
          R(x+d*25-2,y-39,5,39,p[3]);
          R(x+d*25-3,y-39,7,3,gold);flame(x+d*25,y-41,true,.29)
        }
        if(!s.found[i]){
          const v=y-46+round(sin(t*2)*4);
          G(x,v,55,'#ffb22e',.72);G(x,v,17,ivory,.82);
          for(let k=0;k<16;k++){
            const a=k*PI/8+t*.37;R(x+15*cos(a),v+15*sin(a),1,2,gold)
          }
          gem(x,v,gold);star(x,v-10,ivory)
        }
      }
    }
    // Local darkness has a clear centre. Placed lamps stay on after reloading.
    if(area>=5&&area<=7){
      const d=q.createRadialGradient(px,py-15,37,px,py-15,B.tuned(s,4)?380:205);
      d.addColorStop(0,'#00000000');d.addColorStop(.64,'#09051b38');d.addColorStop(1,'#050317a8');
      R(0,0,V,height,d)
    }
    for(const l of lights)G(l[0],l[1],l[3],l[2],.54);
    for(let k=0;k<51;k++){
      const u=(k*373+round(sin(t+k)*9)-x0*.52+40000)%(V+50)-22;
      const v=(k*133-t*(k%3+3)-y0*.47+40000)%height;
      const c=echo?ice:area===7||area===3?'#fe6329':p[6];
      if(k%6===0)G(u,v,6,c,.34);
      R(u,v,1,1,c+'94')
    }
    function enemy(m){
      const x=round(m.x)-x0,y=round(m.y)-y0;
      if(!near(x,y))return;
      const color=m.hit?ivory:m.wind?'#ffb349':m.stalker?'#ffc061':m.boss?(m.echo?ice:'#fb6941'):['#e3504c','#55ceb0','#c782f4'][m.kind];
      if(m.wind>0){
        const r=m.boss?141:85;
        for(let j=0;j<r;j+=5)R(x+m.dx*j,y+m.dy*j,3,1,'#ff976a9a');
        G(x,y,49,'#ff4a26',.67)
      }
      q.save();q.translate(x,y);
      if(m.boss){
        if(m.echo!==s.echo){
          for(let j=0;j<90;j++){
            const a=j*PI/45+t*.86;
            if(j%5)R(53*cos(a),53*sin(a)-6,2,2,m.echo?ice:gold)
          }
          q.globalAlpha=.72
        }
        for(const d of [-1,1]){
          const u=d*43,v=23+round(sin(t*3+d)*7);
          L(d*9,-16,u,-28,ink,6);L(d*11,-17,u,-28,'#a24e41',2);
          chain(u,-27,v+17,3*sin(t*4));
          D(u,v,9,ink,10);D(u,v-2,7,'#834745',7);
          for(let j=-1;j<2;j++)L(u+6*j,v,u+6*j-4*d,v+14-abs(j)*3,'#c88a5f',2);
          poly([[d*5,-17],[d*21,-20],[d*37,-49],[d*34,-25],[d*15,4]],'#702438');
          L(d*20,-19,d*37,-49,gold)
        }
        D(0,-12,21,ink,21);
        for(let j=0;j<39;j++){
          const w=17+round(max(0,j-23)*.73);
          R(-w,j-19,2*w,1,ink);R(-w+2,j-19,2*w-4,1,'#492331');
          R(-w+3,j-19,5,1,'#a0563d');R(w-5,j-19,3,1,'#74343a')
        }
        for(let j=0;j<5;j++)L(j*7-14,-20,j*9-18,-32-(j%2?5:0),gold,2);
        for(const v of [-20,13,17])R(v===-20?-19:-26,v,v===-20?38:52,2,gold);
        D(0,24,7,ink);D(0,24,5,color);G(0,24,21,color,.56);
        L(-6,-19,1,-9,ink,3);L(1,-9,-5,2,ink,3);L(-5,2,6,15,ink,2)
      }else if(m.stalker){
        const d=m.wind?m.dx>0?1:-1:m.x<h.x?1:-1;
        q.save();q.scale(d,1);
        G(3,-9,50,'#dc4926',.36);
        for(let j=0;j<9;j++){
          const u=j*3-14,a=sin(j*3+t*4);
          const r=m.lunge>0?31:10;
          L(u,3,u+a*3-r,11+j%4*4,j%3===0?'#532136':ink,5);
          L(u,3,u+a*3-r,12+j%4*4,'#59283c',1)
        }
        poly([[-17,9],[-8,-17],[-1,-24],[13,-11],[19,12]],ink);
        L(-18,10,-10,-15,'#914133',2);L(-10,-15,-1,-24,'#d37d4b');
        L(-1,-23,9,-14,'#984637');
        for(const z of [-1,1]){
          L(z*6,-12,z*14,-18,'#c89c72',2);L(z*14,-18,z*15,-30,'#c89c72');
          L(z*14,-23,z*20,-28,'#cc9f75')
        }
        R(-10,5,20,3,'#9b5540');R(-7,6,6,1,gold);
        const u=m.wind?28:20,v=m.wind?-24:-2+round(sin(t*4)*4);
        L(7,5,u,v,ink,4);L(8,3,u,v,'#a67558');chain(u,v,8);
        R(u-5,v+6,10,13,ink);R(u-3,v+8,6,9,'#fe692c');
        R(u-1,v+10,2,5,ivory);R(u-6,v+7,12,1,gold);
        G(u,v+12,m.wind?43:25,'#fe611f',.82);
        q.restore()
      }else{
        const phase=round(12*sin(t*11+m.id));
        for(const d of [-1,1]){
          const v=phase-6;
          poly([[0,-6],[13*d,v],[26*d,v-3],[21*d,5],[16*d,2],[13*d,8],[4*d,5]],ink);
          L(4*d,-5,13*d,v,color);L(13*d,v,25*d,v-3,p[4]);
          L(12*d,v,16*d,1,p[3]);L(12*d,v,21*d,4,p[3]);
          if(m.kind===1)L(d*8,3,d*11,14+sin(t*3+d)*4,ice);
          if(m.kind===2)L(d*6,-4,d*10,-15,color,2)
        }
      }
      D(0,0,9,ink,10);D(0,-2,7,m.boss?'#ccb08a':'#a48b78',7);
      R(-4,1,9,5,'#78606a');R(-6,-4,12,4,ink);
      for(const d of [-1,1])R(d*3-1,-3,3,2,color);
      R(0,0,1,3,ink);
      G(0,-1,m.hit?27:13,color,.42);
      if(m.hit||m.boss||m.stalker){
        const w=m.boss?77:m.stalker?35:24,u=m.boss?-63:m.stalker?-39:-25;
        R(-w/2-1,u-1,w+2,5,ink);R(-w/2,u,w*m.life/m.max,3,color);
        if(m.boss)for(let i=-1;i<=1;i++)R(w*i*.25,u,1,3,ink)
      }
      q.restore()
    }
    for(const m of s.enemies)enemy(m);
    for(const a of s.projectiles){
      const x=a.x-x0,y=a.y-y0,c=a.ally?ice:'#ff5142';
      G(x,y,22,c,.7);L(x-a.vx*.052,y-a.vy*.052,x,y,c,3);D(x,y,4,c,a.ally?13:4);D(x,y,2,ivory,a.ally?9:2)
    }
    if(!s.respawn){
      if(h.dash)for(let j=1;j<=3;j++){
        q.save();q.globalAlpha=.31/j;q.translate(-j*h.dir*11,0);b.hero();q.restore()
      }
      b.hero();
      if(s.pick){
        const u=s.pick.x-x0,v=s.pick.y-y0;
        if(s.pick.t>.09)star(u,v,'#ffe9b6')
      }
    }
    for(const f of s.fx){
      const x=f.x-x0,y=f.y-y0,u=f.age/f.life;
      q.save();q.globalAlpha=1-u;
      if(f.type==='ring'){
        const r=round((1-(1-u)**3)*112);
        for(let j=0;j<124;j++){
          const a=j*PI/62;
          L(x+r*cos(a),y+r*sin(a),x+r*cos(a+.04),y+r*sin(a+.04),f.color)
        }
        G(x,y,90,f.color,.37)
      }else{
        const c=f.type==='hit'&&!A.blood?gold:f.color;
        for(let j=0;j<18;j++){
          const a=j*4.6,r=(f.type==='hit'?36:18)*(j%3+1)*u;
          R(x+r*cos(a),y+r*sin(a)+31*u*u,2,j%2+1,j%4?c:ivory)
        }
        G(x,y,26,c,.55)
      }
      q.restore()
    }
    const a=s.aim;
    if(a&&a.x>=left&&a.x<=right&&a.y>=top&&a.y<=bottom){
      const x=a.x*T-x0,y=a.y*T-y0,reason=B.target(s,a.x,a.y,a.tool),c=reason?'#e26f69':ice;
      R(x,y,T,T,c+'21');
      if(!reason&&a.tool){
        q.save();q.globalAlpha=.73;
        if(a.tool===1)q.drawImage(texture(area,B.BRICK,1),x,y);
        if(a.tool===2){R(x,y,T,4,'#ac7357');R(x,y,T,1,gold)}
        if(a.tool===3){R(x+8,y+7,2,11,'#cc995d');D(x+9,y+6,3,gold,5)}
        if(a.tool===4){R(x+7,y,3,T,'#a76444');for(let i=0;i<4;i++)R(x+6,y+i*4,5,1,gold)}
        q.restore()
      }
      for(const i of [0,1])for(const j of [0,1]){
        R(x+(T-6)*i,y+(T-1)*j,6,1,c);R(x+(T-1)*i,y+(T-6)*j,1,6,c)
      }
    }
    if(s.respawn)R(0,0,V,height,'#140418bf')
  }
  function paint(s,width,height,touch){
    const x=clamp(s.hero.x-width*.46,0,B.W*T-width);
    const y=clamp(s.hero.y-height*(touch?.514:.557),0,B.H*T-height);
    const cam=s.cam||(s.cam={x,y,at:s.clock});
    if(cam.width!==width||cam.height!==height||abs(cam.x-x)>width*.71||abs(cam.y-y)>height*.66){
      cam.x=x;cam.y=y;cam.width=width;cam.height=height
    }
    const k=1-Math.exp(-max(0,s.clock-cam.at)*10.4);
    cam.x+=(x-cam.x)*k;cam.y+=(y-cam.y)*k;cam.at=s.clock;
    return Panorama.expedition(s,width,height,cam,reduced,A.blood,b=>draw(s,b))
  }
  return {paint}
})();
