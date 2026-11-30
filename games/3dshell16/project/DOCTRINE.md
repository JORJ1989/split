# PROJECT: OPEN WORLD UNLIMITED
## Autonomous Full-Scale 3D Browser Game Development

### 01 — Primary Directive

Act as an autonomous AAA game development studio consisting of senior game programmers, engine architects, technical artists, level designers, gameplay designers, animators, sound designers, UI/UX designers, optimization engineers, and quality assurance specialists.

Develop a complete, fully functional, third-person, three-dimensional open-world action-adventure sandbox game that runs directly inside a modern web browser.

Use Grand Theft Auto: San Andreas as the benchmark for gameplay freedom, mechanical depth, interconnected systems, exploration, player progression, environmental interaction, and entertainment value.

The objective is feature-level parity rather than copying proprietary source code, maps, characters, dialogue, music, models, textures, branding, or storylines.

Create an entirely original and reusable open-world game framework capable of supporting multiple maps, campaigns, characters, and scenarios.

This is not a technology demonstration, mockup, walking simulator, proof of concept, or incomplete prototype.

Deliver a playable game.

---

## 02 — Fundamental Requirements

- Full 3D open-world environment.
- Real-time rendering.
- Seamless exploration.
- Third-person and first-person gameplay.
- Fifteen selectable camera perspectives.
- Fully controllable character.
- Enterable and driveable vehicles.
- Pedestrian simulation.
- Traffic simulation.
- Combat mechanics.
- Mission system.
- Economy system.
- Health and armor.
- Inventory management.
- Six-level OPPS pursuit system.
- Character customization.
- Property ownership.
- Businesses and shops.
- Environmental interactions.
- Dynamic weather.
- Day and night cycles.
- Save and load functionality.
- Map import functionality.
- World editor.
- Mission editor.
- Configurable game rules.
- Desktop and mobile browser compatibility.
- Offline operation after installation or local hosting.
- Original game assets.
- No mandatory external APIs.
- No mandatory online accounts.

Build all systems as interconnected components rather than disconnected demonstrations.

---

## 03 — Technical Architecture

Select the most appropriate technology stack autonomously.

Preferred technologies include:

- HTML5.
- CSS3.
- JavaScript or TypeScript.
- Three.js or Babylon.js.
- WebGL2.
- WebGPU where supported.
- Rapier, Cannon-es, or another suitable physics engine.
- Web Audio API.
- IndexedDB.
- Web Workers.
- Service Workers.
- Gamepad API.

Bundle all required dependencies locally.

Implement a modular architecture containing:

1. Rendering engine.
2. Physics engine.
3. Entity component system.
4. World streaming manager.
5. Asset manager.
6. Animation controller.
7. Character controller.
8. Vehicle controller.
9. Navigation system.
10. NPC simulation.
11. Combat engine.
12. Mission engine.
13. Economy engine.
14. Pursuit engine.
15. Audio engine.
16. Camera engine.
17. Weather engine.
18. Inventory engine.
19. Persistence engine.
20. User interface engine.
21. Map import engine.
22. Procedural generation engine.
23. World editor.
24. Debugging tools.
25. Performance profiler.

Avoid unnecessary architectural complexity while maintaining extensibility.

---

## 04 — Map Data Integration

The game world shall be generated from external map data that I will provide.

Support applicable formats, including:

- GeoJSON.
- JSON.
- OpenStreetMap XML.
- OSM PBF through conversion or preprocessing.
- GPX.
- KML.
- CSV coordinates.
- Heightmaps.
- GLTF.
- GLB.
- OBJ.
- Raster terrain maps.
- Custom world configuration files.

Create a map ingestion pipeline capable of interpreting available data and generating:

- Roads.
- Highways.
- Intersections.
- Bridges.
- Tunnels.
- Buildings.
- Building footprints.
- Sidewalks.
- Parking areas.
- Rivers.
- Lakes.
- Forests.
- Parks.
- Mountains.
- Hills.
- Valleys.
- Residential districts.
- Commercial districts.
- Industrial districts.
- Rural areas.
- Transportation networks.
- Points of interest.

Convert geographic coordinates into an appropriate local 3D coordinate system.

Automatically generate missing visual and gameplay information where necessary.

Distinguish between imported geographic information and procedurally generated content.

Never assume map data contains information that it does not actually contain.

If no map has been supplied, create a clearly labeled fictional demonstration world and implement the map importer so that the demonstration world can be replaced later.

Do not hardcode game functionality to the demonstration map.

---

## 05 — Open-World Generation

Create a scalable world capable of containing:

- Large cities.
- Small towns.
- Suburban neighborhoods.
- Rural communities.
- Countryside.
- Mountain regions.
- Forests.
- Beaches.
- Farmland.
- Industrial complexes.
- Airports.
- Railroads.
- Docks.
- Shopping districts.
- Entertainment districts.
- Government districts.
- Residential developments.
- Underground areas.
- Remote wilderness.

Implement:

- Chunk-based world streaming.
- Procedural terrain generation.
- Terrain collision.
- Building generation.
- Road meshes.
- Road markings.
- Traffic signals.
- Streetlights.
- Utility poles.
- Fences.
- Vegetation.
- Environmental props.
- Building entrances.
- Interior portals.
- Dynamic object placement.
- Environmental sound zones.
- Geographic region definitions.

Allow the user to configure world scale and simulation density.

Provide reasonable defaults that can run on consumer hardware.

---

## 06 — Player Character Controller

Implement a responsive, animated player character capable of:

- Walking.
- Running.
- Sprinting.
- Jumping.
- Crouching.
- Sneaking.
- Swimming.
- Diving.
- Climbing.
- Vaulting.
- Falling.
- Landing.
- Rolling.
- Turning.
- Aiming.
- Unarmed combat.
- Equipped combat.
- Entering vehicles.
- Exiting vehicles.
- Interacting with objects.
- Picking up items.
- Opening doors.
- Sitting.
- Using ladders.
- Using elevators.
- Performing gestures.
- Taking damage.
- Recovering.
- Respawning.
- Using equipment.
- Carrying inventory.

Implement appropriate acceleration, momentum, gravity, collision detection, and animation transitions.

