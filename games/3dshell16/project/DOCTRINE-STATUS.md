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
