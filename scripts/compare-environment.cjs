'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const [beforeFile, afterFile, output] = process.argv.slice(2);
const read = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const before = read(beforeFile), after = read(afterFile);
for (const k of ['browser','seed','warmupFrames','measuredFrames','repetitions']) assert.equal(after[k], before[k], k);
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
  for (const k of ['hero','bossId','wave','initialEnemies','canvas','viewport','faults']) assert.deepEqual(a[k], b[k], key(b)+' '+k);
  return {scene:key(b), fps:[b.fps,a.fps], low1:[b.lowOnePercentFps,a.lowOnePercentFps],
    meanIntervalMs:[b.intervalMs.mean,a.intervalMs.mean], p95IntervalMs:[b.intervalMs.p95,a.intervalMs.p95],
    p95RenderMs:[b.renderSubmitMs.p95,a.renderSubmitMs.p95], meanRenderMs:[b.renderSubmitMs.mean,a.renderSubmitMs.mean],
    meanLoopMs:[b.gameLoopMs.mean,a.gameLoopMs.mean], peakParticles:[b.peakParticles,a.peakParticles],
    meanVisible:[b.visibleEnemies.mean,a.visibleEnemies.mean], meanEnemies:[b.enemies.mean,a.enemies.mean],
    navigationMs:[b.navigationLoadMs,a.navigationLoadMs], startRenderMs:[b.firstRenderSubmitMs,a.firstRenderSubmitMs],
    finalJSHeapBytes:[b.endHeapBytes,a.endHeapBytes]};
});
const summary={beforeHash:before.sourceSha256,afterHash:after.sourceSha256,browser:before.browser,seed:before.seed,
  measuredFramesPerTrial:before.measuredFrames,artBytes:[before.artBytes,after.artBytes],
  methodology:before.methodology,rows};
fs.writeFileSync(output,JSON.stringify(summary,null,2)+'\n');
console.table(rows.map(r=>({scene:r.scene,FPS:r.fps.join(' → '),p95:r.p95RenderMs.join(' → '),low:r.low1.join(' → ')})));