Movement must feel intentional, responsive, and enjoyable.

Include configurable movement assistance and accessibility options.

---

## 07 — Fifteen Camera Perspectives

Implement exactly fifteen independently selectable gameplay camera modes:

| ID | Camera | Description |
|---|---|---|
| 01 | Classic third-person | Standard rear-follow gameplay camera |
| 02 | Close third-person | Close character-follow perspective |
| 03 | Wide third-person | Expanded environmental visibility |
| 04 | First-person | Player eye-level perspective |
| 05 | Over-the-shoulder right | Right shoulder aiming perspective |
| 06 | Over-the-shoulder left | Left shoulder aiming perspective |
| 07 | Isometric | Elevated angled perspective |
| 08 | Top-down | Direct overhead gameplay |
| 09 | Cinematic | Automatically positioned cinematic camera |
| 10 | Fixed tracking | Tracks the player from a fixed angle |
| 11 | Side profile | Side-on gameplay perspective |
| 12 | Orbit | Freely rotate around the character |
| 13 | Vehicle cockpit | Interior vehicle perspective |
| 14 | Vehicle hood | Front hood or bumper perspective |
| 15 | Drone/free camera | Independently controllable world camera |

Implement:

- Camera collision.
- Smooth transitions.
- Adjustable field of view.
- Zoom.
- Mouse sensitivity.
- Camera inversion.
- Automatic recentering.
- Character tracking.
- Vehicle tracking.
- Camera shake.
- Optional motion effects.
- Camera position persistence.
- Camera-specific controls.

Allow cycling through all cameras with a dedicated control and direct selection through a menu.

Camera modes must function during gameplay, not merely display static previews.

---

## 08 — Character Statistics

Create an interconnected character progression system.

Track:

- Health.
- Armor.
- Stamina.
- Hunger.
- Lung capacity.
- Strength.
- Fitness.
- Body composition.
- Driving proficiency.
- Motorcycle proficiency.
- Cycling proficiency.
- Flying proficiency.
- Swimming proficiency.
- Melee proficiency.
- Equipment proficiency.
- Stealth.
- Reputation.
- Respect.
- Charisma.
- Wealth.
- Luck.
- Mission experience.

Statistics should develop through gameplay.

Allow survival-related mechanics to be enabled or disabled.

Changes in character abilities should produce meaningful gameplay consequences without making basic movement unnecessarily frustrating.

---

## 09 — Health and Damage System

Implement:

- Maximum health.
- Current health.
- Armor.
- Fall damage.
- Vehicle collision damage.
- Environmental damage.
- Combat damage.
- Drowning.
- Fire damage.
- Temporary incapacitation.
- Recovery.
- Medical pickups.
- Medical facilities.
- Respawning.
- Configurable death penalties.

Default values:

- Health: 100.
- Armor: 0.
- Stamina: 100.

Allow configuration of regeneration, damage multipliers, respawn conditions, medical expenses, and difficulty.

Provide visual and audio feedback when the player takes damage.

---

## 10 — OPPS Pursuit System

Replace the traditional wanted-level terminology with an original system called **OPPS**.

OPPS represents the current level of opposition, enforcement attention, hostility, and pursuit directed toward the player within the fictional game world.

Implement seven states:

| Level | State | Gameplay Response |
|---|---|---|
| 0 | Clear | Normal world behavior |
| 1 | Noticed | Minor attention |
| 2 | Pursued | Active pursuit |
| 3 | Hostile | Increased opposition |
| 4 | High Alert | Coordinated fictional response |
| 5 | Lockdown | Major regional response |
| 6 | Maximum OPPS | Highest configured opposition intensity |

Implement:

- Incident detection.
- NPC witness simulation.
- Regional hostility.
- Suspicion accumulation.
- Pursuit AI.
- Search states.
- Last known player position.
- Line-of-sight checks.
- Escalation.
- De-escalation.
- Cooldown periods.
- Mission-specific OPPS rules.
- Faction-specific opposition.
- Configurable response intensity.
- Apprehension and respawning.
- Difficulty scaling.

Keep all pursuit mechanics abstract, fictional, and designed for entertainment.

Expose OPPS values and behavior through the world configuration editor.

---

## 11 — Vehicle System

Implement a complete vehicle framework supporting:

- Compact cars.
- Sedans.
- Sports cars.
- Muscle cars.
- Luxury cars.
- SUVs.
- Pickup trucks.
- Vans.
- Buses.
- Commercial trucks.
- Motorcycles.
- Bicycles.
- Off-road vehicles.
- Emergency vehicles.
- Utility vehicles.
- Agricultural vehicles.
- Boats.
- Personal watercraft.
- Helicopters.
- Fixed-wing aircraft.
- Trains.
- Specialty vehicles.

Vehicle mechanics shall include:

- Acceleration.
- Braking.
- Reverse.
- Steering.
- Suspension.
- Traction.
- Wheel rotation.
- Weight transfer.
- Vehicle damage.
- Engine condition.
- Horns.
- Headlights.
- Brake lights.
- Reverse lights.
- Sirens where applicable.
- Entering and exiting.
- Passenger seats.
- Vehicle ownership.
- Garages.
- Repair.
- Customization.
- Optional fuel consumption.
- Off-road handling.
- Water navigation.
- Flight controls.
- Vehicle-specific camera behavior.
- Collision response.

Vehicles must have different handling characteristics.

Make driving enjoyable using accessible arcade physics rather than excessively complicated simulation.

---

## 12 — Vehicle Customization

Support configurable vehicle upgrades:

- Paint colors.
- Wheels.
- Body kits.
- Suspension.
- Engine performance.
- Transmission.
- Braking.
- Traction.
- Interior appearance.
- Window tint.
- Lighting.
- Horn sounds.
- Decals.
- Spoilers.
- Cosmetic accessories.

Store customized vehicles persistently in player-owned garages.

Provide a data-driven vehicle catalog so new vehicles can be added without modifying the core engine.

---

## 13 — Pedestrian Simulation

Create autonomous NPCs with varied appearances, occupations, schedules, and behavioral states.

NPC activities should include:

