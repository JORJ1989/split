# People in Elk River Valley Explorer

## What exists

| Part | Where | Notes |
|---|---|---|
| Character generator ("one rig, many people") | `people.js` (`HUM`) | Seeded JSON recipe → body, face, hair, clothing, gear. Same code builds the player, townspeople and the gallery. |
| Shared skeleton | `HUM.BONES` | 22 bones: root, hips, spine, chest, neck, head, eyes, jaw, and clavicle/upper arm/forearm/hand and thigh/shin/foot on each side. Proportions scale per recipe. |
| Mesh | `HUM.build` / `HUM.mesh` | Each person is one merged, rigidly skinned `THREE.SkinnedMesh`, so one draw call (plus shadow). About 3,000 triangles at full detail. All people share one material and one 512×256 pattern atlas (plain, denim, plaid, camo, knit, hi-vis, skin, canvas), tinted per vertex. |
| Animation set | `HUM.pose` | Procedural: idle (breathing, weight shift, glances), walk and run (phase advanced by distance travelled to limit foot sliding), sit, ride/drive, phone call, texting, talking (with jaw), wave, flinch, jump, fishing, umbrella. Blinking and look-at on the head. |
| Player | `crowd.js` (`AV`) | The old box mannequin is replaced by the saved recipe. A seated driver shows on open vehicles (ATV, dirt bike, side-by-side, Jeep). |
| Character creator | Pause menu → Character | Turntable preview with drag to rotate. Controls: body (height, build, frame, age), skin, hair, facial hair, eyes, glasses, outfit and colors, hat, backpack, umbrella. Saves to localStorage and exports or imports JSON. |
| Portraits | `HUM.portrait` | Studio headshot rendered from the 3D model. Used for the HUD badge and conversation box, and redone when the outfit changes. |
| Townspeople | `crowd.js` (`CROWD`) | Spawn out of the camera's view on nearby streets, footways and the rail trail. Density depends on district, time of day and weather. Clothing depends on district, role, temperature and rain. They walk on the sidewalk side, keep right, side-step you and each other, and stop to look at phones. Some stand and chat in pairs, walk in pairs, or rest on trail benches. They jump clear of a car coming at them, greet you, and look at you as you pass. |
| Conversations | T near someone | Portrait, name, and small talk or directions to the nearest named place, worked out from the real map. |
| Gallery | `people.html` | 100 generated people. Choose district, weather and animation; click a person for their recipe and portrait. |
| Config | `HUM.CFG` | Plain JSON: skin, hair and eye distributions, age bands, district → role mix, role → wardrobe weights, garment palettes. |

## Assets and licenses
There are no external assets. Every mesh, texture and animation is generated in code in this project, released with it. There are no Mixamo clips, scans, photos or third-party packs. No character is modelled on a real person.

## Budgets (as built)
- About 3,000 triangles per person at full detail. One draw call and one shadow pass each.
- Crowd sizes: up to about 34 people downtown at midday, 16 residential, 6 rural and 3 backcountry, plus trail users. Night, rain, storms and extreme temperatures cut this.
- The crowd simulation measured about 0.2–0.7 ms per frame for 7–13 agents in the headless test. That test uses a stubbed renderer, so GPU cost is not measured.
- Animation updates are staggered by distance: every frame under 35 m, every 2nd frame under 80 m, every 4th frame beyond. Shadows only within 45 m. People are hidden past about 190 m and removed past about 220 m, or past 175 m when out of view.

## Adding things
- **Clothing item:** add a type to `CFG.roles.*` weights and `CFG.colors`. If it has long or short sleeves, add it to `SLEEVE`; for a fabric pattern, add it to `TOPPAT`/`BOTPAT`. Give it geometry in `build()` if it needs a new shape (see `puffer`, `hivisvest`, `skirt`).
- **Animation:** add a `case` to `pose()` that returns per-bone Euler angles. Forward swing is +x for limbs; forward lean is −x for spine, neck and head.
- **Role or district:** add to `CFG.districts` and `CFG.roles`.

## Not done, and the closest thing built
These parts of the original brief were not built in this browser game:
- **Rapier, Web Workers and WebGPU:** the game uses three.js r128 on WebGL with its own collision code.
- **Ragdolls:** people flinch and jump clear instead.
- **Detailed bodies:** no 65–75 bone rig, no fingers, no facial morph targets or lip sync, no card hair, no cloth simulation. The rig is 22 bones, faces are modelled shapes, and there is a jaw flap while talking.
- **LOD chain:** no 40k-triangle hero LOD, no VAT/instanced crowd and no baked impostor atlases. There is one ~3k-triangle LOD with staggered updates and distance culling.
- **Navmesh and crowd scale:** no navmesh baker or ORCA avoidance. People follow real street and path centerlines with lane offsets, keep right and side-step.
- **Spawning:** people don't come out of building doors, they spawn out of view.
- **Traffic and schedules:** no crossing signals or daily schedules.
- **Crowd size:** no 300 visible / 1,500 simulated pedestrians. Clay and Kanawha are rural, and the crowd is sized to the place.
- **Animation polish:** no foot IK on slopes. Feet follow the body root to the ground. No enter or exit animations for vehicles.
- **Player look:** no shop wardrobes; the pause-menu creator is the wardrobe. No wet or dirty clothing, and no breath fog.
- **Ambient audio:** no crowd audio or voices. Greetings are speech bubbles.
