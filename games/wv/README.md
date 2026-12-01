# Ridgeline Roads (v5)

v5 adds 100 changes (numbered 601–700):
- a big visual upgrade: HDR bloom and colour grading, a live wind-blown grass field, sky reflections, sun glare and light shafts
- a driving career with fuel, ranks, achievements and daily challenges
- police, fire, ambulance and taxi modes with their own jobs
- a flyable plane and helicopter, and a free camera
- real weather and a real calendar, and a seasons time-lapse
- an atlas that zooms to street level, with waypoints

The full numbered list is in `CHANGELOG-v5.md`. The v4 list is in `CHANGELOG.md`.

To update a v4 site, unzip the v5 app zip over it. The map tiles and the `xtra/` folder are unchanged from v4.

A browser 3D driving and walking game across West Virginia, Kentucky, Maryland, Ohio, Pennsylvania and Virginia.
The roads, buildings, rivers, land cover, towns and named businesses come from OpenStreetMap (the six Geofabrik
extracts dated 2026-11-29). Elevation streams live from the public AWS Terrain Tiles (terrarium) dataset.

There are no edges inside the six states: the world loads in 1.9 km tiles around you as you drive or walk.

## Play locally

Any static web server works. From the folder that holds `index.html`:

```
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` straight from disk will not work, because browsers block
`fetch()` on `file://` pages.

## Put it on GitHub Pages

1. Unzip every `ridgeline-roads-*.zip` part into the same folder. Parts never overlap; together they make one site.
2. In that folder:
   ```
   git init
   git add .
   git commit -m "Ridgeline Roads"
   git branch -M main
   git remote add origin https://github.com/YOUR-NAME/YOUR-REPO.git
   git push -u origin main
   ```
   The site has a few hundred thousand small files, so use git (or GitHub Desktop). GitHub's
   drag-and-drop uploader only takes 100 files at a time.
3. On GitHub: Settings → Pages → Source: "Deploy from a branch", branch `main`, folder `/ (root)`.
4. The game appears at `https://YOUR-NAME.github.io/YOUR-REPO/` within a few minutes.

The `.nojekyll` file must stay in the root, or GitHub will try to run Jekyll over every tile and the build will time out.

## Controls

