# Dumpling Riot — Kitchen District V2 · 3D test

Open `world/district/` on GitHub Pages or serve the repository over HTTP. Opening the HTML file directly does not load the WebGL modules. The existing 2D game stays at the repository root.

This test uses the Kitchen District V2 room plans and art prepared for Astra, not the previous single-room prototype. It adds a playable Scar, a third-person follow camera and the existing room-streaming and collision controller. It does not add combat targets, enemy AI or damage.

| Input | Action |
|---|---|
| WASD or arrows | Move relative to the camera |
| Hold R / Shift | Run / sprint |
| Mouse after clicking the canvas | Look |
| Mouse wheel | Move the camera closer or farther |
| Space | Jump |
| Left Alt | Dodge |
| Left click, F or 1 | Basic sword attack |
| 2 / 3 / 4 | Two-hit combo / three-hit combo / ultimate |
| G / C | Heavy attack / dodge attack |
| Right mouse | Combat camera |
| V | Switch camera shoulder |
| E | Interact |
| M / Tab / Esc | Map / bag / pause |

On touch screens, use the onscreen stick and buttons; drag the scene to look around.

Scar uses the approved native 3D model with the original sword, not the experimental armor or the larger G1-only sword. The runtime GLB keeps the rig, baked color, attachment and 17 animation clips. Blender source files are not changed by export. The 3D test does not share 2D saves or settings.

Auto graphics favors frame rate: it uses the low geometry and texture profiles, skips dynamic shadows, and can lower rendering resolution under load. Use the in-game Graphics button to choose a fixed preset.

Stationary attacks lock displacement until their clip ends. Dodge variants and the lead-in to the dodge attack use the authored root path, still subject to the room collisions. The attack and ultimate are animation demonstrations, not enemy damage logic.
