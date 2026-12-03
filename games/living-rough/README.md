# Living Rough — Part 1 (v0.6.0)

A 3D survival and life simulator about being homeless in a modern city. Three.js, plain JavaScript modules, no build step, every asset generated in code.

This is **Part 1 of a numbered series**: a playable foundation. See "What is and is not in Part 1" below.

## Run it locally
ES modules need a web server (browsers block them from `file://`):

    cd living-rough
    python3 -m http.server 8000      # then open http://localhost:8000

Or open `dist/living-rough.html` — the single-file build. Both load Three.js r160 from cdn.jsdelivr.net, so the first load needs a connection.
To make it fully offline, download `three.module.js` (r160) into the folder and point the `importmap` in `index.html` at `./three.module.js`.

## Deploy to GitHub Pages
Push the folder contents to a repository, then Settings → Pages → Deploy from branch → `main` / root. `index.html` and `js/` are all it needs.

## Controls
| Key | Action |
|---|---|
| W A S D | Walk |
| Shift | Brisk walk (costs energy) |
| X | Toggle slow, careful walk (Ctrl is avoided: Ctrl+W closes the tab) |
| Mouse | Look. Click the view to capture the mouse, or hold the button and drag |
| Arrow keys | Turn the camera |
| Mouse wheel | Zoom (three distances) |
| C | First / third person |
| E | Interact (doors, bins, benches, people); also stops sleeping or waiting |
| G | "What can I do here?" — ask for change, busk, rest, sleep |
| H | Hint: your most urgent need |
| Tab or I | Inventory |
| J | Journal (goals, people, places, appointments, log) |
| M | City map |
| Esc or P | Pause, save, load, settings |
| 1–9 | Pick a numbered option in any panel |

## Visual overhaul (0.6)
Built from a 100-item list. Everything is still generated in code. **None of it has been seen in a browser**: the automated tests prove the code runs, not that it looks right. Graphics quality **Low** skips the city detail layer if it runs slowly (applies when a game is next started or loaded).
- **People**: knees and elbows, hands and feet, round heads, faces with four expressions driven by your condition, hair styles and colours, varied heights and builds, children and older people in the crowd with their own gaits, poses that blend, heads that turn to what you can use, swaying packs and coats, clothes that darken when wet and show dirt, a bedroll on your pack, umbrellas, carried bags, phones and coffee, breath in the cold, and a distinct look for each named character.
- **Buildings**: plinths, cornices and floor bands; pitched roofs and chimneys on houses; vents, aerials, AC units and water tanks on flat roofs; drainpipes; shop display windows that glow at night; a painted sign for every shop, neon downtown and on bars; fire escapes; porches, steps and hedges; boards and graffiti on empty buildings; roller doors and loading docks; scaffolding; windows that light up in stages at dusk and go dark through the night; flickering televisions; awnings that flap in wind; towers tinted by the sky.
- **Streets**: kerbs, traffic lights that cycle (cars stop on red), street-name signs on the corners around you, manholes and grates, puddles in the wet, litter, autumn leaves, footprints in snow, posters, chalk drawings, parked cars and vans (solid), bench backs and bin lids, back-alley doors and crates.
- **Nature**: three-cluster trees that sway and change with the season (bare in winter), park grass, flowers, reeds, a riverside railing, pigeons that scatter, two stray cats and a dog, gulls over the river.
- **Vehicles**: wheels, cabins, head- and tail-lights, headlight pools; vans, taxis, trucks, police cars and ambulances with flashing bars; buses with wheels, sliding doors and a readable destination sign; exhaust in the cold and tyre spray in the wet.
- **Light and sky**: lamp glows and light cones in fog, some lamps broken or flickering, drifting clouds with ground shadows, more stars, moon phases, warmer sunrise and sunset, a colour tone per season and per district, shinier wet streets, lightning with thunder.
- **Weather**: rain splashes, drips from awnings, snow on roofs and parked cars, thicker fog by the river, steam from grates, campfire smoke and sparks.
- **Interiors**: wall finishes (paper, tile, paint, brick, panelling), skirting, windows that show day, dusk or night, chairs with backs, tables with legs, clutter, coats on hooks, standing lamps, and a street door that swings.
- **Interface**: a drawn icon for every item and stat, pictograms in the corner-map markers, paper textures on the journal and maps, floating icons over things you can use, a blur when exhausted and raindrops on the view.

