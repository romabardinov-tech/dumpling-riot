const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8');
const read=(from,to)=>{const a=html.indexOf(from),b=html.indexOf(to,a);assert(a>=0&&b>a);return html.slice(a,b);};
const raster=new Function('pw','ph','dpr','coarse','livingQuality',`
const W=480,H=446,clamp=(n,a,b)=>Math.max(a,Math.min(n,b)),window={devicePixelRatio:dpr,matchMedia:()=>({matches:coarse})};
const c={getBoundingClientRect:()=>({width:pw,height:ph})},ctx={setTransform(...a){this.matrix=a;}};
const getBattleRasterLayout=()=>({width:pw,height:ph,h:H}),battleViewAt=h=>({h,y:321}),livingCoarse={matches:coarse};
`+read('function syncBattleRaster(){','function draw(){')+`
const p=syncBattleRaster(),pixels=[c.width,c.height];syncBattleRaster();
return {pixels,p,matrix:ctx.matrix};`);
for(const [w,h,dpr,touch,q,expected] of [
 [360,334.75,2,true,'auto',624],[360,334.75,2,true,'high',720],[360,334.75,2,true,'low',480],
 [402,467,3,true,'auto',720],[0,0,3,true,'auto',480],[1280,720,1,false,'auto',960]
]){
 const r=raster(w,h,dpr,touch,q);assert.equal(r.pixels[0],expected);assert.deepEqual(r.p,{h:446,y:321});
 assert.equal(r.matrix[0]*480,expected);assert.equal(r.matrix[3]*446,r.pixels[1]);
}
const pose=new Function('e','beat','less',`
const hostileBasicEligible=()=>true,hostileBasicState=(e,b)=>b,hostileBasicLook=(e,b,f)=>f;
const hostileBasicS=v=>v*v*(3-2*v),hostileBasicUnit=v=>Math.max(0,Math.min(1,v));
const hostileBasicProfiles={maw:{f:1},butcher:{f:1}},p={a:0,b:0,baseY:0,ax:0,bx:0,ay:0,by:0,heading:-1};
`+read('function hostileBasicPose(','function paintHostileBasicPartFx(')+'return hostileBasicPose(e,0,p,beat,less);');
const tell={kind:'hazard',progress:.98,wind:1,hit:0,back:0};
const strike={kind:'hazard',progress:0,wind:0,hit:1,back:0};
const maw=e=>pose({type:'maw'},e,false);
assert(maw(tell).a<-.37&&maw(tell).b>.29);assert.equal(maw(tell).release,0);
assert(maw(strike).a>=0&&maw(strike).b<=0);assert.equal(maw(strike).release,1);
assert.deepEqual([maw(tell).ax,maw(tell).bx,maw(tell).ay,maw(tell).by],[0,0,0,0]);
assert(pose({type:'butcher'},tell,false).a>.5&&pose({type:'butcher'},strike,false).a<-.55);
assert.equal(pose({type:'maw'},tell,true).a,0);
console.log('Worklight: raster budget and event-gated pose checks passed.');
