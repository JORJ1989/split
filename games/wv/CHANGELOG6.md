# Ridgeline Roads v6
- New start menu: State (default WV) → City → Exact location (landmark, street, business), filters, quick starts.
- Game options on the start page: vehicle, on foot, time of day, season, weather, camera, graphics, sound, time-lapse.
- Demo mode: tours all landmarks with prev/next/jump, pause, day/night lapse and seasons lapse toggles.
- Atlas: rotate (⟲ ⟳, Shift/right-drag, two-finger twist), compass, street names on pick, "Street view & spin" orbit.
- Controls: stale focus on inputs/buttons no longer blocks keys; audio failure can't block starting; canvas takes focus.
- Truck: ride height keeps the body above road and terrain; culling disabled so it no longer vanishes.

## Missions, people and Christmas
- New modes: City bus, Airport shuttle (airport → hotels), Limo driver, Truck driver, each with multi-stop route jobs (J).
- Click any named building to be offered a job from that business (food/shop delivery, guest transfer, school run, lab samples, courier, freight, parcel).
- Route jobs: dwell at stops, passenger counts, comfort/cargo meters, speeding fines, tips, time bonuses, career stats; jobs expire if abandoned.
- People: skin tones, faces, hands, shoes, hair styles, beards, glasses, height/build variety and torso sway.
- 56 wandering NPCs with ~140 funny speech-bubble lines (Christmas and driving lines too); toggle in the pause menu.
- First person: eye height, head bob/sway, drag-to-look; walk speed ×1–×100 toggle with sub-stepped collisions.
- Christmas mode (pause menu): light strings on buildings, spiral lights on tall trees, 10 kinds of inflatables/scenes, night switch, snowfall levels up to blizzard, snow that sticks to the ground.
- Atlas: places-of-note layer, saved places, reverse route.

## Build a shack, money, map and fixes
- Build-a-shack (house6.js): buy from the lumber yard and hardware store (pause menu: Build a shack / shop), build on open flat ground you can afford, walk inside (collision, floor, roof hides), storage chest, sleep, save game. Shacks show on the minimap and atlas (🏠); "Go home" warps to the nearest one; "Continue saved game" on the start page.
- Start menu: Unlimited money option; start now asks "Real time and date or Morning?" (real time stays the default).
- Click the minimap to open the full map (pan, rotate, warp).
- Trails now warp you to the trail start and wait for ground to load; WASD/arrows walk, Shift runs.
- Map names for landmarks and places of note are symbols with the name on hover; job card is half size at the top of the screen.

## Calm Christmas lights, water, toggles
- Christmas mode rebuilt around calm displays: 14 colour themes (a different one per house, or pick one), slow glowing halos, light styles (calm / steady / twinkle / slow waves) and glow brightness in the pause menu; icicle drops, corner strands, tree wraps, lit roadside poles with swags, light arches over roads, ground light pools, 11 composed scenes and 15 new displays (glowing deer, sleigh, polar bear, angel, snowflakes, lamp posts and more).
- Water: new shader (layered domain-warped swells, whitecaps, sun glitter, sky reflection, turquoise shallows, drifting shore foam, rain rings, ice on lakes in snow). Waterfalls are now animated falls with a plunge pool, rising spray and rocks.
- Jobs and NPC chat bubbles are off by default; toggles in the pause menu. "Get out and walk (F)" button on screen and in the pause menu.

## v6.2: Elk River Valley map mode, speed and walking fix
- Walking fix: getting out with F threw an error every frame (a constant was reassigned in the walk code), so no movement worked in any mode. Fixed.
- New map mode "Elk River Valley": pick it in the Map selector on the start page (or open index.html?map=elk). Built only from the supplied OpenStreetMap files by tools/osm2tiles.py: 2,377 buildings, 919 road pieces, streams, power lines and 221 pylons, 117 hydrants, fences, land cover, named businesses, churches, cemeteries and hamlets. maps/elk/meta.json lists the tiles so empty areas are never requested. Start menu, demo tour and quick starts use only this area.
- Speed (load): service-worker cache for tiles, atlas and elevation; preconnect and module preload; nearest ring of tiles first then widened; NPC crowd joins gradually; shared files fetched once; custom packs skip tiles that do not exist.
- Speed (play): adaptive quality (steps the preset down if the frame rate stays low); no tile streaming while paused; minimap redraw slows when standing still; Christmas lights use fewer halos and no shadows on small props; houses skip work when none are built; water shader skips rain rings at a distance.

## v6.3: phone, mission route, gas cans, road upgrades
- Phone (📱 button under the stats card, or Phone in the pause menu): friends (Dana, Marcus, Gran, Big Tony, Priya, Eli, Jess, Coach Rudy) ring you with job offers every few minutes when you are free; Accept (or key 1) starts a job in the current mode, Decline (key 2) or let it ring (missed call). You can also call a friend to ask for work. Messages log, GPS to the nearest gas station, atlas, go home, cancel job, and a switch for friend calls. Finishing a friend's job earns a thank-you text and a cash bonus.
- Mission route: while any job or mission is active the minimap draws the drivable path to each waypoint along the loaded roads, one colour per leg (yellow, blue, pink, green, purple) with numbered stops. Mouse wheel on the minimap zooms its range.
- Gas: stations already refuelled you when you stop at one. Added red gas cans placed beside roads near you (more of them when the tank is low); drive or walk to one for +30% fuel. They show as red squares on the minimap.
- 15 road upgrades: asphalt speckle, tonal patchwork, tar cracks, repair patches, polished wheel paths, oil drips, gritty edges, lighter crown, paving seams, darker lane edges, worn and chipped line paint, sun-bleached paint, manhole covers, kerb storm grates, reflective road studs on main roads.

## v6.4 – Ride along
- New **ride along** (autopilot) mode: on the map, press 🅰 *Ride along: start here* on a place, then select a destination and press 🚗 *Ride along to here* (start defaults to where you are). Also under Pause → 🚗 Ride along.
- If the start is far away you are taken there first. Short rides follow the exact local roads; long rides follow the atlas road route across towns.
- Ride bar shows destination, progress, distance and ETA, with speed ×1/×2/×4/×8, camera cycle and Stop. Slows for curves and the arrival, then hands the wheel back.
- Not available while flying or in free-roam; walking mode puts you back in the truck first.