**Stand-ins rather than the real technique:** glow sprites instead of true bloom; dark halos at building bases instead of true ambient occlusion; sky-tinted towers instead of real reflections; puddles fade in and out rather than grow; summer heat is a bleached colour grade, not a shimmer; cloud shadows fall on the ground only; headlights pool on the road rather than sweeping walls; doors swing indoors only (the street side still fades).
**Not built:** hills and slopes, and curved streets. The city, its collision, buses and traffic all assume a flat grid; that needs a new city generator, not a visual layer.

## Phone calls, units
- **Phone app**: needs a phone and a SIM. Ring people you have met (Dev, Lucía, Tasha at the office, Owen at the library desk; Marguerite and Ray have no phone) and any place you have found. Places give hours and what is possible there now; the Outreach Office, Benefits Office and Job Center can settle some steps by phone. Four minutes a call.
- **Every screen opened from the phone** (map, buses, journal, pockets, save, load, settings, help) is drawn inside the phone with Back and the home bar.
- **Temperature** is in °F by default; switch to °C in Settings.

## Seeing things happen (0.5)
- **Every timed action is shown.** Your character walks to the right spot and does it: sits on an actual chair, bench, pew, booth or stool; lies on an actual bunk, camp bed or motel bed; eats with a bowl, drinks from a cup, reads a book, writes, washes at a sink with running water, showers, swims lengths, wipes tables, carries crates. Rules are in `js/staging.js` (label → pose, place, prop, effect); poses in `js/poses.js`; the engine in `js/stage.js`.
- **Instant actions get a short gesture** (reach, sip, bite, rummage, knock) and the member of staff reaches back.
- **Work is shown on location**: day labour on a building site, kitchen shifts at a restaurant sink. You come back out where you went in.
- **Queues move** at the shelter desk, soup kitchen, job centre, food bank, benefits office, post office, gurdwara and bank. When an action involves queueing you join the back and shuffle forward.
- **Staff turn to face you** when you come near; seated people look around.
- **Minigames**: sorting the delivery (food bank), twenty-one for matchsticks with Stan (community centre), scrubbing trays (gurdwara), plus busking. Each can be skipped; how you do scales the morale you get. Code in `js/minigames.js`.
- Actions take 6–18 real seconds so there is something to watch. **Hold Space to run them four times faster.** Menus for services dock to the right so they do not cover your character.
- Limits: the figures are blocky and have no knees or elbows; walking to a seat is a straight line and can clip furniture for a moment.

## The phone (pause menu)
Esc or P opens a phone. Home screen: clock and weather widgets, then apps — Game, Map, Buses, Journal, Pockets, Weather, Calendar, Clock, Save, Load, Settings, Help, Quit. Tap an app (or press 1–9); the bar at the bottom, or Esc, goes back one level.
- **Weather**: now, "feels like" in what you are wearing, whether your clothes are wet, the next 12 hours if the weather holds, the coldest point in the next 24 hours, whether the warming centre should open, and the season's odds.
- **Calendar**: the 28-day year (four one-week seasons) with today marked, everything coming up (appointments, documents ready, decisions, rent, benefit payments, locker expiry) and the weekly fixtures.
- **Clock**: time, sunrise and sunset, daylight left, your next appointment, and every place listed as open (until when) or closed (opens when).
It is a generic phone layout drawn for this game, not a copy of any real phone's artwork. Code in `js/phone.js`.

## Buses
On by default; switch off in Settings → Buses (applies immediately, remembered).
- **Three numbered lines between named terminals**, generated per seed: Line 1 Crosstown North and Line 2 Crosstown South run east–west through Old Town, the Services Hub and Downtown; Line 3 North–South runs from the residential north, through the hub and the camp, over a bridge to the Rail Yard. Lines share hub stops so you can change. Buses run out to the far terminal, lay over 6 minutes and come back; they do not circle.
- 32 stops: one beside almost every service, one at the camp. Every stop is on at least one line.
- **Timetable (press B, or Pause → Bus timetable, or the departure boards in the bus and rail stations):** pick a line and direction; every stop is listed in order with its next four departure times and the lines you can change to there. Each stop's own panel (E) shows the next three buses per line and destination.
- Buses leave each terminal about every 18 minutes from 6 AM to 8 PM, half as often early and late, a quarter as often overnight. A bus waits 2 minutes at each stop.
- Wait at the stop (time runs on until the bus pulls in), then pay $2 (`busFare` in `js/data.js`) or ride without paying (an inspector may board at any stop: fine up to $10 and you are put off).
- On board the camera follows the bus. **E** pulls the cord: off at the next stop (or at once if standing at one). **Click or Space** skips to the next stop. Everyone gets off at the end of the line.
- 10 PM–4:30 AM: pay to ride until morning. Warm, poor sleep.
- Game time is compressed, so a ride costs game time in proportion: end to end is roughly 3–4½ game hours (3–4½ real minutes at the default day length, or seconds if you skip). Walking the same distance takes about four times as long.
- Speeds, dwell and headway: `BUS` in `js/buses.js`. Line shapes: `busLines()` in `js/citygen.js`.

