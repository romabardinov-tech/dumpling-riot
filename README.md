# Dumpling Riot

**Current version: 0.82.39 · Wet Ceramic / Сырая плитка**

The home screen opens directly to hero, arena and mode selection, without the illustrated poster.

In touch portrait, combat captions wrap without covering the arena or the controls. On low-height displays they use the upper strip.

In touch portrait, the score, enemy count and objectives sit above the arena.

0.82.28 makes Skip easier to tap in landscape and clears the old gate notice after skipping.

0.82.27 keeps movement and aim labels above the weapon row in touch portrait.

[Play on GitHub Pages](https://romabardinov-tech.github.io/dumpling-riot/)

For a local Windows run, extract the full download and open Run-Dumpling-Riot.cmd. With Node.js installed, node serve.cjs also works. The local server listens on http://127.0.0.1:8095/; keep the same address and browser profile for existing local saves.

The 0.82.12 baseline includes the reworked Kitchen floor and mobile combat HUD, new weapon textures, and corrected character sprite layer seams. Mechanics and save format are unchanged.

0.82.19 updates the six arenas without changing collision, routing, or the save format. See [Districts QA](DISTRICTS_QA.md) for what changed and what was checked.

0.82.20 docks a one-line fear meter beneath the health and experience bars on touch screens. The mechanic itself and the desktop HUD are unchanged.

0.82.21 improves touch raster scaling and polishes the Basement pump, Industrial Maw and Butcher. See [Worklight QA](WORKLIGHT_QA.md).

0.82.26 moves portal prompts off the arena in touch portrait. See [Clear Gate QA](CLEAR_GATE_QA.md).

0.82.25 docks the portrait rift scoreboard above the battlefield. See [Rift HUD QA](RIFT_HUD_QA.md).

0.82.24 removes stable-frame layout reads without changing the combat view. See [Steady Frame QA](STEADY_FRAME_QA.md).

0.82.23 reclaims portrait combat space without shrinking touch targets. See [Open View QA](OPEN_VIEW_QA.md).

0.82.22 separates late portal warnings from decorative effects. See [Rift Signal QA](RIFT_SIGNAL_QA.md).
