/* Frame painter. Rigid costume pieces, posed limbs, overlapping cloth and a
   weapon socket. No per-frame image deformation. One shared rasterizer for
   in-game sheets, the viewer and offline transparent PNG strips. */
const Film=(()=>{
  'use strict';
  const {sin,cos,hypot,sqrt,min,max,PI,atan2,abs}=Math;
  const deg=PI/180,ink='#130f1b',rim='#fff2b7',gold='#ecb356';
  // Waist attachment, texture scale, chest silhouette, helmet and neck joint.
  const bodies=[
    [232,212,.25,'M165 117 L203 77 L292 97 L313 156 L282 167 L291 218 L259 247 L195 231 L173 221 L183 177 Z','M191 45 L197 0 H326 L314 112 L278 151 L209 115 L191 79 Z',244,103],
    [661,214,.245,'M614 88 L627 59 L737 84 L762 108 L728 159 L713 213 L670 244 L581 221 L608 151 Z','M598 34 L613 2 H729 L719 99 L698 110 L625 84 Z',664,83],
    [1056,206,.249,'M982 141 L1035 69 L1117 87 L1145 154 L1114 168 L1102 220 L1060 230 L1004 214 L1016 164 Z','M958 98 L1008 2 L1138 3 L1143 102 L1105 124 L1060 120 L1007 106 Z',1069,98],
    [232,613,.26,'M166 550 L216 467 L282 509 L311 570 L278 571 L269 635 L187 640 L184 569 Z','M140 477 L174 417 H302 L323 492 L303 527 L261 553 L218 531 L172 508 Z',239,513],
    [634,620,.256,'M576 474 L607 428 L677 441 L746 490 L738 553 L711 580 L703 628 L592 648 L565 612 L573 542 L565 516 Z','M610 453 L636 417 H717 L739 505 L725 593 L642 571 L621 510 Z',674,508],
    [1055,612,.26,'M973 534 L1018 470 L1131 502 L1171 550 L1128 557 L1112 626 L1047 650 L1008 601 L1003 548 Z','M994 470 L995 415 H1185 L1173 515 L1128 559 L1078 531 L1032 507 Z',1100,509],
    [228,1049,.242,'M195 936 L236 881 L287 933 L327 997 L303 1008 L289 1043 L239 1084 L157 1061 L177 1005 Z','M202 868 L227 836 H343 L339 937 L317 959 L263 949 L208 918 Z',255,924],
    [650,1041,.242,'M576 923 L646 860 L725 915 L757 980 L719 988 L718 1051 L637 1093 L575 1048 L599 965 Z','M608 858 L624 820 H744 L725 951 L697 965 L656 938 L610 928 Z',674,925],
    [1059,1057,.242,'M988 977 L1034 877 L1140 936 L1112 1003 L1092 1071 L1036 1081 L984 1053 L1013 996 Z','M973 908 L1016 831 H1171 L1178 981 L1107 957 L1084 974 L1023 928 Z',1083,938]
  ];
  const pads=[
    [173,140,'M126 162 L169 113 L199 111 L219 120 L211 145 L177 165 L168 156 L142 174 Z'],
    [561,106,'M497 119 L527 68 L582 47 L622 79 L621 138 L590 143 L562 129 L518 133 Z'],
    [1004,144,'M943 163 L983 116 L1025 115 L1055 140 L1025 167 L1004 155 L991 170 Z'],
    [164,549,'M106 564 L153 528 L181 512 L218 523 L200 573 L171 557 L158 566 L145 548 Z'],
    [555,495,'M490 458 L532 471 L534 419 L578 457 L610 443 L613 483 L633 512 L605 543 L568 530 L534 532 L496 511 L515 490 Z'],
    [1011,550,'M962 553 L999 513 L1042 496 L1063 518 L1052 543 L1013 554 L984 574 Z'],
    [158,958,'M107 976 L132 942 L178 909 L213 922 L236 957 L207 990 L181 981 L149 974 Z'],
    [562,919,'M489 885 L547 889 L541 851 L598 892 L638 933 L648 959 L610 947 L563 972 L526 951 L485 965 L513 930 Z'],
    [993,951,'M912 949 L963 906 L985 928 L1041 918 L1072 953 L1009 978 L968 997 L972 975 L940 985 L955 957 Z']
  ];
  const backs=[
    [12,25,389,380,236],[432,23,392,390,675],[845,29,387,380,1064],
    [16,433,390,378,243],[421,437,403,380,661],[839,434,399,385,1086],
    [6,839,411,402,245],[419,832,410,413,667],[835,848,410,398,1071]
  ];
  // leather/metal ramp, secondary trim, cape shadow/mid/shine, magic tint
  const colors=[
    ['#261d29','#604035','#a7754a','#c8ae81','#541128','#ac2824','#ec6947','#ff704c'],
    ['#312842','#777791','#d1d6e0','#ffd278','#14153f','#243f96','#548df7','#87caff'],
    ['#241728','#673927','#af7849','#e4c374','#143328','#356738','#a5b84b','#adf394'],
    ['#302338','#66417f','#ac80d9','#f8c460','#200e39','#672e8f','#bb64da','#e196ff'],
    ['#38222b','#a35234','#f2a66c','#edbd74','#1e1522','#392b33','#776176','#ff8a43'],
    ['#183644','#5f9294','#cff9ed','#9cd1cd','#122337','#287281','#7be4e4','#92fafa'],
    ['#66505c','#cdb78c','#fffcee','#f6cd69','#755441','#e6c688','#fff7dc','#ffd66b'],
    ['#1e1422','#544050','#be855b','#f8be5b','#40091c','#902030','#e5524b','#ff4b57'],
    ['#201828','#443240','#936043','#d7b884','#111220','#242143','#585079','#50efed']
  ];
  const width=[1,1.22,.92,.97,1.36,.74,1.18,1.24,.96];
  function skeleton(a,b,L,l,side){
    const dx=b[0]-a[0],dy=b[1]-a[1],d=max(.001,hypot(dx,dy));
    const u=d>L+l?d*L/(L+l):(L*L-l*l+d*d)/(2*d);
    const v=sqrt(max(0,L*L-u*u))*side;
    return [a[0]+(dx*u-dy*v)/d,a[1]+(dy*u+dx*v)/d]
  }
  function draw(g,art,k,name,i,options={}){
    const {back=false,vertical=false,enemy=false,aim=0}=options;
    const c=colors[k],p=Poses.pose(k,name,i,back,vertical),b=bodies[k],heavy=[1,6,7].includes(k),bulk=width[k];
    const hit=Poses.clips[name][3],tau=i/(Poses.clips[name][1]-1),t=p.wave;
    const rel=(x,y)=>[p.hip+x*cos(p.tilt)-y*sin(p.tilt),-46+p.drop+x*sin(p.tilt)+y*cos(p.tilt)];
    const spot=(xy,rot,paint,sx=1,sy=sx)=>{
      g.save();g.translate(...xy);g.rotate(rot);g.scale(sx,sy);paint();g.restore()
    };
    const grad=(x,y,a,b,...colors)=>{
      const v=g.createLinearGradient(x,y,a,b);
      colors.forEach((c,j)=>v.addColorStop(j/(colors.length-1),c));return v
    };
    const path=(d,fill,edge=ink,weight=1)=>{
      const q=typeof d==='string'?new Path2D(d):d;
      if(fill){g.fillStyle=fill;g.fill(q)}
      if(edge){g.strokeStyle=edge;g.lineWidth=weight;g.stroke(q)}
    };
    const poly=(a,fill,edge,weight)=>path('M'+a.map(v=>v.join(' ')).join('L')+'Z',fill,edge,weight);
    const line=(x,y,X,Y,col,w=1)=>path('M'+x+' '+y+' L'+X+' '+Y,null,col,w);
    const oval=(x,y,r,s,fill,edge=ink,w=1)=>{
      const a=new Path2D();a.ellipse(x,y,r,s,0,0,PI*2);path(a,fill,edge,w)
    };
    const gem=(x,y,r,a=c[3])=>poly([[x,y-r],[x+r*.75,y],[x,y+r],[x-r*.75,y]],a,ink,.5);
    function stamp(x,y,d,s){
      g.save();g.scale(s,s);g.translate(-x,-y);
      const q=new Path2D(d);g.clip(q);
      g.drawImage(art.cast,0,0);g.restore()
    }
    const fabrics=[
      [123,195,36,47,146,340,43,35],[517,183,48,53,537,320,61,44],
      [973,200,25,40,979,328,42,38],[127,606,38,33,136,738,38,41],
      [510,610,44,40,525,741,50,43],[957,596,36,52,989,710,48,50],
      [115,1025,54,49,126,1135,60,46],[555,1025,32,55,572,1158,44,38],
      [966,1033,35,34,991,1161,37,44]
    ];
    function segment(a,b,w0,w1,kind,dark){
      const d=hypot(a[0]-b[0],a[1]-b[1]),rot=atan2(b[1]-a[1],b[0]-a[0])-PI/2;
      if(d<.1)return;
      spot(a,rot,()=>{
        const skin=k===4&&kind==='arm',metal=heavy||k===5;
        const tint=skin?['#713831','#cb6944','#fbb67c','#953c29']:
          [c[0],c[1],c[2],c[1],c[0]];
        const shell=[[-w0,0],[-w0*.94,d*.33],[-w1,d],[w1,d],[w0*.95,d*.36],[w0,0],[0,-w0*.51]];
        poly(shell,grad(-w0,0,w0,0,...tint));
        const panel=(start,end,light)=>{
          const w=w0+(w1-w0)*start,h=w0+(w1-w0)*end,y=d*start;
          const yy=end*d;
          poly([[-w,y],[0,y+1.6],[w,y],[h,yy],[0,yy+1.2],[-h,yy]],
           light?grad(-w,y,w,y,c[0],c[3],rim,c[3],c[1]):grad(-w,y,w,y,c[0],c[1],c[2],c[1],c[0]),ink,.72);
          path('M'+(-w*.8)+' '+y+' L0 '+(y+1.2)+' L'+(w*.82)+' '+y,null,light?rim:c[2],.54)
        };
        if(kind==='bracer'||kind==='shin'){
          if(k===5){
            panel(.01,.17,false);panel(.78,.97,false);
            line(-w0*.12,d*.28,-w1*.12,d*.74,ink,1.1)
          }else{
            panel(.03,.46,false);panel(.31,.77,false);
            panel(.65,.94,metal);panel(.08,.205,true);
            gem(-w0*.27,d*.51,.98)
          }
        }else if(!skin){
          if(metal){panel(.12,.58,false);panel(.41,.84,false);panel(.35,.47,true)}
          else{panel(.2,.44,false);panel(.34,.44,true);line(-w0*.5,d*.65,w1*.61,d*.74,c[0],1.2)}
        }else path('M-7 6 L-2 10 L3 6 L8 9 M-7 10 L-3 14 L3 11',null,'#483750',1.8);
        const m=fabrics[k],f=kind==='bracer'?0:4;
        if(!skin){
          g.save();g.clip(new Path2D('M'+shell.map(v=>v.join(' ')).join('L')+'Z'));
          g.globalAlpha=metal?.52:.6;
          g.drawImage(art.cast,m[f],m[f+1],m[f+2],m[f+3],-w0,-w0*.45,w0*2,d+w0*.45);
          g.restore()
        }
        if(dark)poly(shell,'#120d2659',null)
      })
    }
    function shoe(pos,dark){
      spot(pos,pos[2]*deg,()=>{
        const leather=grad(0,-5,1,6,c[0],c[1],c[2],c[1],c[0]);
        path('M-5 -3 L3 -3 Q5 0 11 1 L13 3 L12 5 Q6 7 -6 5 Z',leather,ink,1.15);
        path('M-5 4 Q5 6 12 4 L12 5 Q3 7 -5 5 Z',c[0],ink,.6);
        path('M4 0 L6 4 M7 1 L9 4',null,ink,.74);
        line(-4,.2,3,-.6,c[3],.95);
        if(dark)path('M-5 -3 L3 -3 Q5 0 11 1 L13 4 Q6 7 -6 5 Z','#19112561',null)
      },bulk,1)
    }
    function leg(j){
      const farther=j>0;
      const hip=[p.hip+j*5.7*bulk,-43+p.drop+(farther?-2:0)];
      const foot=(farther?p.far:p.near).slice();
      const knee=skeleton(hip,foot,21.5,20.8,-1);
      const f=bulk*(farther?.92:1);
      segment(hip,knee,8.5*f,5.9*f,'thigh',farther);
      shoe(foot,farther);segment(knee,foot,6*f,4.2*f,'shin',farther);
      spot(knee,atan2(knee[0]-foot[0],foot[1]-knee[1])*.64,()=>{
        path('M-6 -4 L3 -7 L7 -3 L5 3 L0 6 L-5 3 Z',grad(-6,-4,6,2,c[0],c[1],c[2],c[1]));
        path('M-5 -4 L3 -6 L6 -3 M-4 3 L0 5 L5 2',null,c[3],.92);
        if(heavy)gem(1,-1,2.1);
        if(farther)path('M-6 -4 L3 -7 L7 -3 L5 3 L0 6 L-5 3Z','#110c254e',null)
      },f,1)
    }
    function hem(){
      const long=[1,3,5,6,7].includes(k),dy=long?(k===3||k===5?34:25):14;
      const wave=sin(t+.4)*2;
      spot([p.hip,-46+p.drop],name==='fall'?-tau*1.35:p.tilt*.33,()=>{
        const w=14*bulk,dx=-p.stream*8+wave;
        poly([[-w,-3],[w,-3],[w+3,14],[dx+10,dy-4],[dx+5,dy+2],[dx-2,dy-4],[dx-14,dy],[dx-w-6,dy+3],[-w-3,9]],
          grad(-w,2,w,12,c[0],c[4],c[5],c[1]),ink,1.1);
        for(let j=0;j<3;j++){
          const x=(j-1)*w*.73,mid=x+dx;
          poly([[x-5,-2],[x+5,-1],[mid+7,dy-3-j],[mid,dy+1-j],[mid-6,dy-4]],
            grad(x-7,1,x+6,10,c[0],j===1?c[5]:c[1],c[0]),ink,.8);
          line(x+3,2,mid+4,dy-4,c[3],.73);
          if(j===1&&long)gem(mid,dy-8,3.8)
        }
      });
    }
    // Each scarf tail has a separate drag curve. Draw its two folds between
    // articulated points rather than duplicating the whole cape.
    function scarf(){
      const pin=rel(-4,-26),run=name==='run',dash=name==='dash';
      const pull=min(1.35,p.stream),fall=name==='fall'?tau:0;
      for(let j=1;j>=0;j--){
        const top=[],bottom=[],crease=[],length=(j?44:54)+(run?8:dash?12:0);
        let x=pin[0],y=pin[1]+j*4;
        const phase=t-.9*j,base=.71+.24*j-pull*.72+p.tilt*.18-(dash?.21:0);
        for(let l=0;l<=10;l++){
          const u=l/10;
          const ang=base+.27*sin((run?2:1)*phase-5*u)+.25*sin(8*u-1.6*phase)*u-.24*u
            +(dash?.11*cos(phase-3*u):0)+fall*.24;
          const r=(j?3.5:5.4)*(1-u*.58)*(l===10?.06:1)+.26;
          const yy=min(y,-4-r),dy=cos(ang)*r,dx=sin(ang)*r;
          top.push([x-dx,yy-dy]);bottom.push([x+dx,yy+dy]);crease.push([x,yy+.56*sin(u*7-t)]);
          x-=cos(ang)*length*.1;y+=sin(ang)*length*.1
        }
        poly([...top,...bottom.slice().reverse()],j?'#81162d':'#c92d2e',ink,1.2);
        poly([...crease,...bottom.slice().reverse()],j?'#541628':'#81182a',null);
        for(let m=1;m<9;m++){
          if(m===5)continue;
          line(...top[m],...top[m+1],j?'#b93232':'#ff7651',.84)
        }
      }
    }
    function cape(){
      if(k===0){scarf();return}
      // Each cloth or wing turns from its own shoulder pin. Drag peaks after the strike.
      const cloth=[
        [7,15,388,390,348,64,.130],[397,14,424,390,754,58,.156],
        [844,10,398,399,1171,70,.148],[4,426,404,399,339,466,.153],
        [410,425,411,395,764,465,.121],[834,421,414,399,1171,473,.156],
        [4,829,380,419,337,863,.159],[387,829,428,419,751,865,.153],
        [816,830,430,418,1186,868,.147]
      ];
      const [x,y,w,h,px,py,sz]=cloth[k];
      const wing=k===6;
      const a=rel(wing?-11:-6,-22);
      const drag=name==='fall'?tau*.85:p.stream*(wing?.43:.56);
      const resting=k===1?-.22:wing?-.05:k===8?-.2:-.12;
      const pitch=resting+drag+sin(t-.67)*.098-p.tilt*.22;
      const flap=(r,q=1)=>spot(a,r,()=>g.drawImage(art.capes,x,y,w,h,(x-px)*sz,(y-py)*sz,w*sz,h*sz),q);
      if(wing)flap(pitch+.31+cos(t)*.12,.89);
      if(k===5||k===7||k===8)flap(pitch-.24+.08*sin(t+1.6),.83);
      flap(pitch)
    }
    function torso(){
      const src=backs[k];
      const chest=rel(0,0);
      spot(chest,p.tilt,()=>{
        const w=bulk*14;
        path('M-'+w+' -22 Q0 -29 '+w+' -21 L'+(w-2)+' 3 L-'+(w-3)+' 4 Z',grad(-w,-20,w,0,c[0],c[1],c[0]));
        if(!back){
          stamp(b[0],b[1],b[3],b[2]);
          const neck=[(b[5]-b[0])*b[2],(b[6]-b[1])*b[2]];
          spot(neck,p.head,()=>stamp(b[5],b[6],b[4],b[2]))
        }else{
          const [sx,sy,sw,sh,center]=src,s=(k===7?56:53)/sh;
          g.drawImage(art.backs,sx,sy,sw,sh,(sx-center)*s+6,3-sh*s,sw*s,sh*s)
        }
        if(k!==5&&!back){
          path('M-'+w+' -4 Q1 -1 '+w+' -4 L'+w+' 0 Q0 4 -'+w+' 0 Z','#38212a',ink,.8);
          path('M1 -3 L9 -4 L9 1 L1 2 Z','#553636',c[3],1.05);line(7,-1,10,-1,rim,.8);
          gem(-w*.57,-1,1.1);gem(-w*.2,-.4,1.1)
        }
      })
    }
    const near=rel(-11*bulk+p.turn,-19.5),far=rel(10*bulk-p.turn*.3,-20);
    const grip=p.arm.slice(),free=p.off.slice();
    const isSwing=Poses.hits.includes(name);
    let angle=p.blade;
    if(isSwing){
      const blend=min(1,max(0,1-abs(i-hit)/3));
      angle+=aim*blend;
      grip[1]+=sin(aim)*13*blend;grip[0]-=abs(sin(aim))*7*blend
    }
    function arm(origin,hand,dark){
      let dir=1;
      if(name==='crush'&&dark&&i<6)dir=-1;
      if(hand[0]<origin[0]-5&&hand[1]<origin[1]+4)dir=-1;
      if(name==='fall')dir=dark?1:-1;
      const elbow=skeleton(origin,hand,17.4*max(1,bulk*.87),18.6*max(1,bulk*.86),dir);
      if(hand[1]<origin[1]+8&&hand[0]<origin[0]+2&&name!=='crush'){
        elbow[0]=(hand[0]+origin[0])*.5-10;
        elbow[1]=(hand[1]+origin[1])*.5+7
      }
      // The far arm rotates into the picture plane, with its elbow under the shoulder.
      if(dark&&name!=='fall'&&name!=='crush'){
        elbow[0]=origin[0]*.63+hand[0]*.37-2;
        elbow[1]=max(elbow[1],origin[1]+12)
      }
      elbow[1]=min(-8,elbow[1]);
      const sz=bulk*(dark?.86:1);
      segment(origin,elbow,6.6*sz,4.4*sz,'arm',dark);
      oval(elbow[0],elbow[1],5.25*sz,5,c[1]);
      segment(elbow,hand,6.2*sz,4.3*sz,'bracer',dark);
      const rot=atan2(origin[0]-elbow[0],elbow[1]-origin[1])*.32;
      spot(origin,rot,()=>{
        if(dark){
          path('M-9 -5 Q-2 -15 7 -7 L10 3 L2 2 L-5 5Z',grad(-7,-5,9,0,c[0],c[1],c[2]));
          path('M-5 4 L3 1 L10 3',null,c[3],1.5)
        }else{
          oval(0,0,8*bulk,7,c[0]);
          const [x,y,d]=pads[k];stamp(x,y,d,b[2]*1.05)
        }
      })
    }
    function fist(hand,rot=.1,dark=false){
      spot(hand,rot,()=>{
        const skin=k===4;
        const tint=skin?['#853b30','#d5784c','#ffc488']:[c[0],c[1],c[2]];
        path('M-6 0 L-4 -5 L1 -6 L5 -4 L6 2 L3 5 L-3 5 Z',grad(-5,5,2,-6,...tint),ink,1.1);
        for(let j=0;j<3;j++){
          const x=j*2.57-3;
          path('M'+x+' 0 l2 -.4 .2 3 -2 1 Z',dark?c[0]:tint[j===1?2:1],ink,.52)
        }
        path('M1 -3 Q6 -5 5 1 L2 2 L0 0 Z',tint[1],ink,.63)
      },bulk*.83)
    }
    function sword(){
      const heat=enemy?'#78aaca':'#e62f3f',hue=enemy?'#f4fcff':'#fff3c7';
      const along=grad(9,0,64,0,'#2c1631',heat,hue);
      const ax=k===4&&enemy&&name!=='claim';
      spot(grip,angle,()=>{
        line(-13,0,11,0,ink,5.8);line(-13,0,11,0,'#a7673c',3.3);
        for(let v=-10;v<8;v+=3)line(v,-1.7,v+1,1.6,'#39212a',1.25);
        if(ax){
          line(6,0,57,0,ink,5.6);line(6,0,57,0,'#ae7451',3);
          path('M39 -3 Q52 -12 43 -22 Q71 -15 58 0 Q71 15 43 22 Q52 11 39 3Z',grad(41,1,63,0,'#523349','#bc8c5c','#fff0ce'),ink,1.3);
          gem(53,0,6,'#ff4242');return
        }
        path('M8 -3 L15 -5 L22 -4 L47 -3 L60 0 L47 3 L20 4 L15 5 L8 3Z',grad(11,-5,11,5,hue,'#9b9098','#624257','#f4e3d3',hue),ink,1.45);
        path('M10 0 L16 -3 L47 -1.5 L57 0 L42 1.8 L17 2.7 Z',along,null);
        path('M14 -4 L47 -2.7 L58 0 M13 4 L43 3',null,hue,.95);
        path('M6 -2 Q11 -8 3 -14 L11 -11 L15 -5 L21 -3 L15 0 L21 3 L15 5 L11 11 L3 14 Q11 8 6 2Z',grad(7,-11,11,12,'#8e492f','#fffda8','#b4733d','#fff3ab','#874732'),ink,1.05);
        gem(11,0,4.1,heat);gem(11,-1,1.5,hue);gem(-13,0,3.8,gold);
        line(24,0,39,0,hue,.82)
      },enemy?.89:1)
    }
    function accessory(){
      const use=name==='skill',bow=k===2&&(use||enemy),staff=[3,5].includes(k)&&enemy;
      if(name==='fall'&&i>1||name==='claim'&&i<2)return;
      if(bow){
        spot(free,use?aim:0,()=>{
          path('M-9 -34 Q-12 -26 0 -20 Q13 -10 1 0 Q13 10 0 20 Q-12 26 -9 34',null,ink,5.5);
          path('M-9 -34 Q-12 -26 0 -20 Q13 -10 1 0 Q13 10 0 20 Q-12 26 -9 34',null,'#deb575',2.55);
          const depth=use&&i<5?-36:-15;
          path('M-9 -34 L'+depth+' 0 L-9 34',null,'#f1deb1',.88);
          if(!use||i<5){
            line(depth,0,15,0,ink,2.4);line(depth,0,15,0,'#ffffcd',1.1);
            poly([[15,-3],[22,0],[15,3]],'#ddfbce',ink,.66)
          }
        })
      }else if(staff){
        spot(grip,.12+p.tilt*.33,()=>{
          line(0,31,0,-34,ink,5);line(0,31,0,-34,c[3],2.2);
          path('M0 -27 L-8 -37 L0 -49 L8 -37Z',c[4],gold,1.4);
          gem(0,-37,6.5,c[7]);gem(0,-39,2.6,'#fff')
        })
      }else sword();
      if(use&&i>1&&i<9&&![1,2].includes(k)){
        const hue=c[7],r=sin(tau*PI)*11;
        const light=g.createRadialGradient(...free,0,...free,r*2.2);
        light.addColorStop(0,hue);light.addColorStop(.33,hue+'aa');light.addColorStop(1,hue+'00');
        oval(...free,r*2.2,r*2.2,light,null);
        if(k===0){
          for(let a=-1;a<=1;a++)spot(free,a*.42,()=>{
            poly([[0,-1],[9,-3],[20,0],[9,2],[0,1]],grad(0,-2,0,2,'#d7f0ff','#ffe799','#c54824'));
          })
        }else spot(free,t,()=>{
          for(let j=0;j<4;j++){g.rotate(PI*.5);gem(0,r*1.36,2.4,hue)}
          oval(0,0,r*.82,r*.82,null,'#fff0c8',.8);
          gem(0,0,r*.73,'#fffadd')
        })
      }
      if(k===1&&use){
        spot(free,-.13,()=>{
          path('M0 -22 L19 -15 L16 6 Q15 15 0 25 Q-15 15 -16 6 L-19 -15 Z',grad(-18,-10,17,7,'#2e2142','#7799bd','#26366b'),ink,2.2);
          path('M0 -20 L16 -13 L13 5 Q12 14 0 21 Q-12 14 -13 5 L-16 -13Z',null,c[3],2);
          gem(0,-2,13,c[3]);gem(0,-2,7,c[5]);gem(0,-2,3,rim)
        })
      }
    }
    g.save();if(name==='fall'){g.beginPath();g.rect(-121,-150,242,154);g.clip()}
    g.lineJoin='round';g.lineCap='round';
    cape();leg(1);leg(-1);hem();
    arm(far,free,true);fist(free,.22,true);
    if(back){arm(near,grip,false);accessory();fist(grip,angle*.35);torso()}
    else{torso();arm(near,grip,false);accessory();fist(grip,angle*.35)}
    g.restore()
  }
  return {draw,colors}
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Film;