## The 20 places added in 0.4
Each has its own building, sign, door, opening hours, interior and things to do (`js/places.js`, `js/interiors2.js`, data in `SERVICES`):

| Place | Hours | What it is for |
|---|---|---|
| Eastside Food Bank | Tue/Thu/Sat 10–2 | Weekly parcel (needs ID, an address or having met Tasha), tea, volunteering |
| Public Restroom | Daily 7 AM–9 PM | Free wash and water; some days locked or out of order |
| Westgate Leisure Centre | Daily 6 AM–10 PM | $8 day pass: hot shower and swim; water fountain |
| Mill Lane Community Centre | Mon–Sat 9–5 | Free tea, card table, noticeboard odd jobs, Wednesday lunch, phone charging |
| St. Anne's Hospital | Always | A&E when ill (4-hour wait), waiting area, chaplaincy meal voucher |
| Central Police Station | Always | Report a theft (waives the records fee), lost property |
| Old Town Post Office | Mon–Sat 9–5 | General delivery, letters home with replies, benefit payments without a bank |
| Northgate Bank | Mon–Fri 9–5 | Account (ID + address): money safe from theft, counts towards savings and rent |
| City Hall | Mon–Fri 9–7 | Records office (birth certificate), public comment Wednesdays 5–7 |
| Harbour Backpackers | Always | $15 dorm bed with ID, shower, guest kitchen |
| Starlite Motel | Always | $38 room: a full night's sleep and a bath |
| QuikFuel Gas Station | Always | Cheap coffee and hot dogs, customer restroom, a heater at 3 AM |
| Community Fridge | Always | Take one thing a day; leave food for others |
| Gurdwara Sahib | Daily 6 AM–9 PM | Langar: a free meal 11–3 and 6–8; help wash up; chai |
| Union Rail Station | 5 AM–1 AM | Warm concourse, doze until it locks, a ticket out of the city |
| Benefits Office | Mon–Fri 9–4 | Claim → 5 days → approved or refused → appeal → $45 every Monday |
| St. Brendan's Hall (Warming Centre) | 8 PM–8 AM, cold nights only | Camp bed, soup, radiator, blanket. Opens in winter or when it nears freezing |
| Regent Cinema | Daily noon–midnight | $6 for two hours of being left alone |
| City Museum | Tue–Sun 10–5 | Free and warm; galleries, local history, restrooms |
| Lock-Up Self Storage | Daily 7 AM–8 PM | $5 a week locker for up to 12 items |

## Buildings and interiors
Every building has a door and a ground-floor interior (about 1,050 per city), built when you walk in:
- **Services** (33): hand-planned rooms. The shelter has bunks, lockers, a TV room and showers; the library has stacks, computers, reading tables, a fountain and Owen at the desk; and so on. Counters open the same service menus as before.
- **Shops** (10 types: café, bakery, thrift, hardware, pharmacy, barber, bar, books, takeaway, grocer) with their own opening hours, counters, seating and customer-only restrooms. Data in `SHOPS` in `js/data.js`.
- **Offices** (lobby, guard, lifts), **apartment blocks** (stairs, mailboxes; you can sleep under the stairs, at a risk), **working warehouses** (staff move you on), **disused warehouses** (unheated; sleep, search, find notes; sometimes boarded up), **houses** (knock: no answer, turned away, given food, offered work, or now and then invited in for tea) and **empty houses** (sleep and search).
- Layouts are generated from the seed in `js/interiors.js`; drawing is in `js/interior3d.js`. Each interior is its own scene, so the city is not drawn while you are inside.

## Maps
- **Bottom-right map**: 500 m around you, north up. Every service (short name, greyed when closed), bus stops (blue B), the bus lines with buses moving on them, landmarks, places to sleep you have found, and your goal (ringed, or an arrow at the edge when off the map).
- **M**: your own map, which fills in as you discover places.
- **The whole city map** (from M, or Pause → View the whole city map): every service with hours and open/closed status, landmarks (Clock Tower, Water Tower, the encampment, bandstand, fountain, the three named bridges), street names, district names, the three bus lines in their colours with buses moving on them, stops, known sleeping spots, and you. Drag to pan, wheel or pinch to zoom, hover any building for its name, address and hours, click a legend entry to jump there.

