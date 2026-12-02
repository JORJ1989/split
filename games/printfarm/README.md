# Print Lab + Print Studio

New in this version: an in-game slicer / model editor ("Print Studio") that feeds the virtual 3D printer.

**Flow:** PRINT STUDIO → pick your machine → add/edit models → SLICE → SAVE G-CODE and/or SEND TO PRINTER → START PRINT.

## Print Studio
- Machine picker (Creality Ender/K1 family, Prusa MK4S, Bambu A1 mini, generic). Bed size, speeds and temps follow the machine. The workshop printer is physically 300 × 200 × 200 mm, so larger machines are clamped (shown on the card).
- Models: the five Print Lab models, basic shapes, or import any STL (button or drag-and-drop).
- Edit: Move (drag on plate), Rotate (drag a ring), Scale (drag a corner), numeric position / rotation / size, Lay flat, Mirror, Arrange, Copy, Delete, Undo/Redo.
  Keys: M R S L A D, Del, Ctrl+Z / Ctrl+Shift+Z, Esc.
- Slicer: walls, top/bottom skins, infill %, speed, temps, layer height, prime line, retraction. Overlapping shells are merged. No supports yet.
- Preview with layer slider, time / filament / weight estimate.
- SAVE G-CODE downloads a .gcode file (real Marlin-style, corner origin) and stores a copy on the virtual SD card.
- SEND TO PRINTER loads it straight into the virtual printer (model ghost + exact toolpath playback).

## On the main screen
- G-CODE loads any .gcode from your computer (corner or centre origin; absolute or relative extrusion).
- SD CARD lists files saved from the Studio (load / download / delete).
- Tap FILAMENT to buy a spool (60 CR) when you run low.

## Files
- `editor.js`, `studio.css` – Studio UI + 3D editor (three.js)
- `slicer.js` – dependency-free slicer
- `machines.js`, `models.js`, `stl.js`, `sdcard.js`, `sdui.js`
- `gcode.js`, `print-effects.js`, `app.js` – original game, extended to play back custom G-code


## Farm View
Click FARM VIEW in the top bar, pick one of 4 layouts (farm.js), click machines to run them, double-click to enter one.
Serve the folder (e.g. `python3 -m http.server`) and open http://localhost:8000/ — or just open print_lab_farm.html (single file). Both need internet for three.js (esm.sh).
