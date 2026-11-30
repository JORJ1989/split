# 3dShell16 doctrine status

`DOCTRINE.md` (same folder) is the standing directive for 3dShell16: an open-world, data-driven, GTA-class browser game platform with replaceable maps and content. This file tracks what is real. Only items verified in a browser run are marked Done.

| Doctrine area | Status | Notes |
|---|---|---|
| Map ingestion from OSM | Partial | `build_map.py` converts five OSM XML files to the game's map arrays; `osmkit/` reads PBF and XML, classifies 1,420 feature types, routes, and exports a metre-space scene JSON. The game does not yet load osmkit's scene format. |
| Start-location menu (all WV places) | Partial | Done: menu with 13 cities, 71 towns, 303 villages, 3,339 hamlets, search, respawn at the pick. Only Clendenin has roads in the built map, so every other place is listed as "No road yet". |
| Real businesses, schools, hospitals, trails, water, tolls from the WV extract | Not started | Counts are known; none are placed in the game yet. Needs maps generated per region. |
| Vehicles, traffic AI, race AI, Clendenin map | Done (earlier work) | Driving game core of 3dShell15/16. |
| Fifteen cameras, on-foot play, combat, missions, campaign, economy, inventory, OPPS, factions, interiors, properties, character creator, world/mission editors, save slots, audio engine, mobile controls | Not verified or not started | Do not assume present. Each needs its own pass. |

Next steps in priority order: generate drivable maps for more WV regions with osmkit, convert osmkit scenes into the game's map format, then place real POIs.