## How you got here
56 backstories in six groups (Housing; Work & money; Family & home; Health; Leaving & systems; Disaster & bad luck), or "Surprise me". Each sets starting money, items, a keepsake, sometimes a contact who already knows you, and which documents you still have (ID skips the first Way Out step; a birth certificate shortens it). Your story appears on the opening card, in the journal and on the ending screen. Edit them in `js/backstories.js`.

## Seed and day length
- **Seed:** New Game → "City seed". Numbers are used as-is; text is hashed. The seed is shown on the pause screen and the map.
- **Day length:** Settings → "Length of a day" (12, 24 or 48 real minutes). Default 24.
- **Balance:** all tuning numbers, prices, opening hours, items and dialogue are in `js/data.js`.

## Project layout
    index.html        page, styles, import map
    js/core.js        seeded RNG, helpers
    js/backstories.js the 56 starting stories
    js/buses.js       bus lines, timetable and positions
    js/figures.js     people: joints, faces, hair
    js/citydetail.js  the city detail layer
    js/life.js        animals, particles, floating icons
    js/icons.js       item, stat and map icons
    js/poses.js       body poses
    js/staging.js     which pose, place and prop each action uses
    js/stage.js       moves and poses your character during actions
    js/fx3d.js        hand props, water and steam
    js/minigames.js   the three action minigames
    js/phone.js       the phone pause menu and its apps
    js/places.js      what you can do at the 20 places added in 0.4
    js/interiors2.js  their interiors
    js/interiors.js   interior layouts for every building, collision
    js/interior3d.js  draws an interior
    js/mapview.js     the whole-city map
    js/data.js        content and tuning (items, services, people, dialogue, endings)
    js/citygen.js     procedural city layout, collision
    js/sim.js         simulation: time, weather, stats, services, sleep, people, the Way Out
    js/world3d.js     Three.js city, sky, weather, crowd, traffic
    js/player.js      character and camera
    js/audio.js       Web Audio ambience, footsteps, score
    js/ui.js          HUD, panels, journal, map, menus, busking
    js/main.js        loop, input, save/load
    tools/build.mjs   node tools/build.mjs → dist/living-rough.html
    tests/selftest.mjs  node tests/selftest.mjs (headless logic checks)
    tests/maps.mjs      node tests/maps.mjs (all six maps and the 100 newer items)
    js/maps.js          the six maps: land shape (a 16 by 16 grid of letters), climate, districts, places, transport, people
    js/terrain.js       each map's scenery: sea, desert, forest and peaks, fields, car parks and freeway
    js/items2.js        the 100 newer items

## What is and is not in Part 1
**In:** seeded 2×2 km city with six districts, river and three bridges; day/night, seven weather types, four 7-day seasons; seven interacting survival stats, illness, wetness, hospitalisation, optional permadeath; pocket/backpack inventory with spoilage and layered clothing; 13 services with real opening hours; asking for change, busking minigame, cans and scrap, day labour, pawning; sleeping spots with hidden safety/warmth/police values, shelter bed lottery, night events; six named characters (three full quest lines: Marguerite, Big Ray, Dev; shorter threads for Lucía, Owen, Tasha); encampment standing; the full eight-step Way Out with appointments, waits and setbacks; five endings (Housed, Left the City, Stayed with the Community, Taken In, and death under permadeath); journal, map, minimap, hint key, six backstories, three difficulties; 3 save slots plus morning autosave; procedural audio.

**Not yet (later parts):** upper floors of buildings, the cart, pets, crafting, skills, phone calls, policy events, gentrification, sweeps, the wider NPC cast and side quests, chess/cards/fishing, post-processing, gamepad and touch controls, key remapping, photo mode, the housed chapter, PWA, mod loading, hills and curved streets, chunk streaming (the whole city is instanced and drawn at once). Most of addenda A1–A300 fall here.

## Verification status
`tests/selftest.mjs` passes: 40 seeds generate every service with reachable doors; dialogue graph has no broken links or over-long lines; 18 simulated weeks (6 backstories × 3 difficulties) keep every stat in bounds; opening hours; save/load round trip; the Way Out walked end to end to the Housed ending; three quest lines and the Community ending.
`tools/smoke.mjs` (dev only; it needs a stub `node_modules/three`, not shipped) ran the real game modules against a stubbed Three.js and DOM and exercises every panel, service action and conversation without errors.

**The build environment had no browser and no network, so the game has not been rendered or played in a real browser.** Frame rate, visuals and feel are untested. Please treat first launch as the first real playtest.
