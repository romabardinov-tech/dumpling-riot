/* Type, stamps and relief printing for the blade. No network fonts, no SVG
   interpolation. Only whole source pixels enter the little drawing surfaces. */
const Cut=(()=>{
  'use strict';
  const {min,max,round}=Math;
  const black='#0a0913',cream='#ffefc2',honey='#efb967', rust='#a05535';
  function paper(w,h){
    const c=document.createElement('canvas');c.width=w;c.height=h;return c
  }
  function print(c,x,y,width,height){
    g.save();g.imageSmoothingEnabled=false;
    g.drawImage(c,round(x),round(y),round(width),round(height));g.restore()
  }
  // Five columns per sort, with wider cuts for Ж, Д, Ф and the other ligatures.
  // Descenders have their own row. I, punctuation and spaces use narrow bearings.
  const cuts={
    А:[14,17,17,31,17,17,17],Б:[31,16,16,30,17,17,30],В:[30,17,17,30,17,17,30],
    Г:[31,17,16,16,16,16,16],Д:[30,18,18,18,18,34,127,65],Е:[31,16,16,30,16,16,31],
    Ё:[10,0,31,16,30,16,31],Ж:[73,73,42,28,42,73,73],З:[14,17,1,6,1,17,14],
    И:[17,17,19,21,25,17,17],Й:[10,4,17,19,21,25,17],К:[17,18,20,24,20,18,17],
    Л:[15,9,9,9,9,9,17],М:[17,27,21,21,17,17,17],Н:[17,17,17,31,17,17,17],
    О:[14,17,17,17,17,17,14],П:[31,17,17,17,17,17,17],Р:[30,17,17,30,16,16,16],
    С:[15,16,16,16,16,16,15],Т:[31,4,4,4,4,4,4],У:[17,17,17,15,1,17,14],
    Ф:[8,62,73,73,73,62,8],Х:[17,17,10,4,10,17,17],Ц:[34,34,34,34,34,34,63,1],
    Ч:[17,17,17,15,1,1,1],Ш:[73,73,73,73,73,73,127],Щ:[146,146,146,146,146,146,255,1],
    Ъ:[48,16,16,30,17,17,30],Ы:[65,65,65,121,69,69,121],Ь:[16,16,16,30,17,17,30],
    Э:[30,1,1,15,1,1,30],Ю:[78,81,81,113,81,81,78],Я:[15,17,17,15,5,9,17],
    D:[30,17,17,17,17,17,30],F:[31,16,16,30,16,16,16],G:[15,16,16,23,17,17,14],
    I:[7,2,2,2,2,2,7],J:[7,1,1,1,17,17,14],L:[16,16,16,16,16,16,31],
    N:[17,25,25,21,19,19,17],Q:[14,17,17,17,21,18,13],R:[30,17,17,30,20,18,17],
    S:[15,16,16,14,1,1,30],U:[17,17,17,17,17,17,14],V:[17,17,17,17,10,10,4],
    W:[17,17,17,21,21,27,17],Y:[17,17,10,4,4,4,4],Z:[31,1,2,4,8,16,31],
    0:[14,17,19,21,25,17,14],1:[4,12,4,4,4,4,14],2:[14,17,1,2,4,8,31],
    3:[30,1,1,14,1,1,30],4:[2,6,10,18,31,2,2],5:[31,16,16,30,1,17,14],
    6:[6,8,16,30,17,17,14],7:[31,1,2,4,4,4,4],8:[14,17,17,14,17,17,14],
    9:[14,17,17,15,1,2,12],'/':[1,1,2,2,4,4,8],'+':[0,4,4,31,4,4,0],
    '-':[0,0,0,15,0,0,0],'·':[0,0,0,3,3,0,0],'.':[0,0,0,0,0,3,3],
    '!':[1,1,1,1,1,0,1],'?':[14,17,1,2,4,0,4],' ':[0]
  };
  for(const [a,b] of Object.entries({A:'А',B:'В',C:'С',E:'Е',H:'Н',K:'К',M:'М',O:'О',P:'Р',T:'Т',X:'Х'}))cuts[a]=cuts[b];
  const metrics={};
  for(const [ch,rows] of Object.entries(cuts))metrics[ch]=ch==='1'?5:ch===' '?3:32-Math.clz32(max(...rows));
  const cache=new Map();
  function type(text,x,y,size,color=cream,align='left',limit=999,tracking=1){
    const str=String(text).toUpperCase(),key=str+'|'+color+'|'+tracking;
    let c=cache.get(key);
    if(!c){
      const glyphs=Array.from(str,i=>cuts[i]?i:'?');
      c=paper(glyphs.reduce((n,i)=>n+metrics[i]+tracking,0)-tracking,8);
      const ctx=c.getContext('2d');ctx.fillStyle=color;
      let u=0;
      for(const i of glyphs){
        const w=metrics[i];
        cuts[i].forEach((bits,v)=>{
          for(let j=0;j<w;j++)if(bits&(1<<(w-1-j)))ctx.fillRect(u+j,v,1,1)
        });
        u+=w+tracking
      }
      if(cache.size>=192)cache.delete(cache.keys().next().value);
      cache.set(key,c)
    }
    const k=min(size/7,limit/c.width),w=c.width*k;
    const px=x-(align==='center'?w/2:align==='right'?w:0),py=y-3.5*k;
    print(c,px,py,w,8*k);return w
  }
  const metal=['',black,'#362433','#775044','#b37b4c','#e4b575','#fff2c7','#ffdb91',
    '#da383c','#911934','#4e1026','#afbacc','#5f6b87','#35334a','#58a699','#a9f6df'];
  // Each number is one colour in the shared sixteen-ink palette.
  const stamps={
    pick:[
      '0000bbbc05000','00b666bb54000','0bb00bc54cc00','0c0000540bb00','0000054000bc0',
      '0000540000bc0','0005400000bc0','00540000000c0','0540000000000','5400000000000','3000000000000'],
    brick:[
      '000bbbbbbb000','00bcccccccd00','00bcdddcccd00','00cdddddddd00','0000000000000',
      '0bbbbb0bbbbb0','bccccd0bccccc','bccdcd0bcddcc','cddddd0cddddd'],
    board:['0000000000000','6655555555555','4541134441134','3333333333333','0045000004500',
      '0045300035300','0043530354300','0043040534000','0033030033000'],
    torch:['00000800000','00008800000','00085800800','00875808800','08877585880','08566755880',
      '00876775800','00085558000','00bbbbbbb00','00ccddccc00','00004530000','00004530000','00004330000','00003300000'],
    cord:['000555555000','005433335400','054055550540','054540054054','054540054054','054054540054',
      '005433300540','000555555400','000004300000','000005400000','000004300000','000005400000'],
    plant:['00000000000fe','0000e00000fee','0000fe000fee0','0000eee0fee00','ee000eefee000','0fee00ee00000',
      '00ffefee00000','0000feeeefe00','0088888ee0000','0096889000000','0888999800000','0968988900000','00990aa000000'],
    hammer:['000066bbb0000','0006bbbccb000','00bbbcccbb600','0000cccbb6bb0','0000054bbbcc0',
      '00005400cccc0','000540000cc00','0054000000000','0540000000000','5400000000000','3000000000000'],
    camp:['0000700070000','0000070700000','0000055500000','0000554550000','0007543457000','0005431345000','0075301035700','0054011104500','0753118113570','0555176715550','5444167614445'],
    sink:['00000cc000000','00000bb000000','0000066000000','0bb006600bb00','666b0000b6660','0666b00b66600',
      '00666bb666000','0006666660000','0000666600000','0000066000000'],
    heart:[
      '0011100011100','0145411145410','1487781588841','1586688888951','1487888888941',
      '0138888889a10','001389889a100','00013999a1000','0000149a10000','0000014100000','0000001000000'],
    shard:[
      '0001000','0015100','0017100','0146710','0156710','1466751','1457841',
      '0148410','0139410','0014100','0013100','0001000'],
    blade:[
      '0000000000000066','000000000000066b','00000000000066bc','0000000000066bc0',
      '000000000066bc00','00000000066bc000','0000000066bc0000','004000066bc00000',
      '00540066bc000000','0006556bc0000000','0000585400000000','0003365640000000',
      '0033500045000000','0773000000000000','0660000000000000','0500000000000000'],
    ward:[
      '00000f00000','000ffeee000','0ffeeddeee0','ffdddedddde','fedddfdddde','feddf6fddde',
      '0eeddfddde0','0feeddddee0','00feeddee00','000feeee000','0000fee0000','00000f00000'],
    bind:[
      '000000f000000','00000fff00000','0000ff0ee0000','0e0ff000ee0e0','00ff00f00ee00',
      '0ff00fff00ee0','ff00ff6ee00ee','0ee00eee00ff0','00ee00e00ff00','0e0ee000ff0e0',
      '0000ee0ff0000','00000eff00000','000000f000000'],
    step:[
      '0000066000000','0000666600000','0006666660000','00666bb666000','0666b00b66600',
      '666b0000b6660','0bb000000bb00','0000066000000','0000066000000','00000bb000000','00000cc000000'],
    go:[
      '000660000','000666000','000066600','00000b660','666666666','666666666',
      '00000b660','0000b6600','000b66000','000cc0000'],
    rush:[
      '0000066000000','0000006600000','0000000660000','0cc0066666000','00b6000b66600','c006600066660',
      '00b6000b66600','0cc0066666000','0000000660000','0000006600000','0000066000000'],
    bell:[
      '0000550000','0003663000','0046775400','0057755400','0057555400','0057555400',
      '0475555540','0677777750','0000330000','0000550000'],
    pause:['6660666','6760676','6760676','6760676','6760676','6760676','6760676','5550555'],
    back:['00006600000','00066b00000','0066b000000','066b0000000','66666666666','066bbbbbbbb','0066b000000','00066b00000','0000bb00000'],
    link:[
      '000000000000fffe0','00000000000ff00ee','0000000e00ff0000e','000000000ff0000fe',
      '0000ee00ff0000fe0','00000000e0000fe00','000ff0000000fe000','00ff000ee00000000',
      '0ff0000e00ee00000','ff0000ee000000000','f0000ee00e0000000','fe00ee00000000000','0eeee000000000000'],
    drop:['000070000','000080000','000888000','000888000','008888900','088888990','087788890','087888890','098888990','009999a00','000aaa000'],
    mark:['00000600000','00000600000','00000500000','00000500000','00007770000','66557675566','00005550000','00000400000','00000400000','00000400000','00000400000'],
    crown:['0000007000000','0000076700000','6000005000006','6500056500056','0550557550550','0555555555550','0444545454440','0077777777700'],
    map:['0006600066600','066bb666bbb66','6bbb6bb6bbbb6','6bcb6cb6b89b6','6bbb6bb6b98b6','6b8b6bc6cbbb6','6bbb6cb6bb666','6b666bb666000','6600066000000'],
    film:['5555555555555','606bbbbbbb606','666ccccccc666','606bbbbbbb606','6666666666666','606bbbbbbb606','666ccccccc666','606bbbbbbb606','5555555555555'],
    book:['0666000006660','6bcb66566bcb6','6bcbcb5bcbcb6','6bbbbb5bbbbb6','6bcbcb5bcbcb6','6bbbbb5bbbbb6','6bcbcb5bcbcb6','6bbbbb5bbbbb6','0666654566660','0000066600000']
  };
  const sprites=new Map();
  function stamp(name,x,y,k=2,variant='',flip=false){
    const key=name+variant;
    let c=sprites.get(key);
    if(!c){
      const rows=stamps[name],w=rows[0].length;
      c=paper(w,rows.length);
      const m=c.getContext('2d');
      for(const [v,row] of rows.entries())for(let u=0;u<w;u++){
        let n=parseInt(row[u],16);if(!n)continue;
        if(variant==='hollow')n=[0,1,1,13,12,11,12,13,13,2,1][n]||1;
        if(variant==='ice')n=n===1?1:n===6?6:n>9?15:14;
        if(variant==='dim')n=n===1?1:n===6?11:12;
        m.fillStyle=metal[n];m.fillRect(u,v,1,1)
      }
      sprites.set(key,c)
    }
    const w=c.width*k,h=c.height*k;
    if(flip){g.save();g.translate(round(x)*2,0);g.scale(-1,1)}
    print(c,x-w/2,y-h/2,w,h);
    if(flip)g.restore()
  }
  // A cut corner is three square steps, kept aligned at every scale.
  function slab(x,y,w,h,t,color){
    x=round(x);y=round(y);w=round(w);h=round(h);
    box(x+3*t,y,w-t*6,h,color);
    for(const d of [0,1]){
      box(x+(d?w-3*t:t),y+t,t*2,h-t*2,color);
      box(x+(d?w-t:0),y+3*t,t,h-6*t,color)
    }
  }
  function plate(cx,cy,w,h,hot=false,red=false,glint=false){
    const x=round(cx-w/2),y=round(cy-h/2),u=h>53?3:2;
    const edge=glint?'#77dcbe':hot?cream:red?'#e7aa65':'#987553';
    slab(x,y+u,w,h,u,black);
    slab(x,y,w,h,u,edge);
    slab(x+u,y+u,w-2*u,h-2*u,u,red?'#551426':'#1c1824');
    const fill=glint?'#18454a':red?hot?'#ba373a':'#852131':hot?'#574041':'#272131';
    slab(x+2*u,y+2*u,w-4*u,h-5*u,u,fill);
    box(x+4*u,y+u,w-8*u,u,red?'#dc5c42':hot?'#d58f6a':'#5e4850');
    box(x+4*u,y+h-u*2,w-8*u,u,'#100d17');
    for(const xx of [x+3*u,x+w-5*u])box(xx,y,2*u,u,glint?'#cfffe7':cream)
  }
  function tool(id,title,x,y,icon,n=48){
    const hot=button(id,title,x-n/2,y-n/2,n,n),k=2;
    plate(x,y,n-7,n-6,hot);
    stamp(icon==='quiet'?'bell':icon,x,y-1,icon==='blade'?1.42:k);
    if(icon==='quiet')for(let i=-5;i<=5;i++){
      box(round(x+i*k)-1,round(y-i*k),4,4,black);
      box(round(x+i*k)-1,round(y-i*k),3,2,'#fb725d')
    }
  }
  function key(text,x,y,width,active=false){
    const w=round(width),h=24;
    slab(x,y-11,w,h+1,1,black);slab(x+1,y-11,w-2,h-1,1,active?'#ecc376':'#8c7865');
    slab(x+2,y-10,w-4,h-4,1,active?'#853332':'#211c2b');
    type(text,x+w/2,y-.5,12,active?'#fffbd8':cream,'center',width-9)
  }
  // Long swashes on the menu are drawn as a sword with an uneven fuller.
  function quillon(x,y,w,color=honey){
    x=round(x);y=round(y);w=round(w);
    box(x,y,w-6,2,color);box(x+18,y+2,w-35,1,'#6e413c');
    for(let i=0;i<5;i++)box(x+w-7+i,y-1,1,4-i/2,color);
    box(x+11,y-6,2,14,color);box(x+9,y-5,1,12,rust);box(x-1,y-1,4,4,color);
    box(x+10,y-1,4,4,'#e34432')
  }
  return {type,stamp,plate,key,tool,slab,print,paper,quillon,black,cream,honey}
})();
