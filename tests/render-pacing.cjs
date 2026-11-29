// Run from repository root: node tests/render-pacing.cjs
const fs=require('node:fs'),assert=require('node:assert/strict');
const c=fs.readFileSync('index.html','utf8');let count=0;
const check=x=>{assert(x);count++};
function section(a,b){const i=c.indexOf(a),j=c.indexOf(b,i+a.length);assert(i>=0&&j>i);return c.slice(i,j)}
new Function('check',section('function renderFrameDeadline(', 'let hudElapsed=')+`
for(const hz of [30,60,75,90,120,144,240]){
 let deadline=NaN,frames=0;
 for(let i=0;i<hz*10;i++){const now=i*1000/hz;const due=renderFrameDeadline(now,deadline);if(due!==null){check(due>now);deadline=due;frames++}}
 check(Math.abs(frames-Math.min(hz,60)*10)<=2);
}
check(renderFrameDeadline(5,16.667)===null);check(renderFrameDeadline(5,16.667,true)>5);check(renderFrameDeadline(2000,20)>2000);check(renderFrameDeadline(0,2000)>0);
`)(check);
new Function('check',section('function paintLowHpFrame(', 'function draw(){')+`
let rects=[],depth=0,stops=[],grad=[];
const g={save(){depth++},restore(){depth--},fillRect(...q){rects.push(q)},createRadialGradient(...q){grad=q;return {addColorStop:(offset,col)=>stops.push([offset,Number(col.split(',').pop().slice(0,-1))])}}};
const v={x:40,y:50,w:480,h:270};
paintLowHpFrame(g,.3,v,false);paintLowHpFrame(g,.6,v,true);paintLowHpFrame(g,NaN,v,true);check(rects.length===0);
for(const hp of [0,.1,.3,.54]){rects=[];stops=[];paintLowHpFrame(g,hp,v,true);check(rects.length===1&&depth===0);check(rects[0].join(',')===[v.x,v.y,v.w,v.h].join(','));check(grad[0]===280&&grad[1]===185&&grad[2]>0&&grad[5]>grad[2]);check(stops.length===3&&stops[0][0]===0&&stops[2][0]===1&&stops[0][1]<=.155000001&&stops[2][1]<=.750000001&&stops[2][1]>stops[0][1]);}
`)(check);
const draw=section('function draw(){','function drawRemoteArrow(){');check(draw.indexOf('paintLowHpFrame(')<draw.indexOf('paintHazardReadability('));check(draw.indexOf('drawEnemy(a)')<draw.indexOf('paintLowHpFrame('));check(c.includes('if(state===\'menu\'){if(changed)drawRemoteArrow()'));check(c.includes('const step=1/60;'));
console.log('Render pacing: '+count+' assertions passed; simulated display rates, low-HP gradient bounds and draw order.');
