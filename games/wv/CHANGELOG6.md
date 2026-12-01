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
