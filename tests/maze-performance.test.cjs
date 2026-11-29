// V76.3: compare optimized routines against original algorithms.
const fs=require('node:fs'),assert=require('node:assert/strict'),c=fs.readFileSync('index.html','utf8');
const cut=(a,b)=>{const i=c.indexOf(a),j=c.indexOf(b,i+a.length);assert(i>=0&&j>i);return c.slice(i,j)};
let count=0;const check=(x,m)=>{assert.ok(x,m);count++};
const blockedQueries=new Function('check',cut('const mazeCols=','// V75.51 — Corridor Hunters')+`
let seed=763;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
function oldPoint(x,y,r=0){if(!Number.isFinite(x)||!Number.isFinite(y))return false;for(let cy=Math.floor((y-r)/32);cy<=Math.floor((y+r)/32);cy++)for(let cx=Math.floor((x-r)/32);cx<=Math.floor((x+r)/32);cx++)if(!mazeCell(cx,cy)){const px=Math.max(cx*32,Math.min((cx+1)*32,x)),py=Math.max(cy*32,Math.min((cy+1)*32,y));if((px-x)**2+(py-y)**2<=r*r)return false}return true}
function oldClosest(x,y){let best=-1,dist=Infinity;for(const i of mazeNodes){const p=mazeCenter(i),d=(p.x-x)**2+(p.y-y)**2;if(d<dist){best=i;dist=d}}return best}
function oldFlow(goal){const d=new Int16Array(mazeFloor.length);d.fill(-1);const q=[goal];d[goal]=0;for(let a=0;a<q.length;a++){const i=q[a];for(const j of mazeNeighbors(i))if(j>=0&&j<mazeNav.length&&mazeNav[j]&&d[j]<0){d[j]=d[i]+1;q.push(j)}}return d}
function oldWaypoint(x,y,tx,ty,r){if(mazeLine(x,y,tx,ty,r))return {x:tx,y:ty};const from=mazeNodeAt(x,y),goal=mazeNodeAt(tx,ty),field=mazeFlow(goal),c=mazeCenter(from);if(!mazeNav[mazeIndex(x,y)]&&Math.hypot(c.x-x,c.y-y)>3)return c;let best=from,v=field[from];for(const j of mazeNeighbors(from))if(j>=0&&j<field.length&&field[j]>=0&&field[j]<v){best=j;v=field[j]}const q=mazeCenter(best);return best!==from&&!mazeLine(x,y,q.x,q.y,r)?c:q}
const maps=Object.keys(mazeLayouts);check(maps.length===10);let blockedQueries=0;
for(const id of maps){useMaze(id);check(mazeNodes.length>0,id);const pick=()=>mazeNodes[Math.floor(rand()*mazeNodes.length)];
 for(let i=0;i<300;i++){const x=rand()*2700-70,y=rand()*1580-70;check(mazePoint(x,y,0)===oldPoint(x,y,0));check(mazeClosest(x,y)===oldClosest(x,y));const r=[3,10,32,34][i%4];check(mazePoint(x,y,r)===oldPoint(x,y,r))}
 for(let i=0;i<12;i++){const goal=pick(),a=mazeFlow(goal),b=oldFlow(goal);check(a.every((v,j)=>v===b[j]));check(mazeFlow(goal)===a);check(mazeFields.size<=8)}
 for(let wave=1;wave<=100;wave++){const p=mazeCenter(pick()),n=Math.min(36,10+Math.floor(wave*1.2));for(let j=0;j<n;j++){const e=mazeCenter(pick()),r=j%9===0?32:10,blocked=!mazeLine(e.x,e.y,p.x,p.y,r);const ref=oldWaypoint(e.x,e.y,p.x,p.y,r),next=mazeWaypoint(e.x,e.y,p.x,p.y,r,blocked);check(ref.x===next.x&&ref.y===next.y,id+' wave '+wave);if(blocked)blockedQueries++}}
}
check(blockedQueries>0);return blockedQueries;
`)(check);
new Function('check',cut('function targetPlayer(e)','function nearestEnemy(')+`
let coop=false;const player={x:0,y:0,hp:100},player2={x:20,y:0,hp:100};
for(const mode of [false,true])for(const a of [false,true])for(const b of [false,true]){coop=mode;player.dead=a;player2.dead=b;for(const x of [-10,0,10,20,30]){const e={x,y:0},aps=(coop?[player,player2]:[player]).filter(p=>!p.dead&&p.hp>0);let ref=aps[0]||null;for(const p of aps.slice(1))if(Math.hypot(p.x-e.x,p.y-e.y)<Math.hypot(ref.x-e.x,ref.y-e.y))ref=p;check(targetPlayer(e)===ref)}}
`)(check);
check(c.includes('mazeWaypoint(ox,oy,target.x,target.y,r,true)'));check(c.includes('mazeWaypoint(ox,oy,p.x,p.y,r,true)'));
console.log('Navigation parity: '+blockedQueries+' duplicate blocked-ray calls eliminated in synthetic scenarios.');
console.log('Performance regression: '+count+' assertions passed. Synthetic route workloads, not live gameplay or FPS.');
