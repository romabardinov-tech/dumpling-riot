# Candidate audit evidence — 2026-12-09

Scope: branch `fix/visual-polish-stage-0`, not a release or a physical-device certification. No balance, IDs, game mechanics, or main branch changes in this audit block.

| Evidence | Result | Run |
|---|---|---|
| Full regression after WebKit process isolation | Unit, Chromium, WebKit, mobile bundle and gate PASS | [48363121261](https://github.com/romabardinov-tech/dumpling-riot/actions/runs/48363121261) |
| Focused pacing | 24/24 scenarios (18 baseline, 6 traced); desktop and emulated phone | [48360535423](https://github.com/romabardinov-tech/dumpling-riot/actions/runs/48360535423) |
| Ordinary enemies | 768 frames, 24 types | [48362062502](https://github.com/romabardinov-tech/dumpling-riot/actions/runs/48362062502) |
| Special enemies | 768 frames, 24 variants | [48362488391](https://github.com/romabardinov-tech/dumpling-riot/actions/runs/48362488391) |
| Bosses and portal actors | 2080 frames, 65 forms | [48362862906](https://github.com/romabardinov-tech/dumpling-riot/actions/runs/48362862906) |
| Arena environment | 122 fixtures, 1024 frames including hazard overlay | [48363601812](https://github.com/romabardinov-tech/dumpling-riot/actions/runs/48363601812) |
| Side spaces | 34 scenarios, 272 frames | [48364457084](https://github.com/romabardinov-tech/dumpling-riot/actions/runs/48364457084) |
| Warning raster | 180 configurations, 1566 fully visible warning measurements, zero missing pixel signal | [48364333057](https://github.com/romabardinov-tech/dumpling-riot/actions/runs/48364333057) |
| Actual Web Audio | 32 cast/impact pairs, 3840 burst calls, voice caps, mute persistence, suspend/resume PASS | [48365570007](https://github.com/romabardinov-tech/dumpling-riot/actions/runs/48365570007) |
| Focused rig follow-up | 13 forms, 416 frames; 8/8 unique motion and attack frames in both directions, no crop border pixels | [48365740220](https://github.com/romabardinov-tech/dumpling-riot/actions/runs/48365740220) |

Hero evidence: corrected opaque-canvas RGB test passed 640 frames. Total original frame suite: 5552; focused follow-up adds 416 captures (5968 total captures, not unique poses or distinct animation clips). Initial low-variation results on 13 forms are not a reproduced animation defect after waiting for decoded layers, using role-specific event fixtures and advancing phase. Those three fixture variables changed together, so individual cause not isolated. Complete boss harness updated in `ed396af`; new run not yet confirmed. Assassin chapter III intentionally closes its ledger drawer; do not animate it merely to satisfy pixel uniqueness. Pelmage chapter II has 2/6 distinct downscaled room frames: inspect local fixture at game scale before changing it.

Warnings: pixel-difference evidence does not establish human-perceived contrast, independent visibility of overlapping warnings, or timing accuracy. Audio: real nodes and release checks, not listening quality or all actual attack paths. All frame evidence is controlled rendering, not real uninterrupted play.

## Remaining release blockers and priority
1. Inspect actual contact sheets/short clips at game scale for seams, hand/weapon attachment, plant/slide, recovery and direction; use representative live attacks, not synthetic pose events alone.
2. Review Pelmage chapter II at native object scale. Preserve intended static props and existing art.
3. Listen to attack/impact, warnings, ambience and boss cues; verify intelligibility during overlap.
4. Physical iOS/Android: 15–30 minute sessions, safe areas, input, background/resume, thermal and memory behavior, late-wave P95/P99. Real two-device co-op and full human playthrough.
5. Apply only reproduced fixes. Run full candidate gate and changed targeted checks again before any main merge; release signing/store verification remains separate.

No production renderer fix is justified solely by the earlier low-variation flag. Full regression green refers to the tested revision; the new diagnostic code must be verified independently.