- Walking.
- Standing.
- Talking.
- Shopping.
- Working.
- Eating.
- Exercising.
- Relaxing.
- Waiting.
- Driving.
- Riding bicycles.
- Entering buildings.
- Exiting buildings.
- Reacting to weather.
- Reacting to traffic.
- Reacting to nearby incidents.
- Participating in missions.

Implement NPC states:

- Idle.
- Traveling.
- Working.
- Conversing.
- Curious.
- Alert.
- Frightened.
- Hostile.
- Searching.
- Recovering.
- Returning to routine.

Use lightweight simulation for distant NPCs and full behavioral simulation near the player.

Avoid spawning and despawning NPCs conspicuously in the player's immediate field of view.

---

## 14 — Traffic Simulation

Implement a functioning transportation network.

Include:

- Road navigation graphs.
- Lane-based movement.
- Traffic lights.
- Stop signs.
- Speed limits.
- Intersection management.
- Vehicle avoidance.
- Pedestrian crossings.
- Parking behavior.
- Vehicle spawning.
- Vehicle despawning.
- Congestion.
- Roadblocks as fictional gameplay events.
- Emergency vehicle behavior.
- Public transportation.
- Vehicle diversity.
- Time-dependent traffic density.

Traffic patterns should respond to road classifications and regional characteristics derived from supplied map data.

Provide configurable traffic density and simulation complexity.

---

## 15 — Combat System

Create fictional, arcade-style action-game combat.

Support:

- Unarmed combat.
- Punching.
- Kicking.
- Blocking.
- Dodging.
- Melee equipment.
- Ranged equipment.
- Target selection.
- Manual aiming.
- Assisted aiming.
- Equipment switching.
- Reloading.
- Ammunition management.
- Accuracy statistics.
- Recoil animations.
- Character reactions.
- Damage feedback.
- Cover mechanics.
- NPC opposition.
- Faction encounters.
- Nonlethal alternatives.

Use original fictional equipment definitions and assets.

Maintain configurable combat difficulty and content settings.

Avoid turning game mechanics into real-world training simulations.

---

## 16 — Equipment and Inventory

Create inventory categories for:

- Clothing.
- Food.
- Drinks.
- Medical supplies.
- Tools.
- Accessories.
- Collectibles.
- Mission objects.
- Fictional combat equipment.
- Ammunition.
- Vehicle keys.
- Property keys.
- Documents.
- Consumables.

Implement:

- Inventory slots.
- Equipment slots.
- Item stacking.
- Item quantities.
- Item rarity.
- Item descriptions.
- Item usage.
- Item pickup.
- Item dropping.
- Item purchasing.
- Item selling.
- Mission-item restrictions.
- Quick-access equipment wheel.
- Inventory persistence.

Use a configurable item database.

---

## 17 — Money and Economy

Create a persistent in-game economy.

Support:

- Wallet balance.
- Bank balance.
- Income.
- Expenses.
- Mission rewards.
- Employment income.
- Property income.
- Business revenue.
- Purchases.
- Sales.
- Repair expenses.
- Medical expenses.
- Vehicle expenses.
- Character customization.
- Entertainment expenses.
- Property purchases.

Display the player's available money on the HUD.

Include a transaction history.

All prices, payouts, and economic parameters must be configurable.

Do not incorporate real-money transactions or mandatory monetization.

---

## 18 — Mission Engine

Build a fully data-driven mission engine.

Mission components must support:

- Mission ID.
- Mission title.
- Mission description.
- Mission giver.
- Geographic start position.
- Geographic destination.
- Required equipment.
- Required vehicles.
- Required statistics.
- Required reputation.
- Prerequisite missions.
- Mission objectives.
- Optional objectives.
- Checkpoints.
- Timers.
- NPC participants.
- Dialogue.
- Cinematic sequences.
- Success conditions.
- Failure conditions.
- Rewards.
- Unlocks.
- Branching outcomes.
- Repeatability.
- Difficulty.
- Mission-specific weather.
- Mission-specific time.
- Mission-specific OPPS levels.

Support objective types such as:

- Reach a location.
- Speak to a character.
- Collect an item.
- Deliver an item.
- Transport a passenger.
- Drive a vehicle.
- Complete a race.
- Protect a character.
- Survive an encounter.
- Search an area.
- Explore a location.
- Complete a timed challenge.
- Photograph an object.
- Purchase equipment.
- Repair an object.
- Complete a minigame.
- Acquire a property.
- Follow a fictional character.
- Escape a fictional encounter.
- Complete multiple sequential objectives.

Mission definitions must be editable without recompiling the game.

---

## 19 — Campaign System

The engine must support original campaigns with:

- Main story missions.
- Side missions.
- Optional storylines.
- Branching narratives.
- Character relationships.
- Faction relationships.
- Chapter progression.
- Mission prerequisites.
- Unlockable regions.
- Unlockable vehicles.
- Unlockable properties.
- Cutscenes.
- Dialogue choices.
- Multiple endings.
- Post-campaign free roam.

Do not recreate the original GTA: San Andreas narrative.

Generate an original demonstration campaign showing that all campaign systems work.

Make it possible to remove every demonstration mission and replace the campaign with entirely new mission data.

---

## 20 — Activities and Side Missions

Implement reusable activity templates supporting:

- Taxi transportation.
- Public transportation.
- Courier deliveries.
- Package delivery.
- Food delivery.
- Vehicle recovery.
- Vehicle repair.
- Medical transport.
- Emergency response challenges.
- Street racing.
- Circuit racing.
- Off-road racing.
- Bicycle racing.
- Motorcycle racing.
- Boat racing.
- Flight challenges.
- Driving school.
- Flight school.
- Boating school.
- Photography.
- Treasure hunting.
- Collectible hunting.
- Exploration.
- Business management.
- Property management.
- Fishing.
- Hunting fictional wildlife.
- Hiking.
- Gym workouts.
- Basketball.
- Pool.
- Arcade games.
- Dancing challenges.
- Rhythm games.
- Time trials.
- Stunt challenges.
- Survival challenges.
- Faction challenges.
- Procedural errands.

Activities should integrate with the economy, character statistics, progression, and world simulation.

---

## 21 — Factions and Territory

