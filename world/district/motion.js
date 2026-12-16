import * as T from 'three';

const { clamp, damp, lerp } = T.MathUtils;
const tau = Math.PI * 2;
const wrap = a => a - tau * Math.floor((a + Math.PI) / tau);
const eps = 1e-5;

// Asset adaptation stays outside the controller. Scar faces local +Z, while
// world north is -Z in Three. Mounts and clips may be overridden per character.
function character(gltf, config) {
  const root = new T.Group(), model = gltf.scene;
  root.add(model);
  const baseScale = model.scale.clone();
  const mixer = new T.AnimationMixer(model), actions = {};
  const clips = (gltf.animations || []).filter(c => !/root[ _-]*motion/i.test(c.name));
  const names = {
    idle: /idle/i, walk: /walk/i, run: /run/i, sprint: /sprint/i, attack: /blade|attack/i,
    dodge: /^dodge$|roll/i, jump: /jump/i, fall: /fall/i, land: /^land$/i,
    combotwo:/^combotwo$/i, combothree:/^combothree$/i, heavy:/^heavy$/i,
    ultimate:/^ultimate$/i, guard:/^guard$/i, dodgeleft:/^dodgeleft$/i, dodgeright:/^dodgeright$/i,
    dash:/^dash$/i, dodgecut:/^dodgecut$/i
  };
  for (const [name, pattern] of Object.entries(names)) {
    const exact = config.clips?.[name];
    const clip = clips.find(c => exact ? c.name === exact : pattern.test(c.name));
    if (!clip) continue;
    const action = actions[name] = mixer.clipAction(clip);
    if (!['idle','walk','run','sprint','fall','guard'].includes(name)) {
      action.setLoop(T.LoopOnce, 1);
      action.clampWhenFinished = true;
    }
  }

  // GLTFLoader sanitizes periods in bone names but keeps the original in userData.
  const mounts = new Map();
  function equip(item, { socket = config.socket, rotation = [Math.PI / 2, 0, 0],
                         position = [0, 0, 0], scale = 1 } = {}) {
    const anchor = model.getObjectByName(socket) ||
      model.getObjectByName(T.PropertyBinding.sanitizeNodeName(socket));
    const attachment = item?.scene || item;
    if (!anchor || (item && !attachment.isObject3D)) return false;
    const previous = mounts.get(anchor);
    if (previous) {
      previous.group.removeFromParent();
      for (const child of previous.hidden) child.visible = true;
      mounts.delete(anchor);
    }
    if (!attachment) return true;
    const group = new T.Group();
    group.position.fromArray(position);
    group.rotation.fromArray(rotation);
    group.scale.setScalar(scale);
    const hidden = anchor.children.filter(o => !o.isBone && o.visible);
    for (const child of hidden) child.visible = false;
    group.add(attachment);
    anchor.add(group);
    mounts.set(anchor, { group, hidden });
    return true;
  }

  let active;
  function pose(s, dt, restart) {
    root.position.set(s.x, s.z, -s.y);
    root.rotation.y = config.modelYaw - s.facing;
    model.scale.copy(baseScale).multiplyScalar(config.scale);
    s.animation = s.dodgeTime > eps ? s.dodgeKind : s.attackTime > eps ? s.attackKind :
      !s.grounded ? (s.vz > 0 ? 'jump' : 'fall') :
      s.landTime > eps && s.speed < config.walk * .75 ? 'land' :
      s.speed > (config.run+config.sprint)/2 && actions.sprint ? 'sprint' :
      s.speed > (config.walk+config.run)/2 ? 'run' : s.speed > .055 ? 'walk' :
      s.combat && actions.guard ? 'guard' : 'idle';
    // V3 only has in-place idle/walk/run and attack. For missing airborne
    // poses, briefly hold a stride while the controller handles the arc.
    const action = actions[s.animation] ||
      (s.animation === 'dodge' || !s.grounded ? actions.run : null) || actions.idle;
    if (!action) return;
    if (action !== active || restart) {
      if (active && active !== action) {
        const blend=(s.attackTime>eps||s.dodgeTime>eps) ? .075 : .10;
        active.fadeOut(blend);
        action.reset().fadeIn(blend).play();
      } else {
        action.reset().play();
      }
      active = action;
    }
    // Match travel per cycle to the authored root track, using measured (post-collision) velocity.
    for(const gait of ['walk','run','sprint'])if(action===actions[gait]){
      action.timeScale=s.grounded?clamp(s.speed/(config.gait[gait]*config.scale),.14,2.4):.25;
      s.gaitRate=action.timeScale;
    }
    if(!['walk','run','sprint'].includes(s.animation))s.gaitRate=0;
    mixer.update(dt);
  }
  return { root, equip, pose, durations:Object.fromEntries(Object.entries(actions).map(([k,a])=>[k,a.getClip().duration])) };
}

