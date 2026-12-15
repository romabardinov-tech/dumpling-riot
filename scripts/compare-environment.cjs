'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const [beforeFile, afterFile, output] = process.argv.slice(2);
const read = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const before = read(beforeFile), after = read(afterFile);
for (const k of ['browser','renderer','seed','warmupFrames','measuredFrames','repetitions']) assert.equal(after[k], before[k], k);
const stress=process.argv.includes('--stress');
assert.equal(before.rows.length, (stress?4:22) * before.repetitions);
if(stress)assert.ok(before.rows.every(row=>['dense','portal-100'].includes(row.scenario)));
assert.equal(after.rows.length, before.rows.length);
const key = r => [r.profile,r.map,r.scenario,r.trial].join('/');
const index = new Map(after.rows.map(r => [key(r), r]));
assert.equal(index.size, after.rows.length, 'duplicate scene in after data');
assert.equal(new Set(before.rows.map(key)).size, before.rows.length, 'duplicate scene in before data');
const rows = before.rows.map(b => {
  const a = index.get(key(b));
  assert.ok(a, key(b));
  assert.deepEqual(b.faults, [], key(b)+' baseline page errors');
  for (const k of ['hero','bossId','wave','initialEnemies','canvas','viewport','faults','gridSha256','position','positions','poseSha256','loadSha256'])
    assert.deepEqual(a[k], b[k], key(b)+' '+k);
  for (const r of [a,b]) assert.equal(r.samples.intervalMs.length,before.measuredFrames,key(b)+' frames');
  const extra={};
  if(b.gridSha256){
    for (const k of ['over25','over50','coldFirstSubmitMs','gameStartMs','portalEntryMs','coldSceneSubmitMs','decodeMs','assetCount',
      'rgbaBytes','assetBytes','terrainRgbaBytes','animationMs','animationCalls','queueDepth']) extra[k]=[b[k],a[k]];
    extra.grid=b.gridSha256;
  }
  return {scene:key(b), fps:[b.fps,a.fps], low1:[b.lowOnePercentFps,a.lowOnePercentFps],
    meanIntervalMs:[b.intervalMs.mean,a.intervalMs.mean], p95IntervalMs:[b.intervalMs.p95,a.intervalMs.p95],
    p95RenderMs:[b.renderSubmitMs.p95,a.renderSubmitMs.p95], meanRenderMs:[b.renderSubmitMs.mean,a.renderSubmitMs.mean],
    meanLoopMs:[b.gameLoopMs.mean,a.gameLoopMs.mean], peakParticles:[b.peakParticles,a.peakParticles],
    meanVisible:[b.visibleEnemies.mean,a.visibleEnemies.mean], meanEnemies:[b.enemies.mean,a.enemies.mean],
    navigationMs:[b.navigationLoadMs,a.navigationLoadMs], startRenderMs:[b.firstRenderSubmitMs,a.firstRenderSubmitMs],
    finalJSHeapBytes:[b.endHeapBytes,a.endHeapBytes],p99IntervalMs:[b.intervalMs.p99,a.intervalMs.p99],
    p99RenderMs:[b.renderSubmitMs.p99,a.renderSubmitMs.p99],...extra};
});
// Combine frame samples within a profile. Averaging the individual 1% low
// rates or p99s would not give the p99 or the 1% low of all measured frames.
function profileStats(report,profile){
  const subset=report.rows.filter(row=>row.profile===profile);
  const samples=subset.flatMap(row=>row.samples.intervalMs).sort((a,b)=>a-b);
  const render=subset.flatMap(row=>row.samples.renderSubmitMs).sort((a,b)=>a-b);
  const avg=xs=>xs.reduce((a,b)=>a+b,0)/xs.length;
  const round=x=>Number(x.toFixed(3));
  const quantile=(q,series=samples)=>series[Math.ceil(series.length*q)-1];
  const stats={scenes:subset.length, frames:samples.length, fps:round(1000/avg(samples)),
    meanIntervalMs:round(avg(samples)),meanRenderMs:round(avg(render)),
    p95RenderMs:quantile(.95,render),p99RenderMs:quantile(.99,render),
    low1:round(1000/avg(samples.slice(-Math.ceil(samples.length/100)))),p95:quantile(.95),p99:quantile(.99),
    over25:samples.filter(x=>x>25).length,over50:samples.filter(x=>x>50).length,
    busy:subset.filter(row=>row.queueDepth?.some(n=>n>0)).length,
    unobserved:subset.filter(row=>!row.queueDepth?.every(Number.isFinite)).length};
  for(const key of ['navigationLoadMs','firstRenderSubmitMs','coldFirstSubmitMs','gameStartMs','portalEntryMs','coldSceneSubmitMs',
    'decodeMs','rgbaBytes','assetBytes','animationMs','endHeapBytes']){
    const values=subset.map(row=>row[key]).filter(Number.isFinite);
    if(values.length)stats[key]=round(avg(values));
  }
  return stats;
}
const profiles={};
for(const name of new Set(before.rows.map(r=>r.profile)))profiles[name]=[profileStats(before,name),profileStats(after,name)];
const summary={beforeHash:before.sourceSha256,afterHash:after.sourceSha256,browser:before.browser,seed:before.seed,
  measuredFramesPerTrial:before.measuredFrames,artBytes:[before.artBytes,after.artBytes],
  methodology:before.methodology,renderer:before.renderer,profiles,rows};
fs.writeFileSync(output,JSON.stringify(summary,null,2)+'\n');
console.table(rows.map(r=>({scene:r.scene,FPS:r.fps.join(' → '),p95:r.p95RenderMs.join(' → '),low:r.low1.join(' → ')})));
