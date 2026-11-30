# 3dShell16 doctrine status

`DOCTRINE.md` (same folder) is the standing directive for 3dShell16: an open-world, data-driven, GTA-class browser game platform with replaceable maps and content. This file tracks what is real. Only items verified in a browser run are marked Done.

| Doctrine area | Status | Notes |
|---|---|---|
| Map ingestion from OSM | Partial | `build_map.py` converts five OSM XML files to the game's map arrays; `osmkit/` reads PBF and XML, classifies 1,420 feature types, routes, and exports a metre-space scene JSON. The game does not yet load osmkit's scene format. |
| Start-location menu (all WV places) | Done (tested) | Every one of the 3,726 places can be chosen. A place inside the current map respawns the car there; any other place reloads the game with a map built around it (`?lat=&lon=&n=`). Tested by loading Charleston, Morgantown, Wheeling, Bluefield, Harpers Ferry and a remote hamlet, and by picking Elkview from the menu. |
| Region maps for the whole state | Done (tested), basic | `maps/tiles/` holds 4,548 tiles (about 24 MB) cut from the PBF by `project/tiles/build_tiles.py`. The game fetches the tiles around the chosen place and builds a 6 km map: roads, bridges flags, streams/rivers, woods, rail, parking, buildings with real footprints. Not covered: lakes and ponds (no water polygons yet), terrain height, interstates are drawn as primary roads. |
| Real businesses, schools, hospitals | Partial | Names and kinds from OSM are attached to the building they stand in or beside (restaurants, banks, gas, schools, hospitals, fire, library, town hall, post office, churches, shops, hotels). POIs with no building nearby are dropped, and the game's building catalogue has a fixed set of kinds. Trails, tolls, peaks, campsites and viewpoints are not placed. |
| Vehicles, traffic AI, race AI, Clendenin map | Done (earlier work) | Driving game core of 3dShell15/16. |
| Fifteen cameras, on-foot play, combat, missions, campaign, economy, inventory, OPPS, factions, interiors, properties, character creator, world/mission editors, save slots, audio engine, mobile controls | Not verified or not started | Do not assume present. Each needs its own pass. |

Not yet checked in region maps: Race Track mode, Rideshare and other job modes (job generators may rely on Clendenin landmarks), and frame rate on the busiest city maps (Charleston has about 12,700 road segments).\n\nNext steps: lakes and ponds, terrain elevation from peaks/ele tags, POIs without a building, then the doctrine systems one at a time.

## Menu rebuild (Nov 29)
All old menu screens (setup, title, map select, location select, race setup, pause, pages) were deleted and replaced by one hub: Play, Garage, World, Camera, Controls, Driving, Gameplay, Graphics, Audio, HUD, Accessibility, Progress & Data, Help. One layout for start, main menu and pause. Global search ( / ), keyboard, gamepad and touch navigation, phone layout under 760 px, settings saved to localStorage and importable/exportable.
Tested headless (desktop and 390 px phone): all pages render, launch, pause and resume work, zero page errors. Not tested: gamepad navigation, real-device touch, every individual setting's in-game effect.

## Road detail pass (Nov 29)
About 105 separate road features coded in roadDetail() (list in RD_NAMES): wear, patches, cracks, potholes, shoulders, edge lines, bike lanes, turn arrows, yield teeth, crosswalk edges and brick crosswalks, curbs and painted curbs, driveways, sidewalk joints, drains, manholes, hydrants, mailboxes, street name blades, crosswalk and warning signs, utility poles and wires, guardrails, delineators, bridge joints and lamps, dead-end barriers, cul-de-sacs, medians with trees, junction corner fillets, speed humps and work zones. Setting: Graphics > Road detail (Off/Low/Normal/High). 103 of them place on a Charleston region map and 101 on Clendenin; ruralLamp is not implemented and rumble, yieldTeeth and warnSign did not occur on every map. Visual only: no new collisions except hydrants, poles, mailboxes and guardrails. Not tested: performance on real hardware (Charleston map is about 3x the vertices), night and rain looks.

