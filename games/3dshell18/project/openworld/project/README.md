# osm-pbf-parser

Turns OpenStreetMap `.osm.pbf` files into streamable 3D maps for the browser.
Node.js 18+, no dependencies, no `npm install`.

## Play anywhere (recommended)

1. Install Node.js 18 or newer (nodejs.org). Nothing else to install.
2. Put the state `.osm.pbf` files in `maps/`.
3. Start it: Windows `start-windows.bat`, Mac `start-mac.command`, Linux `./start-linux.sh`
   (or `node cli.js play maps --home lat,lon --lan`).
4. Open the printed address. Phones and tablets on the same Wi-Fi use the second address it prints.

The game opens on a start screen. **Play now** puts you in your car in the home driveway, facing
the road (home is set in the start scripts: `--home lat,lon` is the house, `--home-label` the address
shown). **Choose another location** opens the search instead.

The home coordinates for 7038 Elk River Road North were estimated from OSM: house numbers along
US 119 (5520, 7065 at the Academic Drive junction, 8657) put 7038 about 45 m before Academic Drive on
the even side, and the house is the nearest mapped building there. If that is the wrong house, change
`--home` in the start script, or drive to the right spot and use **Set home here**.

The first start indexes every town and landmark (about a minute for three states) and builds the
home base; later starts are quick. Press **L** (or Locations) to search any town, landmark or
street, or type coordinates, then pick one to warp there. A new area takes about 5–25 seconds to
build the first time and is cached in `game-cache/` after that. **Set home here** makes your
current spot home; **Go home** returns to it. Cash carries over between areas.

`--lan` lets other devices on your network connect; leave it off to keep the game on this computer.

Without a computer nearby, an offline copy works on any device:
`node cli.js export-html game-cache/worlds/<area> [more areas…] --out city.html` packs chosen
areas into one file (the first is home). It can warp only between the areas it contains.

### Controls

Press **?** in the game for the full list.

| | Keyboard (Windows, Mac, Linux) | Phone / tablet | Controller |
|---|---|---|---|
| Drive | W/S gas and brake, A/D steer, Space handbrake | left stick | RT/LT, left stick, B |
| Walk | WASD, Shift run | left stick (push far to run) | left stick, B to run |
| Look | drag mouse / trackpad | drag the screen | right stick |
| Get in/out | F | Door | A |
| Locations | L | Locations | Back / View |

Keys go by physical position, so AZERTY and other layouts work. Controllers using the standard
layout (Xbox, PlayStation, Switch Pro, most Bluetooth pads) work in Chrome, Edge, Firefox and Safari.
On iPhone, use Share → Add to Home Screen for full screen. The offline file needs iOS 16.4 or newer.

## Quick start (single areas)

    node cli.js find  new-jersey.osm.pbf "jersey city"
    node cli.js bake  new-jersey.osm.pbf --center 40.7178,-74.0431 --radius 800 --out worlds/jc --name "Downtown Jersey City"
    node cli.js serve worlds/jc                       # open http://localhost:8080/
    node cli.js export-html worlds/jc --out jc.html   # one file, opens without a server
    npm test

Viewer: drag to look, WASD move, Q/E down/up, Shift faster, V toggles street view.
On touch screens, use the on-screen pad.

## Play mode

In `serve` or an exported file, press P (or the Play button).

Press P (or the Play button). Controls:

| action | keyboard |
|---|---|
| drive | W/S gas and brake or reverse, A/D steer, Space handbrake |
| walk | WASD, Shift to run, drag to look |
| get out / get in a nearby car | F |
| put me back on the road | R |
| take or cancel a job | J |
| horn / mute | H / M |

Collides with buildings, signs, trees, barriers, water and bridge edges. Traffic keeps right,
follows one-way streets and mapped turn restrictions, queues, and stops at signalled junctions.
Signal phases are invented and the signal models do not change colour. Traffic has simple
car-following only.

- **Pedestrians** walk the pavements, dive out of the way, and get up after being knocked down.
- **Police:** knocking someone down or ramming cars earns up to three stars. Stop near police for
  three seconds and you are arrested (fine up to $100). Stay out of sight for 18 seconds to escape.
- **Jobs:** pick up on one street, deliver to another before the timer ends. The minimap shows the
  route. Cash is saved in the browser if storage is available.
- **Damage:** crashes wear down the car's health bar. Below 40% it smokes; at 0 it is wrecked
  and you need another car (press F next to one). Stop at a green marker to repair. Markers are
  mapped gas stations and repair shops; where fewer than four are mapped, large parking lots are
  added. Repairs cost $1 per 2% of damage, or are free when you are broke.
- **Sound** is synthesised in the browser (engine, siren, horn, crashes, chimes).

There are no weapons, story or interiors.