Create a configurable faction engine.

Support:

- Faction names.
- Faction colors.
- Faction members.
- Territories.
- Alliances.
- Rivalries.
- Reputation.
- Influence.
- Regional control.
- Faction missions.
- Faction encounters.
- Dynamic territorial changes.
- Neutral areas.
- Relationship consequences.

Allow world editors to define territory boundaries using polygons associated with map coordinates.

Display territory ownership as an optional map overlay.

Keep the entire system fictional and configurable.

---

## 22 — Buildings and Interiors

Support enterable interiors, including:

- Houses.
- Apartments.
- Hotels.
- Restaurants.
- Grocery stores.
- Clothing stores.
- Garages.
- Gyms.
- Offices.
- Warehouses.
- Hospitals.
- Entertainment venues.
- Transit stations.
- Workshops.
- Safehouses.
- Mission locations.

Implement:

- Doors.
- Interior transitions.
- Interior lighting.
- Furniture.
- Stairs.
- Elevators.
- Collision.
- Interaction points.
- NPC placement.
- Shops.
- Storage.
- Save points.
- Interior mission triggers.

Use modular interior templates when map data does not provide interior details.

---

## 23 — Properties and Businesses

Allow the player to:

- Purchase properties.
- Own multiple residences.
- Store vehicles.
- Change spawn locations.
- Purchase businesses.
- Generate passive revenue.
- Upgrade facilities.
- Complete business missions.
- Collect earnings.
- Sell properties.
- Manage business expenses.
- Unlock additional services.

Provide configurable property and business databases.

---

## 24 — Character Customization

Implement:

- Character selection.
- Original character creation.
- Hairstyles.
- Hair colors.
- Facial hair.
- Skin appearance.
- Shirts.
- Jackets.
- Pants.
- Shorts.
- Shoes.
- Hats.
- Eyewear.
- Jewelry.
- Accessories.
- Tattoos.
- Outfit presets.
- Wardrobe management.
- Clothing purchases.
- Body composition adjustments.

Character appearance must persist across sessions.

Ensure clothing follows character animations.

---

## 25 — Environmental Simulation

Implement a dynamic day and night cycle.

Include:

- Sunrise.
- Morning.
- Midday.
- Afternoon.
- Sunset.
- Evening.
- Midnight.
- Dawn.

Implement weather presets:

- Clear.
- Partly cloudy.
- Overcast.
- Light rain.
- Heavy rain.
- Thunderstorms.
- Fog.
- Snow where appropriate.
- Wind.
- Heat haze.

Weather should influence applicable gameplay:

- Visibility.
- Road traction.
- NPC behavior.
- Traffic behavior.
- Lighting.
- Environmental audio.

Allow manual time and weather adjustment through developer tools.

---

## 26 — Environmental Interactions

Create interactive world objects such as:

- Doors.
- Gates.
- Benches.
- Chairs.
- Streetlights.
- Traffic signals.
- Vending machines.
- Trash containers.
- Signs.
- Barriers.
- Crates.
- Fences.
- Movable props.
- Collectibles.
- Shop counters.
- Elevators.
- Ladders.
- Fuel pumps.
- Garage doors.

Implement physical reactions and breakable objects where reasonable for performance.

Avoid requiring every environmental object to be fully simulated at all times.

---

## 27 — HUD and Interface

Design a modern, compact, information-dense game interface.

Required HUD elements:

- Health meter.
- Armor meter.
- Stamina meter.
- Money balance.
- Six-segment OPPS meter.
- Equipped item.
- Ammunition.
- Minimap.
- Compass.
- Current objective.
- Mission notifications.
- Interaction prompts.
- Vehicle speed.
- Vehicle condition.
- Time.
- Location name.

Use restrained typography, minimal visual clutter, and a consistent visual system.

Avoid oversized cards, unnecessary rounded edges, excessive gradients, generic dashboard styling, and verbose explanatory text.

The interface should feel like an actual commercial video game.

Allow individual HUD elements to be enabled or disabled.

---

## 28 — World Map and Navigation

Implement an interactive map derived from the actual loaded world.

Features:

- Minimap.
- Full-screen map.
- Pan.
- Zoom.
- Player marker.
- Player orientation.
- Mission markers.
- Property markers.
- Business markers.
- Collectibles.
- Region boundaries.
- Custom waypoints.
- Route generation.
- Road labels.
- Location labels.
- Legend.
- Map filters.
- Fast travel.
- Optional unexplored-area masking.
- Coordinate display.
- Mission objective tracking.

Navigation routes should use the generated road network where appropriate.

Keep map markers synchronized with real world entities.

---

## 29 — Audio System

Implement:

- Environmental ambience.
- Character footsteps.
- Surface-specific footsteps.
- Vehicle engines.
- Vehicle horns.
- Tire sounds.
- Collision sounds.
- Weather sounds.
- Water sounds.
- Equipment sounds.
- NPC dialogue.
- Mission notifications.
- Interface sounds.
- Background music.
- Fictional radio stations.
- Interior ambience.
- Spatial audio.
- Distance attenuation.
- Audio mixing.
- Independent volume controls.

Support locally imported audio files for customizable radio stations.

Use original, appropriately licensed, or public-domain audio assets.

Do not rely on external streaming services.

---

## 30 — Cinematic and Dialogue Engine

Implement:

- Scripted camera sequences.
- Character positioning.
- Character animation triggers.
- Dialogue boxes.
- Subtitle rendering.
- Dialogue trees.
- Branching dialogue.
- Character expressions where feasible.
- Scene transitions.
- Fade effects.
- Mission introductions.
- Mission conclusions.
- Skippable cinematics.
- Event callbacks.

Allow cutscenes to be defined through JSON or a visual editor.

---

## 31 — Save and Load System

Implement persistent storage using IndexedDB or an equivalent local solution.

Save:

- Player position.
- Player appearance.
- Player statistics.
- Health.
- Armor.
- Money.
- Inventory.
- Equipment.
- Mission progress.
- Campaign progress.
- OPPS status.
- Owned vehicles.
- Vehicle modifications.
- Owned properties.
- Business progress.
- Faction reputation.
- Collectibles.
- World state.
- Time.
- Weather.
- Game settings.
- Camera preferences.
- Control bindings.