| Key | Action |
| --- | --- |
| W A S D / arrows | Drive or walk |
| F | Get out of the truck / get back in |
| Shift, Space | Run, jump (on foot). Space is the handbrake in the truck |
| M | Road atlas: search any town, click to travel |
| J | Take a delivery job between real local businesses |
| C | Camera: Chase, High chase, Hood, Cinematic, Orbit, Overhead, Drone, Side tracking |
| R | Back to the nearest road |
| N | Engine sound |
| G | Detail level: Low, Standard, High (desktop default, twice v3's detail range), Ultra. Remembered between visits; `?detail=0..3` in the URL overrides it |
| T | Time-lapse on or off (the clock starts at your real local time) |
| [ / ] | Move the clock an hour back or forward |
| V | Change the weather |
| H | Horn |
| L | Headlights on or off (they switch on by themselves at night, in fog and rain) |
| Tab | Mode menu: delivery truck, police, fire, ambulance, taxi, plane, helicopter, free camera, weather, calendar, seasons time-lapse |
| Z | Free camera (WASD to move, drag the mouse to look, Space and Shift for up and down, wheel for speed) |
| X | Hazards; lights and siren in the police, fire and ambulance modes |
| Q / E | Left and right turn signals |
| K | Cruise control |
| B (hold) | Look back |
| I | Logbook: rank, stats, challenges, achievements |
| P / O | Photo mode / save a photo |
| Y | Truck paint (more unlock as you rank up) |
| U | mph or km/h |
| 0 | Reset the trip meter |
| Esc | Pause |

### Flying

| Plane | Helicopter |
| --- | --- |
| W / S throttle, ↑ / ↓ pitch (↓ climbs), A D or ← → bank to turn | W / S climb and descend, ↑ / ↓ forward and back, ← → turn, A / D slide |
| F lands and gets out (or bails out in the air) | F lands and gets out |

On touch, the stick flies and the gas and brake pedals work the throttle or collective.

### Real weather and the calendar

The game asks Open-Meteo (free, no account needed) for the current weather where you are, and refreshes it every 15 minutes.
If you pick a past date in the mode menu, it uses that day's recorded weather. The seasons time-lapse loads three years of
recorded daily weather for the spot it is circling. Without an internet connection the game falls back to its own seasonal weather.

## What is in each place

Everything is generated from the map data at the spot you are standing:

- **Roads** of every class, from interstates to forest tracks and footpaths, with bridges, piers and rail lines.
- **Buildings** from OSM footprints with tagged heights where present; houses, barns, apartments and downtown blocks get their own colours and heights.
- **Land cover**: forests, farms, meadows, orchards, vineyards, cemeteries, golf courses, wetlands, quarries, pitches, construction sites, parking lots and lake shores each get their own scenery, and it changes with the season.
- **Street furniture and landmarks** read straight from the map: traffic lights, stop signs, crosswalks, bus stops, street lamps, hydrants, benches, power lines, wind turbines, water towers, masts, pumpjacks, silos, lighthouses, fences, ski lifts and more.
- **Region**: coal trucks, coal trains and coal barges in the coalfields; horse-and-buggies in Amish country; horses and plank fences in the Bluegrass; elk in the elk ranges; bears in the mountains; freighters on Lake Erie; fishing boats on the bay.
- **Traffic** fits the road and the hour: semis on interstates, buses that stop at mapped stops, taxis downtown, school buses at school times, emergency vehicles near their stations, tractors on farm roads; it obeys speed limits, signals and stop signs.
- **People** fit the place: students, shoppers, commuters, workers, joggers, dog walkers, hikers, anglers, kids at playgrounds, people waiting for the bus.
- **Businesses and named places** appear as signs as you approach, with cuisine, brand and address when the map has them. Gas stations get brand-coloured canopies; restaurants and motels get roadside signs with their real names; hospitals, fire stations, police, schools and post offices get their own vehicles.
- **Sky**: the sun, moon and stars follow your real clock and date, with weather that changes through the day.
- **Borders**: the HUD shows the town, county and state, with a welcome message when you cross a state line, county line signs and a message for each new county.
- **Calendar** (v3): what you see follows today's date and weekday: spring blossom, summer corn and fireflies, autumn pumpkins and leaf fall, Christmas tree farms, July 4th fireworks, Halloween trick-or-treaters, Sunday church traffic, Monday washing, Saturday yard sales and kids' games.
- **Opening hours** (v3): labels say whether a business is open now, and restaurants light their OPEN sign only while they are open.
- **Regional weather** (v3): lake-effect snow near Erie, fog on the ridges and the bay, summer afternoon storms, with snow, frost and puddles that build up on the ground.

### Phones and tablets

Touch controls turn on by themselves on touch screens (add `?touch=1` to the URL to try them on a desktop):

- The stick on the left steers, or walks and turns on foot.
- The pedals on the right are gas, brake/reverse and handbrake. On foot they become Run and Jump.
- Swipe the view to look around, pinch to zoom the camera, and double-tap to change camera.
- The tray has get-out, camera and atlas buttons. ⋯ opens the rest of the keyboard features, plus full screen.
- In the atlas, drag to pan, pinch or double-tap to zoom, and tap a town or a gold landmark star.

Phones play best held sideways. To play full screen without browser bars, add the page to the home screen.

## Data layout

```
index.html, config.js, js/        game code (three.js r160 included)
map.json.gz                       atlas: towns, major roads, state and county borders
tiles/14/{x}/{y}.json.gz          one file per z14 web-mercator tile (about 1.9 km)
xtra/index.json.gz, xtra/14/...    v4 extra features (memorials, falls, dams, bridges, stadiums, golf, runways, coasters...)
tools/                            the Python scripts that built the tiles from the .osm.pbf files
```

Tile files are gzip-compressed JSON. The game unzips them in the browser, so any static host works.

## Rebuilding from new OSM extracts

```
pip install osmium numpy pillow shapely
python3 tools/ext6.py state.osm.pbf db/state.sqlite        # once per state (parallel is fine)
python3 tools/merge.py world.sqlite db/*.sqlite            # merges and removes border duplicates
python3 tools/bounds.py state.osm.pbf bounds/state.json    # state and county borders
TDB=world.sqlite python3 tools/tile.py out                 # writes out/14/x/y.json.gz
python3 tools/mapbuild.py                                  # writes map.json.gz
python3 tools/ext_v4.py state.osm.pbf xtra-state.json     # v4 extra features, once per state
python3 tools/bin_xtra.py xtra xtra-*.json                 # writes xtra/14/x/y.json.gz and xtra/index.json.gz
```

Map data © OpenStreetMap contributors, available under the Open Database License. Terrain: AWS Terrain Tiles
(USGS 3DEP, SRTM, ETOPO1 and others).

## Custom map packs (OSM files)
python3 tools/osm2tiles.py maps/<name> file1.osm [file2.osm ...] builds z14 tiles and meta.json straight from OpenStreetMap XML (no database). Add the pack to config.js the way ?map=elk is wired, and it appears in the start page Map selector.
