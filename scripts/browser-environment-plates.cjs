'use strict';
// Capture from the production terrain cache and from its ordinary combat camera.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const out = path.resolve(process.argv[3] || path.join(root, 'browser-results', 'environment'));
const server = require('./environment-server.cjs')(root);
async function run() {
  fs.mkdirSync(out, { recursive:true });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport:{width:960,height:540}, reducedMotion:'reduce' });
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.addInitScript(() => {
      const raf = requestAnimationFrame;
      window.requestAnimationFrame = cb => cb.name === 'frame' ? 0 : raf(cb);
      let seed = 12038;
      Math.random = () => (seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296;
    });
    const rows = [];
    for (const id of ['kitchen','basement','foodcourt','slaughter','cemetery','forest']) {
      await page.goto('http://127.0.0.1:' + server.address().port);
      await page.waitForFunction(() => typeof state !== 'undefined' && state === 'menu');
      await page.evaluate(id => {
        selectedMap = typeof id === 'string' ? id : 'kitchen';
        selectedChar = 'scar'; campaignMode = onlineMode = coop = false;
        setTutorialEnabled(false); startGame();
        render();
      },id);
      await page.waitForLoadState('networkidle');
      await page.evaluate(async id=>{
        if(typeof worksSlots==='undefined')return;
        const kit=worksSlots.arena;
        if(!kit||kit.id!==id)throw Error('Missing arena kit for '+id);
        await Promise.all([kit.image.decode(),worksSlots.wings.image.decode()]);
        if(id==='slaughter'||id==='kitchen'||id==='basement'){
          const type=id==='slaughter'?'press':'fan';
          worksImage(type,type,1152,672);
          const sheet=worksSlots[type].image;
          await sheet.decode();
          const c=document.createElement('canvas').getContext('2d');
          const cells=new Set();
          c.drawImage=(img,sx,sy)=>{if(img===sheet)cells.add(sy*4/224+sx/288)};
          for(let frame=0;frame<12;frame++)worksMachine(c,type,0,0,96,72,(frame+.5)/(type==='press'?6:12));
          if(cells.size!==12)throw Error('Missing mechanical poses '+type);
        }
        render();
        if(terrainCache?.kit!==kit.image)throw Error('Fallback terrain after decoding '+id);
      },id);
      const result = await page.evaluate(id => {
        const view = { x:camera.x-W/2, y:camera.y-H/2, w:W, h:H };
        const before = mazeNodes.length;
        updateHud(); render();
        const raster = getTerrain(id);
        if (!raster || !raster.width || !before || before !== mazeNodes.length) throw Error('Missing/altered terrain ' + id);
        const plate = document.createElement('canvas');
        plate.width = 1280; plate.height = 720;
        plate.getContext('2d').drawImage(raster,0,0,plate.width,plate.height);
        const result = { id, view, nodes:before, size:[raster.width,raster.height], map:plate.toDataURL('image/webp',.92), scene:ctx.canvas.toDataURL('image/png') };
        {
          const parts = id === 'kitchen' ? kitchenFullNorthPlans : id === 'basement' ? basementFullPlacements : id === 'foodcourt' ? mallFullPlacements : nightMapPlan(id);
          const tag = {kitchen:'oven-bank',basement:'sewer-gate',foodcourt:'noodle-window',slaughter:'factory-piston',cemetery:'yard-mausoleum',forest:'forest-elder'}[id];
          const p = parts.find(p => (p.key || p.k) === tag && mazePoint(p.x+p.w/2,p.y+p.h+18,5))
            || parts.find(p => (p.key || p.k) === tag);
          assertFixture(p && p.w > 10, 'Missing fixture '+tag);
          const x = p.x + p.w/2, y = p.y + p.h;
          const spot = mazeNodes.map(mazeCenter).sort((a,b)=>Math.hypot(a.x-x-75,a.y-y-30)-Math.hypot(b.x-x-75,b.y-y-30))[0];
          Object.assign(player,spot); camera.x=x;camera.y=y;
          render();
          result.detail = ctx.canvas.toDataURL('image/png');
          if(id==='slaughter'&&typeof worksSlots!=='undefined'){
            const sheet=worksSlots.press.image,original=setScenery;
            let fallback=0;
            setScenery=(g,img,...args)=>{
              if(img===nightMapArt['factory-piston'])fallback++;
              original(g,img,...args);
            };
            try{
              Object.defineProperty(sheet,'complete',{configurable:true,value:false});
              terrainCache=null;
              getTerrain(id);
              if(fallback)throw Error('Baked a duplicate piston while awaiting the sheet');
              render();
              if(!fallback)throw Error('Missing temporary piston');
              delete sheet.complete;
              fallback=0;
              render();
              if(fallback)throw Error('Two simultaneous pistons');
            }finally{setScenery=original;delete sheet.complete}
          }
          result.fixture = {tag,x,y}; result.mask = mazeFloor.reduce((h,n)=>(Math.imul(h,31)+n)>>>0,1);
        }
        return result;
        function assertFixture(v,m){if(!v)throw Error(m)}
      },id);
      const { map, scene, detail, ...row } = result;
      fs.writeFileSync(path.join(out,id + '-overview.webp'), Buffer.from(map.split(',')[1],'base64'));
      fs.writeFileSync(path.join(out,id + '-camera.png'), Buffer.from(scene.split(',')[1],'base64'));
      if(detail)fs.writeFileSync(path.join(out,id+'-detail.png'),Buffer.from(detail.split(',')[1],'base64'));
      rows.push(row);
    }
    assert.deepEqual(errors,[]);
    fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({ version:browser.version(), seed:12038, rows, errors },null,2));
    console.log(rows.map(r => [r.id, ...r.size, r.nodes].join(' ')).join('\n'));
  } finally { await browser.close(); }
}
run().catch(e=>{ console.error(e);process.exitCode=1; }).finally(()=>server.close());
