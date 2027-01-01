/* The four source portraits have different contours. Cut the background away
   before screening the print, so the slivers between hair and cloth survive. */
const Woodcut=(()=>{
  'use strict';
  const {min,max,round,abs,floor,sin,cos,PI}=Math;
  const plates=[],silhouettes=[
    [0,312,15,277,52,263,47,251,81,192,77,153,107,99,117,63,154,22,191,0,263,0,321,30,344,72,381,107,371,151,385,189,377,214,402,280,383,325,440,358],
    [0,362,59,321,70,291,60,272,73,239,48,212,59,177,30,144,55,96,121,34,146,17,200,4,270,5,319,35,350,93,344,127,351,150,308,242,272,256,259,281,283,298,298,346,363,374,409,418],
    [0,319,16,305,23,271,52,259,60,222,92,196,98,165,86,149,93,112,118,76,151,38,195,14,225,5,260,11,293,33,340,97,335,143,332,184,338,217,332,235,304,247,295,270,321,291,344,347,380,374,435,440],
    [0,333,53,285,73,275,59,254,64,230,90,218,58,188,77,164,92,156,84,108,97,89,92,59,129,20,196,0,269,0,303,25,322,67,326,110,336,139,320,189,311,230,284,239,276,268,306,286,315,315,388,348,432,393,440,421]
  ];
  const ochre=['#090913','#211924','#503039','#95604b','#d49a6c','#ffdda3','#fff2c6'];
  const red=['#0c0914','#320f1d','#72152b','#ac2534','#e94538','#ff9156','#ffdaa5'];
  const spot=['#cf3032','#548d7c','#a32a41','#ce4b23'];
  function screen(i){
    const n=144,a=Cut.paper(n,n),d=a.getContext('2d',{willReadFrequently:true});
    d.save();d.scale(n/440,n/440);d.beginPath();d.moveTo(0,440);
    const outline=silhouettes[i];
    for(let j=0;j<outline.length;j+=2)d.lineTo(outline[j],outline[j+1]);
    d.lineTo(outline.at(-2),440);d.closePath();d.clip();
    d.drawImage(art.witnesses,i%2*440+1,floor(i/2)*440+1,438,438,0,0,440,440);
    d.restore();
    // Reading a local, non-bundled file can be disallowed by the browser.
    let pixels;
    try{pixels=d.getImageData(0,0,n,n)}catch{return a}
    const data=pixels.data;
    const ramps=[ochre,red].map(set=>set.map(c=>[1,3,5].map(j=>parseInt(c.slice(j,j+2),16))));
    for(let v=0;v<n;v++)for(let u=0;u<n;u++){
      const k=(v*n+u)*4;
      if(data[k+3]<126){data[k+3]=0;continue}
      const r=data[k],b=data[k+2],x=u*440/n,y=v*440/n;
      const light=(r*.33+data[k+1]*.45+b*.22)*[1.13,.91,.98,1.08][i];
      const hatch=(u+2*v)%5===0?18:(u+v)%2===0?-8:1;
      const value=light+hatch-1.6*max(0,v-111);
      const pigment=(r>b*1.35&&r>data[k+1]*1.63&&
        (i===1&&x<195||i===2&&y<181||i===3&&x<215||y>278));
      const tone=value<39?0:value<63?1:value<85?2:value<113?3:value<148?4:value<187?5:6;
      const color=ramps[+pigment][tone];
      data[k]=color[0];data[k+1]=color[1];data[k+2]=color[2];data[k+3]=255
    }
    d.putImageData(pixels,0,0);
    return a
  }
  function plate(i){
    const c=Cut.paper(176,164),d=c.getContext('2d'),rng=Blade.rng(722+i);
    const plot=(x,y,color,w=1,h=1)=>{d.fillStyle=color;d.fillRect(round(x),round(y),w,h)};
    const cx=91,cy=73;
    // A broken nimbus and individual sun rays, struck with a square burin.
    for(let j=0;j<60;j++){
      const a=j*PI/30;
      for(let r=65;r<87;r++){
        if(r>68+j%5*4||rng()<.22)continue;
        plot(cx+cos(a)*r,cy+sin(a)*r,j%3?'#744233':'#b67a46')
      }
    }
    for(let y=-66;y<=66;y++)for(let x=-66;x<=66;x++){
      const r=Math.hypot(x,y);
      if(r>66)continue;
      let col=r<60?spot[i]:r<61?'#c59658':r<64?'#1a111c':r<65?'#e1af65':'#684435';
      if(r<60&&(rng()<.055||y%4===0&&rng()<.75||y>19&&x%2===0))col='#35172073';
      plot(cx+x,cy+y,col)
    }
    d.drawImage(screen(i),14,11);
    for(const dir of [-1,1]){
      // An iron briar climbing the shoulder.
      for(let j=0;j<89;j++){
        const a=j*.019+.25,x=cx+dir*(75*sin(a)+1),y=78+72*cos(a);
        plot(x-dir,y,'#0b0913',3,2);plot(x,y-1,j%7?'#995d3f':'#ebbb7e');
        if(j%8===1)for(let k=0;k<8;k++){
          plot(x+dir*round(k*.75),y-k,'#9b653d',2);
          plot(x+dir*round(k*.75),y-1-k,'#16111b')
        }
      }
    }
    for(let j=0;j<1500;j++){
      const x=rng()*176,y=159-rng()*rng()*29;
      plot(x,y,'#0a0913',1+floor(rng()*6))
    }
    return c
  }
  function portrait(i,x,y,w){
    const pic=plates[i]||(plates[i]=plate(i));
    Cut.print(pic,x,y,w,w*164/176)
  }
  return {portrait}
})();