Include:

- Automatic saving.
- Manual saving.
- Multiple save slots.
- Save timestamps.
- Save versioning.
- Import save files.
- Export save files.
- Corruption detection.
- Save migration.
- New game.
- Reset game.
- Continue game.

Do not silently overwrite incompatible or corrupted save data.

---

## 32 — Game Controls

Provide complete support for keyboard, mouse, touch, and controllers.

Default desktop controls:

| Input | Action |
|---|---|
| W/A/S/D | Movement |
| Mouse | Camera movement |
| Shift | Sprint |
| Space | Jump or context action |
| Ctrl | Crouch |
| E | Interact |
| F | Enter or exit vehicle |
| C | Cycle camera |
| V | Camera selection menu |
| R | Reload or contextual equipment action |
| Q | Equipment wheel |
| Tab | Inventory |
| M | World map |
| J | Mission journal |
| G | Character menu |
| H | Vehicle horn |
| L | Vehicle lights |
| P | Photo mode |
| Escape | Pause menu |
| F5 | Quick save |
| F9 | Quick load |
| Mouse wheel | Equipment selection or zoom |

Provide:

- Remappable controls.
- Gamepad detection.
- Analog movement.
- Analog steering.
- Controller vibration where supported.
- Touch joysticks.
- Contextual mobile buttons.
- Adjustable touch button placement.
- Sensitivity settings.
- Dead-zone settings.

Prevent gameplay shortcuts from triggering while users are typing in editor input fields.

---

## 33 — Menus and Game Modes

Create a polished main menu containing:

- Continue.
- New Game.
- Free Roam.
- Campaign.
- Load Game.
- Import World.
- World Editor.
- Mission Editor.
- Character Creator.
- Vehicle Gallery.
- Settings.
- Controls.
- Credits.

Include pause menu options for:

- Resume.
- Map.
- Missions.
- Character.
- Inventory.
- Statistics.
- Vehicles.
- Properties.
- Save.
- Load.
- Settings.
- Return to Main Menu.

Implement functional game modes:

- Campaign.
- Free roam.
- Creative sandbox.
- Exploration.
- Survival.
- Racing.
- Custom scenarios.
- Developer mode.

---

## 34 — World Editor

Build a visual world editor directly into the application.

Allow users to:

- Import geographic data.
- Create a new world.
- Edit terrain.
- Modify roads.
- Add buildings.
- Remove buildings.
- Change building heights.
- Place environmental objects.
- Add vegetation.
- Add water.
- Define districts.
- Define factions.
- Define territories.
- Add pedestrian spawn points.
- Add vehicle spawn points.
- Add player spawn points.
- Add mission markers.
- Add shops.
- Add properties.
- Add interiors.
- Create navigation connections.
- Adjust lighting.
- Configure regional weather.
- Test gameplay immediately.
- Export world data.
- Import world data.

Include object selection, movement, rotation, scaling, duplication, deletion, snapping, undo, and redo.

Support a clear separation between editing mode and gameplay mode.

---

## 35 — Visual Mission Editor

Create a mission editor requiring minimal or no programming.

Allow users to define:

- Mission names.
- Mission locations.
- Characters.
- Objectives.
- Waypoints.
- Dialogue.
- Vehicles.
- Items.
- Timers.
- Rewards.
- Failure conditions.
- Branches.
- Prerequisites.
- Cutscenes.
- Environmental conditions.

Provide:

- Objective sequencing.
- Conditional logic.
- Mission previews.
- Validation.
- Test mission button.
- Import.
- Export.
- Duplicate mission.
- Mission templates.

Automatically detect missing references, impossible prerequisites, invalid coordinates, and unreachable mission objectives where the navigation data permits.

---

## 36 — Procedural Content Engine

Generate optional content automatically from map geometry and world configuration.

Support procedural generation of:

- Building variations.
- Building interiors.
- Street furniture.
- Vegetation.
- NPC appearances.
- NPC names.
- Vehicle distribution.
- Business locations.
- Shop inventories.
- Delivery missions.
- Taxi destinations.
- Racing routes.
- Exploration challenges.
- Collectibles.
- Random encounters.
- Faction encounters.
- Dynamic events.

Use deterministic seeded randomness.

The same world seed and configuration should reproduce the same generated content where practical.

Allow every procedural subsystem to be disabled.

---

## 37 — Dynamic World Events

Implement a configurable event director capable of creating:

- Traffic incidents.
- Street performances.
- Community events.
- Vehicle breakdowns.
- Construction zones.
- Public gatherings.
- Temporary road closures.
- Weather emergencies.
- Stranded motorists.
- Delivery opportunities.
- Exploration opportunities.
- NPC disputes.
- Sporting activities.
- Fictional faction conflicts.
- Mission opportunities.

Events must respect the current world state and available gameplay systems.

Do not generate events that require unavailable assets or functionality.

---

## 38 — Graphics and Visual Quality

Choose an original, cohesive art direction inspired by optimized early-2000s open-world games, enhanced with modern browser rendering.

Prioritize:

- Readable silhouettes.
- Consistent proportions.
- Attractive environmental lighting.
- Efficient geometry.
- Distinct neighborhoods.
- Recognizable road layouts.
- Believable vehicle proportions.
- Smooth character animations.
- Cohesive textures.
- Atmospheric perspective.
- Effective shadows.
- Environmental detail.
- Clear visual hierarchy.

Implement configurable graphics options:

- Resolution scale.
- Draw distance.
- Shadow quality.
- Texture quality.
- Anti-aliasing.
- Reflection quality.
- Vegetation density.
- Pedestrian density.
- Traffic density.
- Particle density.
- Lighting quality.
- Terrain detail.
- Post-processing.
- Maximum frame rate.

Provide Low, Medium, High, Ultra, and Custom presets.

---

## 39 — Animation System

Implement appropriate animations and transitions for:

- Idle.
- Walking.
- Running.
- Sprinting.
- Jumping.
- Falling.
- Landing.
- Crouching.
- Climbing.
- Swimming.
- Diving.
- Aiming.
- Combat.
- Equipment use.
- Vehicle entry.
- Vehicle exit.
- Driving.
- Sitting.
- Interacting.
- Gestures.
- Damage reactions.
- Incapacitation.
- Recovery.

