# Narrow landscape rift HUD — candidate, not released

Baseline: 0.82.39, main 72e1b6a. Known defect: running-dimension score can cover attack warnings on 568×320 landscape touch screens.

Candidate: for active solo touch landscape up to 640 CSS px, when the compact dimension summary is visible, reserve a right-hand scoreboard rail outside the battle canvas. Keep score, enemies, dimension name, assault counter, time, loot and currency in their existing DOM; no gameplay, damage, timer, save, asset, or enemy-ID changes. The logical landscape projection remains 480×270; the visible canvas is smaller and shifted left. This is a trade-off, not yet a visual acceptance result. Normal arenas, portrait, portal invitations/return, and coop are outside the CSS selector.

Regression: browser-rift-landscape-audit.cjs is called by the existing Chromium/WebKit smoke workflow. Controlled fixtures enter real wave-75/100 portals, schedule actual warnings, capture screenshot and rectangles at 568×320 and 640×360, check scoreboard clearance against arena/controls, check logical projection and normal canvas restoration. These are not physical-phone or manual playthrough tests.

Status: code candidate and test authored. Runtime, screenshots, touch comfort, long locales, alternate control sizes, safe-area cutouts, and CI results must be verified before merge. No version/cache bump and no public deployment in this branch.
