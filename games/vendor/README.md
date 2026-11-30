# Shared three.js engines for the 3dShell games

- `three.module.min.js` : three.js r160 (ES module). Used by 3dShell01, 03, 04, 05, 07, 08, 11, 14, 15 through an import map.
- `addons/` : the r160 post-processing files used by 3dShell07 and 3dShell08 (`three/addons/` maps here).
- `three.min.js` : three.js r128 (classic script) with the setColorAt patch from The 20' Room. Used by 3dShell06, 09 and 13.

All games load these from `../vendor/`, so the browser downloads each engine once and reuses it across games. Games 02, 10 and 12 use no library.
