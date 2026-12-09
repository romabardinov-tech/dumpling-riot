# Live combat frame pacing — follow-up audit (2026-12-09)

Evidence source: candidate commit [33c2f51](https://github.com/romabardinov-tech/dumpling-riot/commit/33c2f514011ec968b2817805e4225304d8026018); [Live simulation soak #48358266148](https://github.com/romabardinov-tech/dumpling-riot/actions/runs/48358266148); [Full candidate regression #48358266465](https://github.com/romabardinov-tech/dumpling-riot/actions/runs/48358266465). Both soak profiles passed 10/10 controlled scenes. At inspection, unit suites 84/84, Chromium and mobile-bundle passed; WebKit remained in progress. Do not equate functional PASS with a frame-pacing acceptance gate.

| Scene | Desktop render P95 (ms) | Desktop rAF P95 (ms) | Desktop >25ms / samples | Phone render P95 (ms) | Phone rAF P95 (ms) | Phone >25ms / samples |
|---|---:|---:|---:|---:|---:|---:|
| Kitchen 3 | 10.0 | 33.3 | 153/1625 | 2.8 | 16.8 | 2/1777 |
| Basement 12 | 8.8 | 33.3 | 164/1629 | 9.9 | 16.7 | 0/1794 |
| Foodcourt 99 | 11.2 | 33.4 | 820/1859 | 12.9 | 33.3 | 199/2486 |
| Slaughter 22 | 7.7 | 33.4 | 537/1261 | 4.1 | 33.2 | 87/1713 |
| Cemetery 17 | 9.2 | 33.4 | 352/1445 | 3.6 | 16.8 | 37/1763 |
| Forest 32 | 8.2 | 33.4 | 288/1512 | 3.7 | 16.7 | 11/1789 |
| Rift 25 | 1.8 | 16.8 | 41/1758 | 2.7 | 16.7 | 0/1798 |
| Rift 50 | 1.9 | 16.8 | 30/1771 | 3.1 | 16.8 | 0/1800 |
| Rift 75 | 2.1 | 16.8 | 52/1747 | 3.1 | 16.8 | 0/1799 |
| Rift 100 | 14.7 | 16.8 | 84/2613 | 3.0 | 16.7 | 1/2698 |

## Next acceptance work

1. Reproduce Foodcourt 99 and Slaughter 22 on desktop and phone separately (three repeats, equal duration/profile, fixed seeds where feasible). Retain per-scene counts; collect update/render P95/P99, rAF intervals, and browser trace, with lightweight profiling measured separately from timing baseline. Add Rift 100 desktop as a render P95 outlier. Do not infer the cause from a shared CI runner; headless emulation is not a physical-device benchmark.
2. Attribute slow frames to update, terrain, enemy rendering, HUD, atmosphere, VFX, compositing or runner scheduling using actual traces. Use existing hooks and avoid new per-frame production allocations. Only optimize measured bottlenecks; require equivalent seeded pixels where applicable and unchanged mechanics, enemy IDs, balance, and warning order.
3. Proposed diagnostic target for repeated controlled 60 Hz runs: rAF P95 near 16.7 ms, >25 ms share below 5%, no material P99 deterioration; treat this as a proposed target, not a certified physical-device requirement. Compare like-for-like runs before enforcing CI thresholds.
4. Animation visual evidence: current live soak saves only one terminal screenshot per scene, not continuous animation evidence; capture short time series across attack startup, contact, recovery and movement for each hero/enemy family; inspect head/body/limb/weapon attachment, occlusion and silhouette. The existing 10 scenes cover world/hero pairs, not every combination, attack or boss phase.
5. Current live soak only runs pause/resume assertions if final state is game; record coverage and explicitly restore a controllable game state or fail when pause check is skipped. Current test records frame percentiles but does not assert a pacing threshold. It uses invulnerability, synthetic wave setup, English, headless Chromium and automated movement, so it is not balance, manual-play, native-device or localization acceptance.
6. Re-run the regression gate plus native device and manual-play checks before release. Leave main unchanged.

Documentation-only commit: current CI workflows cancel in-progress runs on matching source/test pushes. No game logic or test implementation changed in this audit note.
