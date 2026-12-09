# Visual acceptance and render pacing — 2026-12-09

Candidate: `7110cb640fa3418b45fc86c3303726774cd00759` (fix/visual-polish-stage-0).
Diagnostic runner: `f648c2966dd003e0d3d8e757e40c4a6b44085d65`. Ubuntu 24.04 pinned because Playwright 1.51.1 installation failed on ubuntu-latest (26.04).

## Evidence
- Full candidate regression: https://github.com/romabardinov-tech/dumpling-riot/actions/runs/48351332654 — unit, mobile bundle, Chromium, WebKit and final gate passed.
- Ten-world screenshots: https://github.com/romabardinov-tech/dumpling-riot/actions/runs/48351333016 — desktop and phone passed.
- Combat stress: https://github.com/romabardinov-tech/dumpling-riot/actions/runs/48351332591 — desktop and phone passed.
- Focused diagnostics: https://github.com/romabardinov-tech/dumpling-riot/actions/runs/48352053027 — both profiles passed.

## Focused render measurements

| Profile | Map | Original 120 intervals >25 ms | Repeat 60 intervals >25 ms | Repeat render submission P95 ms | Largest measured inclusive phase, mean ms/frame |
|---|---|---:|---:|---:|---|
| desktop | basement | 3 | 0 | 5.4 | directorAtmosphere 3.03 |
| desktop | foodcourt | 0 | 0 | 8.8 | drawEnemy 6.07 |
| phone | basement | 0 | 0 | 1.8 | drawEnemy 0.54 |
| phone | foodcourt | 0 | 0 | 1.3 | drawEnemy 0.49 |

Idle-before, repeat-render and idle-after P99 were 16.8 ms in all four cases (60 samples each). Desktop terrain cache source 3840x2160, logical 2560x1440, transform 2x; mobile source 2560x1440, transform 1x. drawSceneryCache submission on desktop averaged 0.032/0.017 ms; asynchronous raster/GPU work is not measured by this wrapper. Previous 64/120 basement misses did not recur at that magnitude; no causal attribution to CI or a specific render layer yet. Avoid lower graphics quality based on this evidence alone.

## Manual static visual review
Reviewed 20 initial combat screenshots (10 worlds x 2 profiles), 10 phone stress screenshots and six 3840x2160 terrain overviews from the actual artifacts. Main-world initial captures show the spawn area with most enemies out of frame. Stress fixtures are artificial radial crowds, not representative natural combat. Their HUD retains wave 1 while the fixture sets wave 100. Static screenshots cannot establish animation quality.

| World | Finding | Suggested scope |
|---|---|---|
| Kitchen | broad bland floor; walls and props concentrated at boundary | subtle floor wear and existing wall-side details, keep paths |
| Basement | strong blue ambience, repeating floor cells and large open sectors | local water stains, cable/pipe details; profile atmosphere first |
| Foodcourt | magenta haze and square floor patterns dominate center; shops at edges | reduce competing decorative contrast, local signage/table silhouettes near boundaries only |
| Factory | distinct industrial theme, repetitive modular panels | diversify visual wear and seams without geometry changes |
| Cemetery | conspicuous geometric central emblem and looping paths | review emblem contrast relative to combat warnings, retain navigational meaning |
| Forest | repeated ground marks and strongly drawn paths | soften unnatural repetition, retain traversability |
| Ash | warm identifiable terrain and braziers; edge labels clipped in desktop capture | evaluate regular name label bounds; preserve guardian phase and HP |
| Circuit | cool palette, distant dark mobs and cut-off edge labels | regular tag readability; keep warnings distinct |
| Mirror | purple palette and recognizable crystals; textured floor | retain warning contrast |
| Heart | high-frequency magenta organic texture | verify warnings with real fights; current stress warning rings are visible |

Mobile portrait: HUD and controls are separated from arena in captures; no observed overlap. In dense radial stress fixture hero marker visible but enemies, shots and rings overlap heavily; assess natural mid-density combat before changing effects. Portal warning circles remain visible in stress snapshots. No new gameplay, save, balance or collision change was made during this audit.

## Next acceptance work
1. Add natural and medium-density combat evidence (all heroes, all worlds, 25/50/75/100, real time simulation). Correct stale HUD in synthetic evidence; capture transitions and motion, not only stills.
2. Investigate clipped regular portal tags at camera boundary, preserving guardian health/phase and hazard priority.
3. Profile directorAtmosphere and drawEnemy in matched repeated desktop runs before optimizing. Establish actual GPU/frame costs with real devices.
4. Targeted art review of floor variation, markings and edge details; do not redraw full maps or alter maze geometry.
5. Native iOS/Android device verification, input, thermal and memory profiling, then release acceptance.

Status: automated candidate regression passed; static visual review completed for stated evidence; animation, natural play and physical device acceptance remain open. No merge to main.
