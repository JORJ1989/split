# Hawaiʻi Trails

A browser survival-hiking game across the main Hawaiian islands, built from OpenStreetMap data and the State of Hawaiʻi's 500 ft elevation bands. It's pure WebGL2 with no libraries, and it runs on GitHub Pages as plain static files.

## Play

Push this folder to a GitHub repo, then enable **Settings → Pages → Deploy from branch (main, / root)**. To run it locally, use `python3 -m http.server` and open http://localhost:8000. It needs a web server; opening `index.html` directly from disk will not work.

Controls: WASD to move, Shift to run, Space to jump, E to interact, Q to drink, G to eat, F for the headlamp, R to rest, M for the map, J for the journal, C to switch between first- and third-person camera, T for a calendar (month grid, moon phase, sunrise and sunset), Esc to pause. Phones get an on-screen stick and buttons.

The top-left HUD shows a 12-hour clock, the calendar date (day 1 is 22 August), weather, temperature, humidity and wind. Wind blows from the NE trades, gets stronger on exposed ridges and in storms, drives cloud drift, plant sway and rain slant, and adds a little wind chill.

## Gameplay

- **Survival stats:** hydration, energy, stamina, warmth and health. Heat, climbing and running cost water. Cold comes from altitude, night and rain; Mauna Kea at night drops below freezing.
- **Water:** springs and taps are safe. Stream water needs a purification tablet, or you risk getting sick (Hawaiian streams can carry leptospirosis).
- **Food:** carried rations, plus foraging for strawberry guava, common guava, mango and ʻōhelo berries depending on the landcover.
- **Rest:** sleep at camps and shelters. Shelters also recharge the headlamp.
- **Terrain speed:** trails are fast. Rainforest, wetland and lava fields are slow off trail, and slopes over about 49° can't be climbed.
- **Discoveries:** about 3,000 OSM places (peaks, waterfalls, viewpoints, caves, heritage sites, beaches, springs and camps) earn XP. Walking most of a named trail completes it.
- **Fast travel:** camps, shelters and trailheads you've visited unlock fast travel, and inter-island flights cost game hours.
- **Progress:** 11 achievements, ranks from *Malihini* to *Trail legend*, saved in localStorage.

## Data format (`data/`)

| File | What it is |
|---|---|
| `index.json` | Pack list, 650 named trails (with trailhead + climb), ~3,000 POIs |
| `overview.bin` | gzip `HOV1`: 250 m heights (int16) + 250 m landcover for the horizon, map and ocean depth |
| `maplines.bin` | gzip `HML1`: simplified trails + main roads for the map screen |
| `packs/pX_Y.bin` | gzip `HTP1` pack of up to 4×4 tiles (16 × 16 km) |

Each 4 km tile (`HTT1`) contains:

- 67×67 heights (0.2 m units, row-delta coded, 62.5 m spacing with a 1-sample apron)
- 128×128 landcover classes at 31 m
- a string table
- polylines (trail / road / stream, class, name, SAC difficulty, named-trail id)
- buildings as oriented boxes

Coordinates are metres on a local equirectangular projection centred at 20.6°N, 157.5°W.

The client upsamples heights to a 31 m lattice with Catmull-Rom interpolation and noise. The mesh and the player physics both use that same lattice, so feet and trails sit exactly on the ground.

## Rebuild the data

These scripts need Python 3 with numpy, scipy and Pillow.

```
python3 tools/extract.py hawaii-latest.osm.pbf work/hi.pkl      # parse OSM (custom PBF reader, ~30 s)
python3 tools/terrain.py Elevation_Ranges__ft_.geojson          # heights + landcover rasters (~3.5 min, ~3 GB RAM)
python3 tools/tiles.py data                                     # write packs, overview, index (~30 s)
```

`terrain.py` interpolates height between each band polygon's lower and upper contour. It then lifts summits to OSM peak elevations and adds downslope erosion ridges and stream valleys (deeper on the older western islands). Landcover combines OSM polygons with a climate model: windward is wetter, there's a rain belt around 1,100 m, and alpine cinder sits above the trade-wind inversion.

## Credits

Map data © OpenStreetMap contributors, ODbL (https://www.openstreetmap.org/copyright). Elevation bands: Hawaii Statewide GIS Program. Terrain between the 500 ft contours is interpolated, so it is approximate.


## Controls and visuals (v2)

- **Movement** is velocity-based: smooth acceleration and braking (slipperier in rain, sand and cinder), uphill slows you, `Shift` sprints (with an FOV kick and a winded state when stamina hits zero), `X` / `Ctrl` crouches, `V` toggles auto-walk, `Space` jumps with coyote time, input buffering and variable height, and landings dip the camera. Gamepads work too: left stick moves, right stick looks, A jumps, Y switches camera, X/B/LB/RB use, drink, lamp, eat, L3 crouch, LT or L3 sprint.
- **Camera:** eye height and ground-follow are smoothed, bob follows real ground speed, and the third-person camera is spring-damped, pulls in so it never goes under the terrain, and the hiker turns to face the direction of travel.
- **Visuals:** soft sun-cast tree and rock shadows that stretch away from the sun, sun glow with streak and lens ghosts (hidden by terrain and cloud), a vignette, warm and cool colour grading, red edges when hurt and blue when cold, and wildflowers in the meadows.

## Expeditions, auto-hike and sound (v3)
- **Expeditions**: the start screen now lists 3,334 generated start maps in 12 categories (Classic Trails, Summit Pushes, Dawn Patrol, Lookout Quests, Waterfall Chasers, Beach Walks, Hidden Places, Spring Runs, Camp to Camp, Night Hikes, Storm Chasers, Marathons), with island filter, search, sort, and three seeded daily picks. Each has an objective, par time and a "stay healthy" bonus for up to 3 stars; some start at night, in a storm, or with an empty bottle. Catalog is built at load from `index.json` by `js/expeditions.js`.
- **Auto-hike (V)**: the hiker follows trails toward the objective (or cross-country around steep ground), drinks, eats, turns on the lamp and refills at springs. Any movement key or V takes over; it stops if health is low or water runs out.
- **Sound (N to mute)**: procedural wind, rain, footsteps, birds and night insects (`js/audio.js`). No audio files.