// Plan coordinates: x east, y north, z elevation. Resolve a vertical capsule
// against the closest face/edge of each box. The support query owns walkable
// tops, including treads. Only the leading cap may clear a step.
function slide(s, env, config, x, y, z) {
  const r = config.radius;
  for (let pass = 0; pass < 3; pass++) {
    let pushed = false;
    for (const box of env.boxes) {
      const { b, t, w, d } = box;
      if (b >= z + config.height || t <= z + eps ||
          Math.abs(x - box.x) >= w / 2 + r || Math.abs(y - box.y) >= d / 2 + r) continue;
      const dx = x - clamp(x, box.x - w / 2, box.x + w / 2);
      const dy = y - clamp(y, box.y - d / 2, box.y + d / 2);
      const gap = Math.max(0, b - (z + config.height - r), z + r - t);
      const reach2 = r * r - gap * gap;
      const distance2 = dx * dx + dy * dy;
      if (distance2 + eps >= reach2) continue;
      if (s.grounded && t <= z + 2 * config.step) {
        const rise = env.floor(x - dx, y - dy, z + config.step);
        if (Math.abs(t - rise) < eps) {
          const mid = env.floor(x - dx / 2, y - dy / 2, z);
          if (t <= z + config.step || (mid <= z + config.step && t <= mid + config.step)) continue;
        }
      }
      if (!distance2) return false; // Block a fully enclosed endpoint.
      const k = Math.sqrt(reach2 / distance2) - 1;
      x += dx * k;
      y += dy * k;
      pushed = true;
    }
    if (!pushed) {
      s.x = x;
      s.y = y;
      return true;
    }
  }
  return false;
}

function advance(s, env, c, dt) {
  const dx = s.vx * dt, dy = s.vy * dt;
  const x = s.x + dx, y = s.y + dy;
  const step = env.floor(x, y, s.z) - s.z;
  let canMove = step <= eps;
  if (s.grounded && step > eps && step <= c.step + eps) {
    const length = Math.hypot(dx, dy);
    canMove = step <= length * Math.tan(c.maxSlope) + eps;
    if (!canMove && length > eps) {
      // A discrete riser ends on a level tread. A continuous steep surface
      // keeps rising past the first sample, even with tiny simulation ticks.
      const ahead = env.floor(x + dx * .09 / length, y + dy * .09 / length, s.z + step);
      canMove = Math.abs(ahead - s.z - step) < eps;
    }
  }
  if (dx || dy) {
    const oldX = s.x, oldY = s.y;
    if (canMove) slide(s, env, c, x, y, s.z + Math.max(0, step));
    // Keep tangential momentum along walls and discard pressure into them.
    if (s.x !== x || s.y !== y) {
      const ratio = Math.min(1, Math.hypot(dx, dy) / Math.max(eps, Math.hypot(s.x - oldX, s.y - oldY)));
      s.vx = (s.x - oldX) * ratio / dt;
      s.vy = (s.y - oldY) * ratio / dt;
    }
  }
  let floor = env.floor(s.x, s.y, s.z);
  // A low crate may be reached by jumping even if its top isn't terrain.
  // Never fall through it, and keep walking beneath overhead structures.
  for (const box of env.boxes) {
    if (box.t > floor && box.t <= s.z + eps &&
        Math.abs(s.x - box.x) <= box.w / 2 && Math.abs(s.y - box.y) <= box.d / 2) {
      floor = box.t;
    }
  }
  const previous = s.z;
  if (s.grounded && Math.abs(floor - previous) <= c.step + eps) {
    s.z = floor;
    return;
  }
  s.grounded = false;
  s.vz -= c.gravity * dt;
  s.z += s.vz * dt;
  if (s.vz > 0) {
    for (const box of env.boxes) {
      const clearance = box.b - c.height;
      if (clearance < previous - eps || clearance > s.z) continue;
      const dx = Math.max(0, Math.abs(s.x - box.x) - box.w / 2);
      const dy = Math.max(0, Math.abs(s.y - box.y) - box.d / 2);
      if (dx * dx + dy * dy < c.radius * c.radius) {
        s.z = clearance;
        s.vz = 0;
      }
    }
  } else if (floor <= previous + eps && s.z <= floor) {
    s.z = floor;
    s.vz = 0;
    s.grounded = true;
  }
}

