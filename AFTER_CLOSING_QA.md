# After Closing / После закрытия (0.82.37)

Revises the rejected Night Ledger draft. Foreground palette, typography, controls and layout come from the exact 0.82.35 Windows package; the only visual change (apart from the release label) is a background for the home view. The kitchen hood, hooks, pot, cold-room doorway and floor reflection are authored SVG, approximately 7 KB, with no external requests, animation, or new overlay. Mobile portrait paints the same scene under the scrolling menu body. The previous splash stays absent. Other tabs and gameplay do not use the background.

Test plans: menu six viewport sizes, each submenu, start, pause and resume; computed foreground styles and geometry against 0.82.35; Chromium .35→.37 service-worker update, background decoding offline and old Kitchen wave 5 checkpoint resumed. Windows archive extracted and both HTML and SVG served at the actual local entry point. No native device testing or live multiplayer claims.