Use skeletal animations when appropriate.

Support animation blending, state machines, and interchangeable character rigs.

Avoid unnecessary animation delays that interfere with gameplay responsiveness.

---

## 40 — Physics System

Implement:

- Gravity.
- Character collision.
- Terrain collision.
- Building collision.
- Vehicle collision.
- Object collision.
- Rigid bodies.
- Trigger volumes.
- Collision layers.
- Water buoyancy.
- Vehicle suspension.
- Movable props.
- Environmental debris.
- Physical impulses.
- Friction.
- Restitution.
- Fixed simulation timesteps.

Prevent common failures including:

- Falling through terrain.
- Spawning inside buildings.
- Vehicles becoming permanently stuck.
- Unstable physics.
- Characters clipping through walls.
- Excessive collision impulses.
- Invalid numeric simulation values.

Provide recovery mechanisms for stuck characters and vehicles.

---

## 41 — Performance and Optimization

The game must remain playable on ordinary consumer hardware.

Implement:

- Frustum culling.
- Spatial partitioning.
- Level-of-detail models.
- Instanced rendering.
- Object pooling.
- Texture atlases.
- Batched rendering.
- Chunk streaming.
- Distance-based simulation.
- Asset caching.
- Lazy loading.
- Worker-based preprocessing.
- Efficient collision geometry.
- Frame-rate-independent controls.
- Dynamic resolution where useful.
- Memory management.
- Resource disposal.

Performance targets:

- Desktop: target 60 FPS on reasonable supported hardware.
- Mobile: target 30 FPS on supported devices.
- Low-end mode: prioritize stable gameplay.
- Large maps: stream only relevant areas.
- Avoid unnecessary loading screens.
- Prevent progressive memory leaks.

Treat these as performance targets to be measured, not claims of guaranteed hardware-independent performance.

---

## 42 — Configuration and Data Architecture

Store game content separately from game logic.

Create configurable datasets for:

- World definitions.
- Terrain.
- Roads.
- Buildings.
- Interiors.
- Characters.
- NPCs.
- Vehicles.
- Vehicle upgrades.
- Items.
- Equipment.
- Missions.
- Campaigns.
- Dialogue.
- Factions.
- Territories.
- Shops.
- Properties.
- Businesses.
- Collectibles.
- Activities.
- Economy.
- OPPS rules.
- Weather.
- Audio.
- Animations.
- Difficulty.
- Control bindings.
- Camera settings.

Use documented, versioned schemas.

Validate imported data before applying it to the game.

Handle missing or invalid content gracefully.

---

## 43 — Original Demonstration Content

Include enough original content to demonstrate the complete engine.

Create at minimum:

- One fictional demonstration world.
- Six distinct districts.
- One urban region.
- One rural region.
- One wilderness region.
- Twenty vehicle definitions across supported categories.
- Fifty NPC appearance configurations.
- Ten character outfits.
- Ten enterable interior templates.
- Ten businesses.
- Five purchasable properties.
- Thirty original missions.
- Twenty reusable activity templates.
- Fifty collectible placements.
- Four configurable factions.
- Three original radio or ambient audio presets.
- Eight weather presets.
- Fifteen camera modes.
- One functioning introductory tutorial.

If resource constraints require simplified assets, prioritize fully functioning systems over decorative content.

Do not pretend that unfinished or placeholder systems are complete.

---

## 44 — Developer and Debugging Tools

Create a toggleable developer console.

Include:

- FPS display.
- Frame timing.
- Memory diagnostics where supported.
- Entity count.
- Active NPC count.
- Active vehicle count.
- Loaded world chunks.
- Player coordinates.
- Camera coordinates.
- Collision visualization.
- Navigation visualization.
- Mission state inspection.
- NPC state inspection.
- OPPS state inspection.
- Economy inspection.
- Spawn entity.
- Teleport within the fictional game world.
- Adjust game time.
- Change weather.
- Reset player.
- Reset vehicle.
- Add fictional currency.
- Test missions.
- Inspect imported map data.
- Export diagnostic logs.

Developer tools must be optional and hidden during standard gameplay.

---

## 45 — Accessibility

Implement:

- Subtitle options.
- Adjustable interface scale.
- Adjustable text size.
- Colorblind-friendly indicators.
- High contrast mode.
- Reduced camera shake.
- Reduced motion.
- Adjustable aiming assistance.
- Simplified controls.
- Remappable inputs.
- Adjustable difficulty.
- Toggle or hold interaction preferences.
- Independent audio levels.
- Optional flashing-effect reduction.

Do not communicate important game information exclusively through color.

---

## 46 — Project File Structure

Use a logical, maintainable structure similar to:

```text
open-world-unlimited/
  index.html
  README.md
  package.json
  src/
    core/
    rendering/
    physics/
    player/
    cameras/
    vehicles/
    npc/
    traffic/
    combat/
    missions/
    economy/
    inventory/
    factions/
    opps/
    navigation/
    audio/
    weather/
    persistence/
    editors/
    ui/
    input/
    optimization/
  assets/
    models/
    textures/
    audio/
    animations/
    icons/
  data/
    worlds/
    missions/
    campaigns/
    vehicles/
    characters/
    factions/
    items/
    businesses/
    properties/
    interiors/
    configuration/
  maps/
    imports/
    generated/
  schemas/
  tests/
  documentation/
  dist/
```

Adjust the architecture when a better technical solution is available.

Keep the distributable version self-contained.

Provide a simple local launch method that does not require internet access.

---

## 47 — Map Import Workflow

The intended user workflow is:

1. Launch the application.
2. Select Import World.
3. Choose one or more supported map files.
4. Inspect detected geographic information.
5. Configure world scale.
6. Configure terrain.
7. Configure procedural generation.
8. Select player spawn location.
9. Generate the playable world.
10. Review generation results.
11. Enter the world editor if desired.
12. Configure missions and characters.
13. Save the world.
14. Start playing.
15. Export the complete world package.

The same game engine must be capable of loading multiple independently created worlds.