## WRC Rally mode (Nov 29)
Play > WRC Rally (new hub page). 196 countries (UN members plus Taiwan, Kosovo, Palestine), three generated stages each, 588 stages total. Each country has a biome (trees, ground colour, ruggedness, twistiness, climb) and a surface (tarmac, gravel, snow, sand, mud, wet variants) that changes grip. Fourteen famous rally countries are flagged as Featured with their usual surface. Stages are procedural from a seed per country and stage, not real roads.
Mode: real terrain height under the road (hills, camber, crests, jumps with landing damage), car pitch and roll follow the slope, gravity slows climbs, trees and rocks are solid, rough ground slows you, 5-second countdown, stage clock, four checkpoints with split vs gold pace, co-driver calls (direction, severity 1-6, distance, hairpins), R resets to the last checkpoint for +10 s, gold/silver/bronze targets, prize money, saved best times, DNF if the car is destroyed.
Tested headless: 40 countries build without errors, UI flow, start, drive, checkpoints, finish, results, return to the city. Not tested: all 588 stages individually, gamepad, performance on real hardware (about 0.1 to 0.3M vertices per stage), night stages, whether every stage is winnable (some steep snow climbs are hard with weak cars), and stage roads can occasionally overlap themselves.

## WRC rally expansion (visuals, controls, mode build)
Built in `games/3dshell16/index.html`, rally tab now has Quick Play, Location, Cars, Tuning, Team, Career, Controls, Visuals and Records.

What was checked (headless Chrome, software GL, one stage driven in Finland, no page errors):
- 100 visual options (`v_*`): every option's code path ran at least once in the test run (the event ones, sparks, landing dust, impact shake and finish camera, were triggered by forced damage, a forced landing and a teleport to the finish).
- 106 control options (`c_*`): every one is read by code that ran during the test.
- 102 mode-build features (quick play, location, car select, tuning, team, career, records): every one was reached by clicking through the menus.

What "ran" does NOT mean: it does not show that each option feels right or that its numbers are balanced. Not tested: gamepad, tilt and mouse steering, pace-note speech (speech synthesis is silent in headless), rumble, mobile, and long play sessions. Tuning "mass" is computed but not applied to physics. Rival times in the career are generated from the gold time, not simulated. Stages are still generated, not real roads.

## Sunday Driver: rides, mobile pad, handling, extras and length packs

Verified in headless Chrome (software GL, a few fps, so play was driven with teleports):
- Rides: bus, taxi, ambulance (paid), police all start, drive under autopilot, skip to the destination and let you get off. No page errors.
- Mobile drive pad: emulated touch at 844x390 steered, accelerated and released. Not tested on a real phone. Tilt permission and wake lock are untested.
- Handling pack: 100 `h_*` options (Steering, Throttle, Brakes, Traction, Body, Aids) on a new Handling page with presets. All 100 run at extreme and minimum values on free roam with no NaN and no page errors. "Ran" does not mean balanced: the numbers were not tuned by feel, and the presets are a first guess.
- Extras pack: 100 `w_*` stage visuals (road, objects, plants, sky, effects, car, HUD) under the Extras tab. All 100 are read by the build or per-frame code. Not visually reviewed on every biome.
- Length pack: 100 `L_*` options. Presets from 3 to 60 km, sections with their own surface, grip, tint, weather, shape profiles, landmarks, service parks, time limit. A 25 km stage with 5 sections and a 60 km stage with 10000 points built and ran with no errors. The 25 km stage is about 1.9M vertices with every extra on, so expect heavy load on weak phones. Long stages use wider point spacing and less detail.
- Not tested: gamepad, real-device touch, full-length drives (only teleports), long-session memory.
- Hospital and police station are synthetic road points when the map has no matching building.

## Input pack: 100 gamepad, keyboard and mobile options (i_*)

New Input page with presets, a live input readout and Gamepad, Keyboard and Mobile groups (100 in total).
Verified headless with 43 deterministic checks (scripted calls to the input function, a mocked gamepad, emulated touch) plus real key presses and real CDP touch: throttle, brake, steering, invert, dead zones, remaps, latch, debounce, last-key-wins, hold-to-grow, speed limiter, handbrake pulse and remap, both-triggers handbrake, right-stick and d-pad steering, vibration calls, reset button, touch wheel and pedals, tilt with invert, auto gas, coast brake, left-handed layout. Outputs stayed finite at every option's minimum, maximum and default. No page errors.
Not tested: a physical gamepad (only a mock with standard mapping), real phone tilt sensors, vibration hardware, wake lock, fullscreen and orientation lock outcomes (the calls are made, the browser may refuse them).
Defaults keep the previous feel except small keyboard ramps. "Ran" does not mean tuned.
