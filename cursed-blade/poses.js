/* Cursed Blade. Discrete poses in actor space. Origin is the ground under the hips.
   The same exposure sheet drives combat, the in-game viewer and PNG export. */
const Poses=(()=>{
  'use strict';
  const clips={
    idle:  ['Стойка',  10,1.6],
    walk:  ['Шаг',    12,.78],
    run:   ['Бег',     12,.50],
    slash: ['Рубящий', 10,.32,4],
    lift:  ['Обратный',10,.32,4],
    crush: ['Сверху',  12,.40,5],
    dash:  ['Рывок',    8,.215],
    skill: ['Умение',  10,.45,4],
    hurt:  ['Ранение',  6,.21],
    fall:  ['Падение', 12,.62],
    claim: ['Подъём',  10,.52]
  };
  const names=Object.keys(clips),count=names.reduce((n,k)=>n+clips[k][1],0);
  const hits=['slash','lift','crush'];
  const stride={walk:62,run:106};
  const height=[89,101,96,98,105,95,111,125,94];
  const {min,max,sin,cos,PI}=Math,rad=PI/180,clamp=x=>max(0,min(1,x)),mix=(a,b,t)=>a+(b-a)*t;
  function exposure(name,phase){
    return Math.min(clips[name][1]-1,Math.floor(clamp(phase)*clips[name][1]+1e-8))
  }
  // [frame, pelvis X, compression Y, torso angle, sword hand X/Y, sword angle,
  //  off hand X/Y, forward step, shoulder turn]. Time is deliberately uneven.
  const key={
    slash:[
      [0,0,0,0,6,-41,-50,21,-48,0,0],
      [1,-3,2,-5,-5,-49,-82,20,-54,-2,-3],
      [2,-6,5,-12,-15,-64,-122,15,-58,-3,-5],
      [3,-4,4,-9,2,-79,-111,12,-60,2,-2],
      [4,7,3,14,39,-60,-5,2,-53,11,11],
      [5,10,7,23,39,-37,38,-3,-48,11,12],
      [6,8,7,20,28,-33,55,0,-45,10,9],
      [7,5,4,12,17,-32,23,10,-43,7,6],
      [9,0,0,0,6,-41,-50,21,-48,0,0]],
    lift:[
      [0,0,0,0,6,-41,-50,21,-48,0,0],
      [1,-2,4,9,-2,-32,6,26,-54,-1,-1],
      [2,-6,8,17,-12,-29,66,23,-60,-3,-4],
      [3,-2,9,20,8,-25,54,24,-57,0,-1],
      [4,7,4,18,40,-45,2,6,-43,9,11],
      [5,10,-2,5,40,-76,-54,-2,-56,11,13],
      [6,7,-2,-4,28,-84,-87,0,-56,10,10],
      [7,4,-1,-6,19,-72,-86,10,-54,7,6],
      [9,0,0,0,6,-41,-50,21,-48,0,0]],
    crush:[
      [0,0,0,0,6,-41,-50,21,-48,0,0],
      [1,-3,3,-4,11,-66,-69,17,-61,-3,0],
      [2,-5,3,-13,4,-86,-124,9,-81,-5,-2],
      [3,-6,2,-17,-7,-93,-161,-1,-88,-6,-2],
      [4,-2,-2,-9,6,-98,-124,11,-94,3,4],
      [5,9,5,25,42,-55,0,37,-54,13,10],
      [6,12,12,43,35,-22,19,30,-25,13,11],
      [7,11,12,42,34,-21,18,29,-23,13,10],
      [8,8,10,34,26,-24,18,21,-26,12,7],
      [9,4,6,19,17,-31,-8,17,-32,7,5],
      [11,0,0,0,6,-41,-50,21,-48,0,0]],
    dash:[
      [0,-5,8,21,-13,-29,34,23,-57,1,1],
      [1,1,11,39,-21,-31,159,38,-55,7,1],
      [2,3,8,47,-21,-43,177,44,-59,9,-3],
      [4,4,7,46,-18,-49,188,42,-61,9,-3],
      [5,6,10,35,-11,-38,168,34,-44,10,1],
      [6,4,9,26,1,-29,48,27,-44,8,3],
      [7,0,2,7,8,-37,-41,21,-49,1,0]],
    hurt:[
      [0,-5,3,-12,7,-50,-29,23,-56,-1,-2],
      [1,-9,6,-23,-7,-56,-14,18,-65,-3,-5],
      [2,-10,8,-23,-14,-47,13,13,-59,-4,-6],
      [3,-7,7,-13,-8,-38,13,17,-48,-3,-3],
      [5,0,0,0,6,-41,-50,21,-48,0,0]],
    fall:[
      [0,0,1,-5,6,-40,-41,21,-48,0,0],
      [1,-5,2,-19,-10,-52,-12,25,-61,-2,-3],
      [3,-11,11,-22,-19,-39,19,12,-58,0,-4],
      [4,-12,19,-17,-24,-23,16,12,-43,1,-3],
      [5,-11,26,-26,-20,-12,6,7,-32,3,0],
      [7,-7,31,-55,-17,-8,2,2,-17,9,1],
      [8,-5,35,-81,-13,-7,3,5,-10,13,2],
      [9,-4,34,-73,-12,-10,4,5,-14,15,2],
      [11,-4,36,-82,-11,-6,2,7,-9,17,2]],
    claim:[
      [0,-4,21,39,13,-8,-5,8,-14,2,0],
      [2,0,23,47,19,-6,-5,11,-12,4,4],
      [3,0,17,34,21,-18,-19,15,-22,4,5],
      [5,-3,6,9,19,-53,-73,14,-49,3,5],
      [6,-4,1,-7,16,-66,-88,12,-61,1,3],
      [7,-3,-1,-7,15,-66,-88,12,-60,1,3],
      [9,0,0,0,6,-41,-50,21,-48,0,0]]
  };
  const skillHands=[
    [14,8,22,25,-39,19,49,-61], // knives
    [6,7,18,17,-52,-72,42,-57], // shield
    [0,1,-6,0,-74,0,42,-71], // string and riser
    [-3,1,-8,0,-76,-84,34,-80],
    [3,-2,-11,-27,-81,-119,31,-86],
    [0,-5,-9,-18,-63,-158,38,-56],
    [0,-1,-8,12,-94,-91,30,-84],
    [8,3,15,41,-60,-12,6,-69],
    [11,9,34,40,-43,1,-6,-54]
  ];
  // The rogue carries his sword behind his shoulder through the slide.
  // Continuous rotation avoids flipping the point on entry and recovery.
  const rogueDash=[
    [0,-5,9,24,-6,-37,-59,18,-57,-1,0],
    [1,-2,12,35,-14,-44,-118,29,-56,2,2],
    [2,2,9,47,-21,-48,-161,38,-60,5,4],
    [3,5,6,51,-19,-48,-174,47,-64,8,7],
    [4,7,8,49,-18,-49,-181,44,-59,11,7],
    [5,7,13,38,-21,-41,-154,35,-47,14,4],
    [6,4,9,23,-12,-43,-98,26,-42,10,1],
    [7,0,3,7,1,-45,-52,21,-48,3,0]
  ];
  function skillKeys(k){
    const x=skillHands[k];
    return [key.slash[0],[1,-3,4,6,7,-42,-23,10,-49,-1,1],
      [2,-4,9,13,7,-32,-5,12,-43,0,1],[4,...x,7,6],[5,...x,7,6],
      [7,x[0]*.45,3,x[2]*.5,mix(x[3],6,.6),mix(x[4],-41,.6),mix(x[5],-50,.5),20,-52,3,2],key.slash.at(-1)]
  }
  function sample(keys,i){
    let hi=1;
    while(hi<keys.length-1&&keys[hi][0]<i)hi++;
    const a=keys[hi-1],b=keys[hi],t=clamp((i-a[0])/(b[0]-a[0]));
    return a.slice(1).map((v,j)=>mix(v,b[j+1],t))
  }
  function step(phase,run){
    const stance=run?.385:.535,cycle=run?stride.run:stride.walk;
    const reach=cycle*stance*.5;
    if(phase<=stance){
      const t=phase/stance;
      return [reach-cycle*phase,0,-12*clamp(1-5*t)+18*clamp(5*t-4)]
    }
    const t=(phase-stance)/(1-stance),s=sin(t*PI);
    return [-reach*cos(PI*t)-(run?7:3)*sin(2*PI*t),-(run?20:11)*s*(1+.18*cos(t*PI)),
      mix(18,-12,t)+(run?59:37)*s*cos(t*2.31)]
  }
  function pose(k,name,i,back=false,vertical=false){
    const n=clips[name][1],u=i/n,t=u*PI*2,breath=sin(t);
    const heavy=[1,4,6,7].includes(k),ghost=k===5,light=[0,2,8].includes(k);
    let hip=0,drop=0,tilt=0,turn=0,lunge=0,arm=[6,-41],blade=-50,off=[21,-48];
    let near=[-14,-6,0],far=[13,-9,0],stream=.12,wave=t,head=0;
    if(name==='idle'){
      const b=breath*(heavy?1:1.55);
      drop=-b*.62;hip=cos(t)*1.1;tilt=cos(t)*1.6+(light?4:0);head=-2*cos(t-.65);
      const guard=[-14,-9,4,-5,9,10,-10,-15,2][k];
      arm=[6+b*.9+guard*.28,-41-b+guard*.24];off=[21-b,-48-b*.75+guard*.2];
      blade+=sin(t-.75)*5-guard;tilt+=k===4?6:k===7?-3:k===8?4:0
    }else if(name==='walk'||name==='run'){
      const run=name==='run',pace=run?1:.6,osc=cos(t-.13),amp=sin(t*2+.15);
      tilt=(run?(heavy?13:19):6)+amp*3;
      drop=(run?1.8:1.2)+(run?3.7:1.9)*amp;
      turn=-osc*pace*4.5;
      arm=[(run?4:5)-osc*pace*19,-40+drop*.68-9*pace*osc*osc+osc*pace*3];
      off=[15+osc*pace*17,-45+drop*.66-10*pace*osc*osc-osc*pace*5];
      blade=(run?-19:-41)+osc*pace*19;
      stream=run?.96:.44;head=-amp*2.5;
      const feet=[step(u,run),step((u+.5)%1,run)];
      [near,far]=feet.map(([dx,dy,a],j)=>{
        const lift=vertical?(back?-1:1)*dx*.51:0;
        return [dx*(vertical?.32:1)+(j?1:-1)*(vertical?9:4),dy+lift-(j?9:6),a]
      })
    }else{
      const data=name==='skill'?skillKeys(k):k===0&&name==='dash'?rogueDash:key[name];
      let ax,ay,bx,by;
      [hip,drop,tilt,ax,ay,blade,bx,by,lunge,turn]=sample(data,i);
      arm=[ax,ay];off=[bx,by];
      const p=sin(i*PI/(n-1));
      stream=.16+.55*p;wave=u*4.3;head=-tilt*.3;
      far[0]+=lunge;
      if(name==='dash'){
        near=[-14-19*p,-6-p*11,58*p];far=[14+9*p,-9-11*p,-21*p];stream=1.35*p
      }else if(name==='fall'){
        stream=.2;head=12*p;
        const f=clamp((i-3)/5);
        near=[-14+24*f,-6-4*sin(f*PI),-26*f];far=[13+lunge,-9-8*sin(f*PI),-25*f]
      }else if(name==='claim'){near[0]-=10*(1-u);near[2]=43*(1-u);stream=.5*(1-u)}
      else if(name!=='hurt'){far[1]-=clamp(-lunge*.92);near[2]=lunge*.9}
    }
    if(k===0){
      if(name==='idle'){
        // Relax the wrist after each breath. Keep the weight on the back foot.
        hip-=2;drop+=2;tilt+=4;head-=4;
        arm[1]+=2.3*cos(t-.65);off[0]+=2*sin(t-.7);blade+=7*cos(t-.35)
      }else if(name==='run'||name==='walk'){
        const v=name==='run'?1:.45;
        hip+=sin(2*t-.7)*v;drop+=v*1.6;
        tilt+=v*(3+cos(t-.75)*3);head-=v*(8+3*cos(t-.6));
        arm[0]-=v*6;arm[1]-=v*3*sin(t-.3);
        off[0]+=v*7*cos(t-.22);off[1]-=v*6*cos(t-.6);
        blade+=v*(3+7*sin(t-.48));turn+=2.8*sin(t-.2)*v;
        stream+=.18*v*cos(2*t-.94)
      }else if(name==='dash'){
        const glide=sin(i/(n-1)*PI);
        near=[-14-19*glide,-6-12*glide,48*glide];
        far=[[16,-9,0],[18,-9,-9],[21,-16,-15],[29,-19,-20],[32,-14,-17],
          [28,-9,-4],[23,-9,0],[16,-9,0]][i];
        head=-tilt*.46;stream=[.24,.61,1.14,1.3,1.33,1.12,.84,.42][i]
      }else if(hits.includes(name)){
        const hit=clips[name][3],weight=Math.max(0,1-Math.abs(i-hit-1)/3);
        // Heel lifts behind the forward step. The head leads the blade.
        near[1]-=3.4*weight;near[2]+=22*weight;
        head-=weight*6;turn+=2*weight;
        stream+=.38*weight
      }
    }
    if(ghost&&name!=='fall'&&name!=='claim'){
      const float=6+sin(t-.3)*2.8;
      drop-=float;arm[1]-=float;off[1]-=float;
      near=[-19-stream*7,-10-float,35];far=[5-stream*8,-11-float,18]
    }
    return {hip,drop,tilt:tilt*rad,turn,arm,off,blade:blade*rad,near,far,stream,wave,head:head*rad,back,vertical}
  }
  return {clips,names,count,stride,height,hits,pose,exposure}
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Poses;