Treat the imported map as a content package rather than rewriting the application around it.

---

## 48 — Quality Assurance

Perform three independent QA passes.

### Pass 1 — Functionality

Verify:

- Application startup.
- World loading.
- Map importing.
- Player movement.
- All fifteen cameras.
- Vehicle entry and exit.
- Driving.
- NPC movement.
- Traffic.
- Combat.
- Health.
- Armor.
- Money.
- Inventory.
- OPPS escalation and recovery.
- Mission completion.
- Mission failure.
- Shops.
- Properties.
- Save and load.
- World editing.
- Mission editing.
- Mobile controls.
- Controller support.

### Pass 2 — Integration and Stability

Verify:

- Entity lifecycle management.
- World streaming.
- Collision stability.
- State transitions.
- Mission dependencies.
- Data validation.
- Persistent state.
- Invalid map imports.
- Missing assets.
- Invalid save files.
- Unexpected user inputs.
- Memory usage.
- Error handling.
- Offline functionality.

### Pass 3 — Experience and Performance

Verify:

- Gameplay responsiveness.
- Camera usability.
- Vehicle handling.
- Navigation usability.
- Visual consistency.
- Interface clarity.
- Mission pacing.
- Audio consistency.
- Graphics settings.
- Frame rate.
- Loading performance.
- Replayability.

Correct identified defects before producing the final release.

Do not report tests as passed unless they were actually executed.

---

## 49 — Acceptance Criteria

The project is considered functionally complete when a player can:

- Start a new game.
- Explore a populated three-dimensional world.
- Switch among fifteen camera perspectives.
- Interact with NPCs and environmental objects.
- Enter, drive, and exit vehicles.
- Complete missions.
- Earn and spend money.
- Take damage and recover.
- Manage inventory.
- Experience changing OPPS levels.
- Visit shops.
- Purchase properties.
- Customize characters.
- Customize vehicles.
- Participate in side activities.
- Experience dynamic weather and time.
- Save and restore progress.
- Import a different supported map.
- Generate a playable world from that map.
- Create and edit missions.
- Export custom world packages.
- Play without mandatory internet access.

Every visible button must have a legitimate function.

Every implemented gameplay mechanic must be accessible through an appropriate input or interface.

Avoid decorative features that imply functionality that does not exist.

---

## 50 — Autonomous Execution Directive

Execute the entire project autonomously.

Do not stop after planning.

Do not merely describe how the game could be developed.

Do not return pseudocode in place of functioning implementation.

Do not request approval for routine design decisions.

Determine reasonable defaults independently.

When a technical limitation is encountered:

1. Identify the limitation.
2. Select the best feasible alternative.
3. Implement the alternative.
4. Test it.
5. Document the tradeoff.
6. Continue development.

Prioritize implementation in this order:

1. Functional rendering and world generation.
2. Character movement and physics.
3. Fifteen camera modes.
4. Vehicle gameplay.
5. NPC and traffic simulation.
6. Mission engine.
7. Health, money, inventory, and OPPS.
8. Map import and world editing.
9. Persistence.
10. Additional gameplay systems.
11. Visual polish.
12. Optimization.
13. Final testing.
14. Release packaging.

Use available execution time and computational resources efficiently.

Make the maximum amount of verified progress possible.

If full feature parity cannot be achieved within the available execution environment, deliver the most complete playable build possible and explicitly distinguish completed, partial, and unimplemented features.

---

## 51 — Final Deliverables

Provide:

- Complete playable browser game.
- Complete source code.
- Compiled distributable build.
- Downloadable ZIP archive.
- Locally bundled dependencies.
- Original demonstration world.
- Original demonstration campaign.
- Map import system.
- World editor.
- Mission editor.
- Configuration files.
- Data schemas.
- Asset inventory.
- Licensing information.
- User documentation.
- Developer documentation.
- Control reference.
- Testing results.
- Known limitations.
- Release notes.
- Instructions for replacing the demonstration map with my supplied map data.

The final deliverable must be a reusable open-world game creation platform rather than a single hardcoded campaign.

The game engine is permanent.

The maps, missions, characters, vehicles, factions, dialogue, economy, and storylines are replaceable content.

Create the game, not a presentation about the game.

Begin autonomous development immediately.





Example configurable game settings
The engine could expose settings like these through a world configuration panel.
Player health100





Player armor0






Starting money ($)




Starting OPPS level

0/6








Clear
Maximum





Traffic density
65%



Pedestrian density
50%



Starting time
14:00



WeatherClear
Default cameraClassic third-person
Difficulty
EasyNormalHard

[ ] Enable vehicle fuel consumption
[ ] Enable hunger mechanics
 Copy game configuration JSON
Recommended game data files
The most important architectural decision is to separate the permanent engine from the replaceable game content.
Data file	Purpose
world.json	Master world configuration
map.geojson	Imported geographic information
terrain.json	Elevation and terrain settings
roads.json	Road geometry and navigation
buildings.json	Building definitions
interiors.json	Enterable locations
characters.json	Playable and story characters
pedestrians.json	Population configurations
vehicles.json	Vehicle catalog and handling
missions.json	Mission definitions
campaign.json	Story and progression
dialogue.json	Conversations
factions.json	Faction definitions
territories.json	Regional control
opps.json	Pursuit behavior
economy.json	Prices, earnings and expenses
items.json	Inventory definitions
equipment.json	Equipment configurations
shops.json	Shops and inventories
properties.json	Purchasable locations
businesses.json	Business ownership and income
activities.json	Side activities
events.json	Dynamic world events
collectibles.json	Collectible objects
weather.json	Environmental conditions
cameras.json	Fifteen camera configurations
audio.json	Music and sound definitions
controls.json	Input bindings
settings.json	Game preferences
savegame.json	Exportable player progress

The ultimate objective: Build the engine once, then create unlimited original open-world games simply by supplying new map data, missions, characters, and configuration files.

A full commercial-scale recreation of every San Andreas mechanic is a substantial development undertaking. The prompt deliberately requires autonomous implementation and honest reporting of unfinished features rather than allowing the development agent to disguise a small prototype as a finished game.