Physics and traffic are in `viewer/sim.js`; pedestrians, police and jobs in `viewer/city.js` (both
have no DOM and are tested under Node); sound in `viewer/audio.js`; models in `viewer/models.js`.
Where a mapped road runs through a building outline, `roads.json` lists `openings` so cars can pass.
Worlds baked with an earlier version should be baked again.

## World folder

| file | contents |
|---|---|
| `manifest.json` | origin, bounds, tile list, spawn points, attribution |
| `tiles/i_j.glb` | glTF 2.0, vertex colours, one named node per layer |
| `tiles/i_j.json` | building footprints and barriers (collision), props, named places |
| `roads.json` | drivable graph with 3D points, names, one-way, speed, turn restrictions |

Coordinates are metres: +X east, +Y up, +Z south (the three.js convention).

Layers: terrain, areas, water, sidewalks, paths, roads, markings, rail, barriers,
walls, roofs, trees, props.

Small rectangular houses get gabled or hipped roofs (OSM `roof:shape` is used when tagged,
otherwise the shape is chosen per building); everything else has a flat roof.

## Using it in your own engine

The tiles are standard `.glb`, so a glTF loader such as three.js `GLTFLoader` should
read them (only this project's loader has been tested). Flat layers are a few
centimetres apart: use polygon offset or a logarithmic depth buffer to avoid flicker.
Windows are drawn by the viewer's shader and are not in the GLB.

`viewer/client.js` is a standalone browser module:

```js
import { WorldStreamer, nearestRoad, geoToWorld } from './client.js';

const streamer = new WorldStreamer(manifest, read, { radius: 600, onLoad, onUnload });
streamer.update(x, z);              // each frame
streamer.buildingAt(x, z, y);       // collision
```

## What is real and what is generated

From OSM: footprints, road layout, names, water, land use, rail, barriers, and mapped
trees, signals, stop signs, lamps and hydrants.

Estimated or invented: untagged building heights (see `heightSource`), colours, road
widths, sidewalks, lane markings, scattered trees in parks and woods (`generated: true`
in tile data), bridge heights and ramps, and most roof shapes.

## Parser and 2D extract

    node cli.js info    file.osm.pbf
    node cli.js stats   file.osm.pbf
    node cli.js extract file.osm.pbf --center lat,lon --radius 1000 --out scene.json --svg preview.svg

```js
import { OsmPbfReader, extractArea, bboxAround } from './src/index.js';
for await (const el of new OsmPbfReader('file.osm.pbf').elements({ types: ['way'] })) {}
```

Reads dense and plain nodes, ways, relations, LocationsOnWays, optional metadata, and
raw, zlib or zstd (Node 22.15+) blobs. lzma, lz4 and bzip2 are rejected. Bad input
raises `PbfError`. Changesets are ignored.

`extract` JSON uses x = east, y = north (baked worlds use the 3D convention above).

## Limits

- Flat ground: OSM PBF has no terrain elevation.
- Tunnels and subways are not drawn.
- Ocean beyond mapped water polygons is not filled.
- A way or polygon crossing or surrounding the area with no node inside it is missed.
- One bake is limited to 4,000,000 nodes and is held in memory. There is no whole-state bake,
  and separate bakes have separate origins.
- The parser and baker are Node-only; the browser loads baked output, not PBF.

Map data © OpenStreetMap contributors, ODbL 1.0. Anything you publish must show this credit.

## Day/night and radio
Game time runs 1 hour per real minute (starts at your local time). T = +2 h, B = weather (clear/fog/rain). Street lamps,
headlights and lit windows come on at night. N (or RB / Radio button) cycles three generated
radio stations.

## Start location menu
Locations (L) opens a menu: pick a state (or all), then browse Cities, Towns, Villages, Hamlets,
Hospitals & clinics, Schools & colleges, Civic & emergency (fire, police, courts, post offices),
Shops/food/fuel, Churches, Parks/peaks/sights, and Airports/stations/lodging. Type to narrow a
list; click to warp. Needs the `play` server (all .pbf files in maps/). Only features that are
named in the OSM data are listed, so the counts come from your files, not a fixed list.

## OSM XML exports (.osm)
Put `.osm` files exported from openstreetmap.org in `maps/` next to the `.pbf` files. All of them are
merged into one "Detailed OSM export" map. Wherever it fully covers the area you warp to, it is used
instead of the state file, and the state files still cover everything else. Overlapping exports are
merged by element id (newest version wins).

## Traffic and people
Cars brake for people and police ahead of them, look 2.5 s ahead at crossings and merges, and never
drive into a queue. People step out of cars, wait at the kerb for passing traffic, keep space from
each other and stop to chat. The ground continues to the horizon, so the edge of the baked area
fades into fog; the map boundary itself cannot be driven or walked past.