// Shorten the whole boom, including the shoulder offset. This keeps both the
// subject and the near plane on the same side of thin obstructions.
function cameraRig(camera, config) {
  const ray = new T.Ray(), box = new T.Box3(), hit = new T.Vector3();
  let shoulder, arm, fov, focusX, focusY, focusZ, range;
  function fit(env, desired, radius) {
    const { origin, direction } = ray;
    let limit = desired;
    for (const o of env.boxes) {
      box.min.set(o.x - o.w / 2 - radius, o.y - o.d / 2 - radius, o.b - radius);
      box.max.set(o.x + o.w / 2 + radius, o.y + o.d / 2 + radius, o.t + radius);
      if (box.containsPoint(origin)) return 0;
      if (ray.intersectBox(box, hit)) limit = Math.min(limit, origin.distanceTo(hit));
    }
    // Slopes and stairs don't need box proxies. Sample the swept segment,
    // including the last fraction, rather than only testing the endpoint.
    const count = Math.ceil(limit / .10);
    for (let i = 1; i <= count; i++) {
      hit.copy(direction).multiplyScalar(limit * i / count).add(origin);
      if (hit.z < env.floor(hit.x, hit.y, hit.z) + radius) return limit * (i - 1) / count;
    }
    return limit;
  }
  return function follow(s, hero, dt, env, snap, lock) {
    const p = s.combat ? config.combat : config.explore;
    const blend = (from, to, k) => snap ? to : damp(from, to, k, dt);
    fov = blend(fov, p.fov, 9);
    if (Math.abs(camera.fov - fov) > .01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    const halfHeight = Math.tan(fov * Math.PI / 360) * camera.near;
    const radius = Math.max(.16, Math.hypot(halfHeight * camera.aspect, halfHeight, camera.near));
    const sin = Math.sin(s.yaw), cos = Math.cos(s.yaw);
    focusZ = clamp(blend(focusZ, s.z + p.focus, 15), s.z + 1, s.z + config.height - radius);
    // Keep the pivot inside the collision radius even during a sprint turn.
    focusX = clamp(blend(focusX, s.x, 18), s.x - .2, s.x + .2);
    focusY = clamp(blend(focusY, s.y, 18), s.y - .2, s.y + .2);
    ray.origin.set(focusX, focusY, focusZ);
    shoulder = blend(shoulder, lock ? 0 : s.shoulder * p.offset, 11);
    range = blend(range, s.distance * p.zoom, 10);
    const horizontal = Math.cos(s.pitch) * range;
    ray.direction.set(-sin * horizontal + cos * shoulder, -cos * horizontal - sin * shoulder,
                      Math.sin(s.pitch) * range);
    const desired = ray.direction.length();
    ray.direction.normalize();
    const available = fit(env, desired, radius);
    arm = Math.min(available, blend(arm, available, 8));
    s.actualDistance = arm;
    ray.at(arm, hit);
    camera.position.set(hit.x, hit.z, -hit.y);
    camera.rotation.set(-s.pitch, -s.yaw, 0, 'YXZ');
    // Inside a compressed boom, omit the model before it crosses the near
    // plane. Hysteresis avoids flicker when skimming a wall.
    const radial = Math.hypot(hit.x - s.x, hit.y - s.y);
    const clear = Math.hypot(radial, Math.max(0, hit.z - s.z - config.height, s.z - hit.z));
    hero.visible = clear > config.radius + radius + (hero.visible ? .14 : .26);
  };
}

export function createMotion(camera, gltf, initial = {}) {
  const config = {
    walk: .84, run: 1.57, sprint: 3.46, gait:{walk:.42,run:1.36,sprint:2.8767}, paths:{}, pathFps:24, acceleration: 19, deceleration: 23, turn: 11,
    jumpSpeed: 6.1, gravity: 18, step: .20, maxSlope: 32 * Math.PI / 180,
    radius: .60, height: 1.83, killZ: -12, dodgeDuration: .32, dodgeSpeed: 7.3,
    sensitivity: .003, minPitch: -1.05, maxPitch: 1.18, minDistance: 1.8, maxDistance: 7.5,
    explore: { fov: 57, focus: 1.45, zoom: 1, offset: .62 },
    combat: { fov: 51, focus: 1.56, zoom: .82, offset: .68 },
    scale: 1, modelYaw: Math.PI, socket: 'Socket_Weapon.R',
    ...initial.config
  };
  const rig = character(gltf, config);
  const follow = cameraRig(camera, config);
  const s = { respawns: 0, distance: initial.distance ?? 4.45, shoulder: 1 };
  let snap=true;
  function respawn(point = initial) {
    Object.assign(s, {
      x: point.x ?? 0, y: point.y ?? 0, z: point.z ?? 0,
      yaw: point.yaw ?? 0, pitch: point.pitch ?? .17, facing: point.yaw ?? 0,
      vx: 0, vy: 0, vz: 0, speed: 0, grounded: true,
      attackTime: 0, dodgeTime: 0, landTime:0, attackKind:'attack', dodgeKind:'dash', cooldown: 0, combat: false
    });
    snap = true;
    rig.pose(s, 0, true);
  }
  respawn();

  function update(dt, input, env) {
    dt = clamp(dt, 0, .25);
    const c = config;
    s.yaw = wrap(s.yaw + (input.dx || 0) * c.sensitivity);
    s.pitch += (input.dy || 0) * c.sensitivity;
    s.distance = clamp(s.distance + (input.zoom || 0) * .46, c.minDistance, c.maxDistance);
    if (input.switchSide) s.shoulder *= -1;
    const target = input.target;
    if (target) {
      const x = target.x - s.x, y = target.y - s.y;
      const h = Math.hypot(x, y);
      if (h > .01) {
        const amount = 1 - Math.exp(-11 * dt);
        s.yaw = wrap(s.yaw + wrap(Math.atan2(x, y) - s.yaw) * amount);
        s.pitch = lerp(s.pitch, Math.atan2(s.z + c.combat.focus - (target.z ?? s.z), h), amount);
      }
    }
    s.pitch = clamp(s.pitch, c.minPitch, c.maxPitch);
    const right = input.right || 0, ahead = input.forward || 0;
    const sin = Math.sin(s.yaw), cos = Math.cos(s.yaw);
    const norm = Math.max(1, Math.hypot(right, ahead));
    const x = (right * cos + ahead * sin) / norm, y = (ahead * cos - right * sin) / norm;

    let restart=false;
    const lockedBefore=s.attackTime>eps||s.dodgeTime>eps;
    if(s.grounded&&!lockedBefore){
      if(input.dodge&&!s.cooldown){
        s.dodgeKind=right<-.12?'dodgeleft':right>.12?'dodgeright':'dash';
        if(!rig.durations[s.dodgeKind])s.dodgeKind='dodge';
        if(s.dodgeKind==='dash'&&ahead<-.12)s.facing=wrap(s.facing+Math.PI);
        if(s.dodgeKind==='dash'&&Math.hypot(x,y)>.01)s.facing=Math.atan2(x,y);
        s.dodgeTime=rig.durations[s.dodgeKind]||c.dodgeDuration;
        s.cooldown=Math.max(.72,s.dodgeTime+.10);
        s.vx=s.vy=0;restart=true;
      }else if(input.attack){
        s.attackKind=({attack:1,combotwo:1,combothree:1,heavy:1,ultimate:1,dodgecut:1})[input.attack]&&rig.durations[input.attack]?input.attack:'attack';
        s.attackTime=rig.durations[s.attackKind]||.46;
        s.vx=s.vy=0;s.landTime=0;restart=true;
      }else if(input.jump){
        s.grounded=false;s.vz=c.jumpSpeed;s.landTime=0;
      }
    }
    s.combat=!!(input.aim||target||s.attackTime>eps);
    const speed=input.sprint&&!s.combat?c.sprint:input.run&&!s.combat?c.run:c.walk;
    const at=(path,time)=>{
      const f=clamp(time*c.pathFps,0,path.length-1),i=Math.floor(f),j=Math.min(i+1,path.length-1);
      return [lerp(path[i][0],path[j][0],f-i),lerp(path[i][1],path[j][1],f-i)];
    };
    const steps = Math.max(1, Math.ceil(dt * 90)), tick = dt / steps;
    const x0 = s.x, y0 = s.y;
    for (let i = 0; i < steps; i++) {
      const fighting=s.attackTime>eps,dodging=s.dodgeTime>eps;
      if(fighting||dodging){
        // A held movement/jump button cannot translate the strike.
        // Authored dodge paths are the sole exception and still sweep through collision boxes.
        const kind=fighting?s.attackKind:s.dodgeKind;
        const path=c.paths[kind];
        s.vx=s.vy=0;
        if(path&&tick>eps){
          const elapsed=rig.durations[kind]-(fighting?s.attackTime:s.dodgeTime);
          const old=at(path,elapsed),next=at(path,elapsed+tick);
          const right=next[0]-old[0],front=next[1]-old[1];
          const si=Math.sin(s.facing),co=Math.cos(s.facing);
          s.vx=(right*co+front*si)/tick;s.vy=(front*co-right*si)/tick;
        }
      } else {
        const vx=x*speed-s.vx,vy=y*speed-s.vy;
        const accel=x||y?c.acceleration:c.deceleration;
        const k=Math.min(1,accel*tick/Math.max(eps,Math.hypot(vx,vy)));
        s.vx+=vx*k;s.vy+=vy*k;
        const desired=x||y?Math.atan2(x,y):s.combat?s.yaw:s.facing;
        s.facing=wrap(s.facing+clamp(wrap(desired-s.facing),-c.turn*tick,c.turn*tick));
      }
      const wasGround=s.grounded;
      advance(s,env,c,tick);
      if(!wasGround&&s.grounded)s.landTime=rig.durations.land||0;
      s.landTime=Math.max(0,s.landTime-tick);
      if (s.z < c.killZ) {
        s.respawns++;
        respawn(env.checkpoint || initial);
        break;
      }
      s.attackTime = Math.max(0, s.attackTime - tick);
      s.dodgeTime = Math.max(0, s.dodgeTime - tick);
      s.cooldown = Math.max(0, s.cooldown - tick);
    }
    s.speed = !dt || snap ? 0 : Math.hypot(s.x - x0, s.y - y0) / dt;
    rig.pose(s, dt, restart);
    follow(s, rig.root, dt, env, snap, !!target);
    snap = false;
  }
  return { hero: rig.root, state: s, config, update, respawn, equip: rig.equip };
}