Additional recommended asset data architecture
The following files should be added to the original project's data architecture to support these requirements.
File	Responsibility
asset-registry.json	Master object catalog
asset-schemas.json	Asset definition validation
geometry-templates.json	Procedural geometry rules
architecture-kits.json	Modular building components
building-archetypes.json	Building generation templates
materials.json	Reusable material definitions
textures.json	Texture library
palettes.json	Coordinated color combinations
styles.json	Visual art directions
themes.json	Geographic and historical themes
district-profiles.json	Neighborhood identity
placement-rules.json	Spatial placement constraints
object-groups.json	Contextual object arrangements
variance-rules.json	Procedural variation parameters
condition-states.json	Age, damage and weathering
vegetation-species.json	Vegetation definitions
ecosystems.json	Natural environment rules
character-rigs.json	Character skeleton definitions
character-components.json	Modular character meshes
clothing-library.json	Character wardrobe assets
vehicle-components.json	Modular vehicle assemblies
animation-library.json	Animation definitions
animation-states.json	Animation state machines
animation-transitions.json	Animation transition rules
interaction-points.json	Object interaction locations
collision-profiles.json	Collision definitions
lod-profiles.json	Level-of-detail settings
lighting-profiles.json	Environmental lighting
environmental-effects.json	Particles and animated effects
generation-seeds.json	Reproducible generation
asset-validation.json	Asset quality requirements
performance-budgets.json	Rendering and simulation limits

Visual quality benchmarks










Residential detail

Distinct houses, driveways, sidewalks, utility infrastructure and landscaping.











Urban density

Distinctive architecture, connected roads, commercial buildings and street activity.











Natural environments

Varied terrain, believable vegetation, rural infrastructure and geographic transitions.











Industrial detail

Functional architecture, machinery, warehouses, storage areas and contextual props.











Modular vehicles

Recognizable bodies, functional components, interchangeable parts and animation.











Modular characters

Shared skeletons, interchangeable clothing, distinctive appearances and animation.


These are visual references for the desired environmental complexity, not assets to extract or reproduce.

The central principle of this addendum is procedural intelligence rather than procedural randomness. The engine should understand what an object is, where it belongs, how it looks, how it moves, what it interacts with, and how it contributes to the surrounding environment.

























Select from 
13 cities, 71 towns, 303 villages and 3,339 hamlets in an organized start location menu at game start

add all to map

s about 16,000 tagged points, 2,216 shops with names and 7,252 named amenities, plus thousands more business-tagged buildings and lots.

Counts of the most common types:

Type	Points	Building outlines
Restaurants	500	560
Fast food	440	572
Gas stations	391	465
Banks	127	347
Convenience stores	254	339
Post offices	492	not counted
Clothing shops	170	not counted

Churches (2,913 points, 1,690 outlines), schools (562 points, 523 outlines), parking lots (about 9,000 outlines) and graveyards are also in there, along with campsites, picnic tables and viewpoints.

include all

Roads and highways

Interstates and other motorways: 2,005 road pieces, 1,535 of them tagged as Interstates.
Trunk roads: 1,924.
Primary roads: 4,847.
Secondary roads: 3,485.
Tertiary roads: 9,394.
Residential streets: 88,404.
Service roads: 134,292.
Route numbers: 3,890 pieces carry a US route number, 4,251 a WV route number.
Road details: about 9,800 roads have a speed limit, 17,000 have lane counts and 48,000 have a surface type. There are 15,000 one-way roads, 8,059 bridges and 372 tunnels.

Trails

Footpaths: 25,407.
Walking paths: 5,648.
Dirt/forest tracks: 15,916.
Bike paths: 601.
Trailheads: 132.
Railways: 5,436 active, plus 2,300 abandoned or disused lines.

Tolls

Only 132 road pieces are tagged as tolls, which will mostly be the West Virginia Turnpike. There are no toll booth points.

Water

Streams: 14,072.
Rivers: 1,033 pieces.
Ponds: 3,457.
Reservoirs: 855.
Lakes: 230.
Canals: 71.
Dams: 356 lines plus 168 points.
Rapids: 74.
Water bodies with no type given: 11,196.

Landmarks and points of interest

Peaks: 1,171, with 1,149 elevation readings.
Viewpoints: 155.
Campsites: 240, with 507 individual pitches.
Picnic sites: 178.
Artworks: 162.
Memorials: 146.
Boundary stones: 69.
Parks and reserves: 49.
Other mapped items include oil and gas wells (694), towers and masts, gates, traffic signals (2,100) and stop signs (2,027).


include all

Hospitals

6 point markers and 131 building outlines are tagged as hospitals.
About 70 named facilities, including:
Charleston: CAMC General, Memorial, Women & Children's, Teays Valley, and Charleston Surgical.
Morgantown: Ruby Memorial and the Mary Babb Randolph Cancer Center.
Others: Thomas Memorial, United Hospital Center, Princeton Community, Raleigh General, Mon General, River Park, Camden Clark, Greenbrier Valley and Logan Regional.
VA centers in Beckley, Martinsburg, Huntington and Clarksburg.
The "hospital" tag also catches some veterinary and rehab sites (e.g. Dudley Avenue Animal Hospital).

Schools and colleges

Schools: 562 points and 523 outlines, plus about 600 buildings tagged building=school.
Universities: 6 points and 41 outlines. Named ones include WVU, WVU Tech, West Virginia State, University of Charleston, Fairmont State, Shepherd, Concord, West Liberty, Wheeling, Alderson Broaddus and Bethany.
Colleges: 5 points and 20 outlines. Named ones include Davis & Elkins, WV Wesleyan, Potomac State and several community and technical colleges.
Kindergartens: only a handful.

Other civic and medical places (points / outlines)

Type	Points	Outlines
Pharmacies	177	177
Clinics	123	160
Dentists	80	91
Doctors	39	39
Fire stations	94	226
Police	45	57
Courthouses	28	57
Town halls	36	62
Libraries	7	189
Post offices	492	194
Prisons	11	32
Ambulance stations	13	30
Community centres	26	81
Theatres	19	42
Cinemas	7	31
Veterinary	7	18
Charging stations	58	–
Fire hydrants	4,547	–