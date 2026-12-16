import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {floor,barriers,locate,doorPose} from './space.js';

export const profiles={
  low:    {pixels:.7,shadow:512,lamps:2,far:29,lod:11,small:true, ornaments:0},
  medium: {pixels:.87,shadow:1024,lamps:3,far:39,lod:15,small:false, ornaments:1},
  high:   {pixels:1,shadow:1536,lamps:5,far:53,lod:23,small:false, ornaments:1},
  ultra:  {pixels:1.25,shadow:2048,lamps:7,far:71,lod:31,small:false, ornaments:1}
};
export async function read(url){
  const r=await fetch(url);
  if(!r.ok)throw Error(url+' '+r.status);
  return r.json();
}
const loader=new GLTFLoader(),images=new T.TextureLoader();
const metal=new Set(['metal','iron','brass','water']);
const outdoor=new T.Color(0x687d8c),inside=new T.Color(0x191724);
const xyz=(x,y,z)=>new T.Vector3(x,z,-y);
const near=(a,s)=>Math.hypot(Math.max(a.l-s.x,s.x-a.r,0),Math.max(a.b-s.y,s.y-a.t,0));
const unitBox=new T.BoxGeometry(1,1,1);
unitBox.translate(0,.5,0);
const place=new T.Object3D();
const tau=Math.PI*2;
// Physical channels are shared by all surfaces of this type. UV follows world metres
// across module edges, including corners and the stacked platform supports.
function paint(name,[map,normalMap,orm],region,lightMap){
  const mat=new T.MeshStandardMaterial({map,normalMap,roughnessMap:orm,metalnessMap:orm,metalness:metal.has(name)?.58:.14,roughness:1});
  mat.normalScale.setScalar(name==='brick'?.78:.49);
  if(name==='water'){mat.transparent=true;mat.opacity=.76;}
  const scale={wood:3,iron:3,brick:3.3,stone:4,brass:1.3,water:4}[name]||2.8;
  const bounds=new T.Vector4(region.l,region.b,region.r-region.l,region.t-region.b);
  mat.onBeforeCompile=s=>{
    s.uniforms.spread={value:bounds};s.uniforms.units={value:scale};
    s.uniforms.lightField={value:lightMap};
    s.uniforms.age={value:0};mat.userData.clock=s.uniforms.age;
    s.vertexShader='varying vec3 site; uniform float units; uniform float age;\n'+s.vertexShader.replace('#include <project_vertex>',`
      vec4 field=vec4(transformed,1.);
      vec3 axis=objectNormal;
      #ifdef USE_INSTANCING
        field=instanceMatrix*field;
        axis=mat3(instanceMatrix)*axis;
      #endif
      site=(modelMatrix*field).xyz;
      axis=abs(normalize(mat3(modelMatrix)*axis));
      vec2 uvSurface=(axis.y>.62?site.xz:axis.x>.62?site.zy:site.xy)/units;
      uvSurface+=vec2(age*.033,age*.012);
      vMapUv=uvSurface;vNormalMapUv=uvSurface;
      vMetalnessMapUv=uvSurface;vRoughnessMapUv=uvSurface;
      #include <project_vertex>`);
    s.fragmentShader='varying vec3 site; uniform vec4 spread; uniform sampler2D lightField;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec4 lit=texture2D(lightField,(vec2(site.x,-site.z)-spread.xy)/spread.zw);
      float detail=.95+.05*sin(site.x*1.52+sin(site.z*1.75))+.06*cos(site.z*.48+site.y*.27);
      float contact=mix(lit.a,1.,smoothstep(.0,.83,abs(site.y)));
      outgoingLight=(outgoingLight+diffuseColor.rgb*lit.rgb*1.51)*contact*detail;
      #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey=()=> 'kitchenField';
  return mat;
}

export async function createSite(scene,camera,quality,progress,telemetry){
  const q=profiles[quality],low=quality==='low',pins=new Map(),active=new Map(),incoming=new Map();
  const acquire=name=>{
    if(!pins.has(name)){
      const set=['albedo','normal','orm'].map(async channel=>{
        const url='maps/'+name+'-'+channel+(q.small?'-small':'')+'.webp';
        const img=await images.loadAsync(url);
        if(channel==='albedo')img.colorSpace=T.SRGBColorSpace;
        img.wrapS=img.wrapT=T.RepeatWrapping;img.anisotropy=low?1:4;
        return img;
      });
      pins.set(name,{refs:0,data:Promise.all(set)});
    }
    const p=pins.get(name);p.refs++;return p.data;
  };
  function release(name){
    const p=pins.get(name);
    if(--p.refs===0){pins.delete(name);p.data.then(images=>images.forEach(m=>m.dispose()));}
  }
  async function library(suffix){
    const src=await Promise.all(['../assets/kit','forge/atlas'].map(path=>loader.loadAsync(path+suffix+'.glb')));
    const lib=new Map();
    for(const a of src)for(const obj of a.scene.children){
      lib.set(obj.name,obj);
      obj.traverse(m=>{
        if(!m.isMesh)return;
        if(m.material.name.includes('Ember')){
          m.material.emissiveIntensity=.08;
          m.material.color.setRGB(3.2,3.2,3.2);
        }
        m.castShadow=true;m.receiveShadow=true;
      });
    }
    return lib;
  }
  const [zones,coarse,fine]=await Promise.all([read('plans/index.json'),library('-low'),low?null:library('')]);
  const blueprints=new Map(zones.map(z=>[z.id,z]));
  const actorHull={x:54,y:38.5,w:3,d:3,b:-.32,t:0};
  const env={boxes:[],checkpoint:progress.checkpoint,floor:(x,y,z)=>floor(x,y,z,progress.lift)};
  const sun=new T.DirectionalLight(0xffdfae,1.36),sky=new T.HemisphereLight(0xbfd9ff,0xa6796b,1.38);
  const moon=new T.DirectionalLight(0x8bc4fd,1.19);moon.position.set(1,3,-4);
  sun.castShadow=true;sun.shadow.mapSize.set(q.shadow,q.shadow);
  Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:.5,far:55});
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.023;sun.shadow.bias=-.0002;
  const lights=Array.from({length:q.lamps},()=>new T.PointLight(0xffab56,0,9,1.65));
  scene.add(sun,sun.target,sky,moon,...lights);
  scene.fog=new T.Fog(inside,6,q.far);
  scene.background=inside.clone();
  const moving=[],anchors=[];
  let wanted=new Set(),last='',overview=false,dirty=true;
  const boxSet=new Map();
  function rebuild(){
    env.boxes=[];
    for(const a of active.values()){
      boxSet.set(a.id,barriers(a,progress.open,active));
      env.boxes.push(...boxSet.get(a.id));
    }
    if(active.has('hall'))env.boxes.push(actorHull);
    dirty=false;
  }
  function batches(a){
    const parts=new Map(),level=new T.Group();
    for(const [name,x,y,z,angle,mode,detail,w,d,h] of a.parts){
      if(detail>q.ornaments)continue;
      place.position.set(x,z,-y);place.rotation.set(0,angle*Math.PI/180,mode==='ramp'?-Math.atan(.5):0);
      place.scale.set(w||1,h||1,d||1);place.updateMatrix();
      if(mode && !['ramp','water'].includes(mode)){
        const ob=name.startsWith('@')?new T.Mesh(unitBox,a.materials.get(name.slice(1))):(fine||coarse).get(name)?.clone();
        if(!ob)throw Error('Missing moving module '+name);
        ob.position.copy(place.position);ob.rotation.copy(place.rotation);ob.scale.copy(place.scale);
        const item={ob,x,y,z,angle,mode,area:a.id};
        if(mode.startsWith('door:')){
          const key=mode.slice(5);
          item.key=key;
          const book=['ledger','stores'].includes(key);
          item.book=book;
          const dir=xyz(Math.cos(place.rotation.y),Math.sin(place.rotation.y),0);
          item.dir=dir;
          ob.scale.x=book?1.19:1.17;ob.scale.y=book?1.29:1.21;
          ob.traverse(m=>{
            if(!m.isMesh)return;
            m.material=m.material.clone();
            m.material.clippingPlanes=[book?new T.Plane(dir.clone().negate(),dir.dot(ob.position)+2):new T.Plane(new T.Vector3(0,-1,0),3.46)];
            m.material.clipShadows=true;
          });
        }
        moving.push(item);level.add(ob);continue;
      }
      const group=parts.get(name)||[];group.push(place.matrix.clone());parts.set(name,group);
    }
    a.switches=[];
    for(const [k,matrices] of parts){
      const shape=k.startsWith('@');
      const src=shape?new T.Mesh(unitBox,a.materials.get(k.slice(1))):coarse.get(k);
      if(!src)throw Error('Missing '+k);
      const full=[];
      if(fine&&!shape)fine.get(k).traverse(m=>{if(m.isMesh)full.push(m.geometry)});
      let i=0;
      src.traverse(m=>{
        if(!m.isMesh)return;
        const b=new T.InstancedMesh(m.geometry,m.material,matrices.length);
        b.name=k;
        matrices.forEach((v,j)=>b.setMatrixAt(j,v));b.computeBoundingSphere();
        b.castShadow=!shape || k==='@metal'||k==='@brick';
        b.receiveShadow=true;
        if(full.length)a.switches.push([b,m.geometry,full[i++]]);
        level.add(b);
      });
    }
    a.group=level;scene.add(level);
    for(const [x,y,z,color,intensity] of a.lights)anchors.push({area:a.id,x,y,z,color:new T.Color('#'+color),intensity});
  }
  function drop(a){
    scene.remove(a.group);
    a.group.traverse(o=>{
      if(o.isInstancedMesh)o.dispose();
      if(o.isMesh&&o.material.clippingPlanes)o.material.dispose();
    });
    for(const arr of [moving,anchors])for(let i=arr.length-1;i>=0;i--)if(arr[i].area===a.id)arr.splice(i,1);
    for(const [name,m] of a.materials){m.dispose();release(name)}
    a.light.dispose();active.delete(a.id);boxSet.delete(a.id);dirty=true;
    telemetry.transitions.push({unloaded:a.id,t:performance.now()});
  }
  async function build(id){
    const start=performance.now();
    const [a,light]=await Promise.all([read('plans/'+id+'.json'),images.loadAsync('plans/'+id+'.png')]);
    light.flipY=false;a.light=light;
    const mats=[...new Set(a.parts.map(v=>v[0]).filter(k=>k.startsWith('@')).map(k=>k.slice(1)))];
    a.materials=new Map(await Promise.all(mats.map(async m=>[m,paint(m,await acquire(m),a,light)])));
    if(!wanted.has(id)){
      for(const [k,m] of a.materials){release(k);m.dispose()}
      light.dispose();return;
    }
    const assembled=performance.now();
    batches(a);active.set(id,a);dirty=true;
    telemetry.transitions.push({loaded:id,t:performance.now(),ms:performance.now()-start,js:performance.now()-assembled});
  }
  function request(id){
    if(active.has(id))return;
    if(!incoming.has(id))incoming.set(id,build(id).finally(()=>incoming.delete(id)));
    return incoming.get(id);
  }
  function stream(s,all=false){
    overview=all;
    const a=locate(zones,s.x,s.y);
    if(!a)return Promise.resolve();
    const next=new Set([a.id,...a.links.map(l=>l.to)]);
    for(const z of zones)if(all||near(z,s)<10)next.add(z.id);
    wanted=next;
    for(const b of active.values())if(!wanted.has(b.id)&&near(b,s)>15)drop(b);
    last=a.id;
    return Promise.all([...wanted].map(request));
  }
  let elapsed=1;
  function refresh(s,dt){
    const a=locate(zones,s.x,s.y);
    elapsed+=dt;
    if(!overview&&(a?.id!==last||elapsed>.48)){
      elapsed=0;
      stream(s).catch(e=>{telemetry.error=String(e);console.error(e)});
    }
    if(dirty)rebuild();
    actorHull.b=progress.lift-.32;actorHull.t=progress.lift;
    env.checkpoint=progress.checkpoint;
    return a;
  }
  const at=new T.Vector3(),offset=xyz(-9,-7,14);
  let daylight=false;
  function animate(s,time,dt){
    at.set(s.x,s.z,-s.y);
    sun.position.copy(at).add(offset);sun.target.position.copy(at);
    const neutral=daylight||overview;
    const yard=last==='yard'||last==='exit';
    scene.background.lerp(yard?outdoor:inside,Math.min(1,dt*4));
    scene.fog.color.copy(scene.background);
    scene.fog.far=neutral?600:q.far;
    sky.intensity=neutral?2.54:yard?1.93:1.28;
    sun.intensity=neutral?2.8:yard?2.26:1.48;
    const visible=new Set([last]);
    for(const l of blueprints.get(last)?.links||[])visible.add(l.to);
    for(const a of active.values()){
      const distance=near(a,s),show=overview||visible.has(a.id)||distance<9;
      a.group.visible=show;
      if(!show)continue;
      if(a.full!==(distance<q.lod&&!overview)){
        a.full=distance<q.lod&&!overview;
        for(const [b,proxy,detail] of a.switches)b.geometry=a.full&&detail?detail:proxy;
      }
      const clock=a.materials.get('water')?.userData.clock;
      if(clock)clock.value=time;
    }
    for(const m of moving){
      const {x,y,z,ob,mode}=m;
      if(m.key){
        const v=progress.door[m.key]??(progress.open.has(m.key)?1:0);
        const p=doorPose(m.key,v);
        ob.position.set(x,z+p.rise,-y).addScaledVector(m.dir,p.slide);ob.visible=v<1;
      }else if(mode==='lift')ob.position.y=z+progress.lift;
      else if(mode==='plate')ob.position.y=z-(progress.steam>=0?.054:0);
      else if(!overview&&Math.hypot(s.x-x,s.y-y)<q.far*.64&&ob.parent.visible){
        const t=time+(x+y)*.3;
        if(mode==='wheel'||mode==='fan')ob.rotation.z=-t*(mode==='fan'?2.8:1.9);
        if(mode==='belt')ob.position.x=x+Math.sin(t*.81)*1.46;
      }
    }
    for(const l of anchors)l.d=(l.x-s.x)**2+(l.y-s.y)**2+(l.z-s.z-1)**2;
    anchors.sort((a,b)=>a.d-b.d);
    for(const [i,lamp] of lights.entries()){
      const a=anchors[i];
      if(neutral||!a){lamp.intensity=0;continue}
      lamp.position.set(a.x,a.z,-a.y);lamp.color.copy(a.color);
      lamp.intensity=15*a.intensity*Math.max(0,1-a.d/160)*(1+.045*Math.sin(time*7+a.x));
    }
  }
  return {zones,active,incoming,pins,env,stream,refresh,animate,moving,rebuild,setDay(v){daylight=v}};
}
