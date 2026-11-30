const fs=require('node:fs'),assert=require('node:assert/strict'),c=fs.readFileSync('index.html','utf8');
const a=c.indexOf('function terrainWindow('),b=c.indexOf('function mapThumbnail(',a);assert.ok(a>=0&&b>a);
let checks=0;const check=x=>{assert.ok(x);checks++};
new Function('check',c.slice(a,b)+`
const getTerrain=()=>({width:2560,height:1440});
for(const w of [480,640,844,2560])for(const h of [270,390,720,1440])for(const x of [-.5,0,.5,100.2,100.5,2560-w])for(const y of [-.5,0,.5,110.2,110.5,1440-h]){
 const view={x,y,w,h},q=terrainWindow(view,2560,1440),sx=-Math.round(-x),sy=-Math.round(-y);
 check(q&&q[0]>=0&&q[1]>=0&&q[0]+q[2]<=2560&&q[1]+q[3]<=1440);
 check(q[0]<=Math.max(0,sx-3)&&q[1]<=Math.max(0,sy-3)&&q[0]+q[2]>=Math.min(2560,sx+w+3)&&q[1]+q[3]>=Math.min(1440,sy+h+3));
 let args;drawTerrainWindow({drawImage:(...a)=>args=a},'forest',view);check(args.length===9&&args.slice(1,5).every((n,i)=>n===args[i+5]));
}
check(terrainWindow({x:3000,y:2000,w:480,h:270},2560,1440)===null);
`)(check);
check(c.split('drawTerrainWindow(ctx,m.id,view)').length===8);
console.log('Terrain window: '+checks+' checks; exact integer crop and shake margin.');
