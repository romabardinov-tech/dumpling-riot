// Coordinate convention and transitions live here, independent of Three.js.
export function locate(zones,x,y){
  return zones.find(r=>x>=r.l && x<=r.r && y>=r.b && y<=r.t);
}
export function floor(x,y,z,lift=0){
  if(x>=96&&y>=18&&y<=42)return -Math.min(3,(x-96)/2);
  if(x>=40.5&&x<=67.5){
    if(y>=24&&y<33&&(Math.abs(x-42)<1.5||Math.abs(x-66)<1.5))
      return .18*(1+Math.floor((y-24)/.36));
    if(y>=33&&y<=37&&z>=4.24)return 4.5;
    if(Math.abs(x-54)<=1.5&&y>=37&&y<=40&&z>=lift-.26)return lift;
  }
  return 0;
}
export function barriers(zone,open,active){
  const boxes=zone.boxes.filter(b=>!b.door||!open.has(b.door));
  // An unloaded doorway is never an exit into a missing collision grid.
  for(const k of zone.links)if(!active.has(k.to)){
    boxes.push({x:k.x,y:k.y,w:k.upright?.52:4,d:k.upright?4:.52,b:0,t:6});
  }
  return boxes;
}
export function accessible(r,x,y,z,open){
  return Math.abs(z-r.z)<1.8 && Math.hypot(x-r.x,y-r.y)<2.65 && (!r.need||open.has(r.need));
}
export function doorPose(key,v){
  return ['ledger','stores'].includes(key)?{slide:3.98*v,rise:0}:{slide:0,rise:3.52*v};
}
