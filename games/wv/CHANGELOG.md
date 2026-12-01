# Ridgeline Roads v4: 200 more improvements, touch controls, new cameras and detail levels

v4 adds three new modules (`js/life3.js` for real-world features and landmarks, `js/bldtex.js` for building
textures, `js/touch.js` for phones and tablets), a new data layer (`xtra/`, 466,950 extra OpenStreetMap
features across 30,842 map tiles), and changes to the world, life, sky, atlas and main modules.
Numbering carries on from v3.

## A. 100 realism and real-location improvements (401–500)

### New real-world data
401. A new OpenStreetMap layer adds 466,950 features that the base map didn't carry. It loads per tile alongside the roads and buildings.
402. Power-station cooling towers are built at their real sites, with the hyperbolic shape and a steam plume.
403. Memorials stand at their real locations: statues, busts, obelisks, crosses, plaques and war memorials. Their names and inscriptions show in the HUD as you pass.
404. Roadside historical markers stand where the state placed them. Each state's markers have their own colours.
405. Cannons stand at battlefields and memorials.
406. Display pieces on plinths: locomotives, cabooses, aircraft, tanks and ships.
407. Waterfalls have animated falling water, rocks and mist.
408. Natural rock arches.
409. Cave entrances.
410. Mine adits in the hillsides, and headframes over the shafts.
411. Observatories and radio telescopes.
412. Watermills, with wheels that turn.
413. Toll plazas with a canopy and booths on the turnpikes.
414. Bourbon distilleries have rickhouses and barrels.
415. Wineries.
416. Breweries, with grain silos.
417. Roadside farm stands.
418. Public art: sculptures and murals at their mapped spots.
419. Observation towers and bell towers.
420. Park gazebos.
421. Speed cameras.
422. Speed bumps across the road where they're mapped.
423. Giant roadside crosses where they're mapped.
424. Freestanding street clocks.
425. Roller coasters follow their real track layouts, with a height profile and a five-car train that runs the circuit.
426. Pittsburgh's inclines (funiculars) climb the slope, with moving cars.
427. Truss bridges get steel trusses.
428. Arch bridges get their arches.
429. Suspension bridges get towers and cables.
430. Cable-stayed bridges get pylons and fanned stays.
431. Railway station platforms.
432. Racetracks.
433. Cliffs are drawn as rock faces.
434. Dams are built from their mapped lines: earthen dams when they're short, concrete dams when they're long.
435. Weirs on rivers.
436. Lock gates on the navigable rivers.
437. Piers out over the water.
438. Breakwaters and groynes.
439. Airport runways, with their real numbers, edge lines and threshold markings.
440. Taxiways and aprons.
441. Helipads.
442. Stadiums get a seating bowl in the home team's colours and light towers that light up at night.
443. Swimming pools, which are covered over in winter.
444. Golf greens, each with a flag pin.
445. Golf bunkers.
446. Golf tees, fairways and water hazards.
447. Storage tank farms.
448. Solar farms are laid out as rows of panels.
449. Landfills.
450. Marinas, with docks.
451. Grandstands.
452. Tennis courts, with nets.
453. Baseball diamonds, with bases and a backstop.
454. Soccer and football fields, with goals.
455. Basketball courts, with hoops.

### Landmarks modelled at their real coordinates
456. West Virginia State Capitol, with its gold dome.
457. Pennsylvania State Capitol, with its green dome.
458. Kentucky State Capitol, with its white dome.
459. Ohio Statehouse, with its cupola.
460. Green Bank Telescope, with its 100 m dish.
461. Seneca Rocks, the fin of rock above the valley.
462. Fort McHenry, the star fort with its flag.
463. Baltimore's Washington Monument column.
464. Thomas Point Shoal Light, the screwpile lighthouse.
465. Perry's Victory Monument, the Doric column at Put-in-Bay.
466. Mill Mountain Star, which lights up at night over Roanoke.
467. The Longaberger Basket Building, with its handles.
468. The Point State Park fountain, with its jet of water.
469. The Louisville Slugger giant bat.
470. Cathedral of Learning, with its Gothic crown.
471. PPG Place, with its glass pinnacles.
472. The Mothman statue in Point Pleasant.
473. Pittsburgh's river bridges are painted Aztec gold.
474. The Roebling Suspension Bridge in Covington is painted blue.

### Regional character
475. Across Kentucky's burley belt, most barns are the black-painted tobacco barns.
476. Southern Maryland's tobacco barns are black too.
477. Pennsylvania Dutch country has classic barn red.
478. The northern dairy counties have white barns.
479. Barns in the high mountains are weathered grey.
480. Hex signs hang in twos and threes on barns in Berks, Lehigh and Lancaster counties.
481. Barns along the roads of the Ohio Valley, West Virginia and western Pennsylvania sometimes carry a painted "Chew Mail Pouch Tobacco" ad.
482. Amish buggy tops match the community: grey in Lancaster County and black in Holmes County.
483. In Pennsylvania's Big Valley, buggies have the yellow and white tops, and the valley now counts as Amish country.
484. CSX freights run in Maryland, Kentucky and most of West Virginia, in dark blue with a yellow nose.
485. Norfolk Southern runs across Pennsylvania, Virginia and the southern coalfields, in black with a white stripe. Ohio has both.
486. Passenger trains run in Amtrak silver, with red, white and blue bands.
487. State police cruisers patrol the interstates in a paint scheme for each state, with a side stripe and a push bar.
488. Sycamores, with pale bark and white winter limbs, line the rivers and streams.
489. Loblolly pines, with tall bare trunks, grow on the Maryland and Virginia coastal plain.
490. Western and south-central Kentucky run on Central time: the clock goes back an hour when you cross the line, and you get a toast saying so.
491. The sun and shop hours follow the local time zone, and the HUD clock shows "CT" in Central time.
492. Landmarks appear on the road atlas as gold stars, and their names show as you zoom in.
493. The atlas search finds landmarks by any word in their name, such as "fort", "capitol" or "bat".
494. The minimap shows the names of nearby streets.
495. The minimap shows route shields: blue for interstates, white for US and state routes.
496. Memorial inscriptions and artwork names show on the place card as you pass.
497. Stadium lights come on at night.
498. Hex signs come in six traditional rosette and star patterns.
499. Locomotive cab and nose details follow the railroad: CSX's yellow nose and grey cab roof, and Amtrak's stripes.
500. Mail trucks carry a red pinstripe.

## B. 100 more detail for 3D objects and maps (501–600)

### Building textures (new canvas atlases, each with colour, bump and night-light maps)
501. Brick with sash windows and stone lintels.
502. Brick with arched windows.
503. Brick industrial lofts with big multi-pane windows.
504. Brick with shuttered windows.
505. Stone with lintel windows.
506. Stone with paired arched windows.
507. Office walls with ribbon windows.
508. Modern grid facades.
509. Lap siding.
510. White-trim siding.
511. Shingle siding.
512. Board-and-batten siding.
513. Shopfronts with two display windows and a door.
514. All-glass shopfronts.
515. Shopfronts between brick piers.
516. Roll-up service doors.
517. Glass curtain walls in four tints, with mullions.
518. Corrugated metal.
519. Ribbed metal panels.
520. Barn board-and-batten.
521. Concrete block.
522. Asphalt shingle roofs.
523. Slate roofs.
524. Standing-seam metal roofs.
525. Gravel flat roofs.
526. Bump maps give mortar joints, sills and frames real depth in the light.
527. At night, a random mix of windows lights up warm or cool.
528. Building colour tints only the wall. Frames, glass, trim and doors keep their own colours.
529. Each building picks its own style from its type, age and setting.
530. One-storey houses get siding scaled to their height, so the boards aren't stretched.

### Building geometry
531. Cornices project at the roofline.
532. Old brick and stone buildings get heavier cornices.
533. A stone belt course runs above shopfronts.
534. Window air-conditioner units sit in the upper-floor windows.
535. Glass towers get a dark crown band.
536. Pitched roofs overhang the walls at the eaves.
537. Fascia boards run along the eaves.
538. Downspouts run down the corners.
539. Every house has a front door that faces the road.
540. Doors have frames and brass knobs.
541. Doors have a concrete stoop and steps.
542. There's a lamp beside the front door.
543. Barns get big sliding doors with the white X.
544. Barns get a hay-loft door.
545. Barns get a ventilator on the ridge.
546. Churches get double doors.
547. About 30% of mid-rise brick city buildings get fire escapes.

### Vehicles
548. Cars get a painted roof panel.
549. Cars get front and rear bumpers.
550. Cars get wing mirrors.
551. School buses get black rub rails.
552. School buses get a stop arm and a crossing arm.
553. School buses get roof hatches.
554. City buses get a lit destination sign, mirrors and a skirt.
555. Semis get chrome fuel tanks and a grille.
556. Semis get a sleeper cab, air horns and mud flaps.
557. Pickups get an open bed with a liner.
558. Pickups get a chrome grille, a step bumper and mirrors.
559. Fire engines get a white cab roof, chrome compartments, a hose bed and a reflective stripe.
560. Ambulances get rear doors with windows, corner warning lights and a step.

### Street furniture and trees
561. Traffic signals get black backplates with yellow reflective borders.
562. Each signal lens gets a sun visor.
563. Signal poles get a concrete footing.
564. Signal poles get a pedestrian push-button.
565. Street lights are cobra-heads, with a grey housing over the lens.
566. Street light poles get a footing and a bracket.
567. Utility poles get glass insulators on the crossarm.
568. Utility poles get a lower neutral arm and a pole-top pin.
569. Transformers on utility poles get a lid and a bracket.
570. Transmission pylons get hanging insulator strings.
571. Fire hydrants get a pumper nozzle, a bonnet nut and a base flange.
572. Fire hydrants get a tall marker flag for the snowplows.
573. Benches get armrests, a centre leg and a back rail.
574. Litter bins get a lid ring, a dark liner and slats.
575. Bus stop signs get a route and schedule holder.
576. Old-style post lamps get a base and a finial.
577. Pines get a third tier.
578. Silos get hoop bands and an unloader chute.

### Maps
579. Minimap street names stay upright and don't overlap, nearest streets first.
580. Interstate shields on the minimap are red and blue.
581. The minimap has a scale bar.
582. The atlas has a scale bar in miles that rescales as you zoom.
583. On touch screens, the atlas hint explains the touch gestures.

### Detail levels: twice the draw distance for full detail
584. A new detail setting has four levels: Low, Standard, High and Ultra. G cycles through them, and the game remembers your choice.
585. High is the new desktop default. It draws mid-detail tiles twice as far as v3 (3 tiles out instead of 2).
586. Ultra fully decorates twice the area around you, then draws mid-detail 4 tiles out.
587. Tree and forest density scales with the detail level, up to twice v3's.
588. The sun's shadow coverage grows with the detail level, up to 600 m across.
589. On High and Ultra, shadows use a 4096-pixel map, so they stay sharp over the larger area.
590. Render resolution follows the detail level.
591. Phones and tablets start on Standard.
592. Add `?detail=0` to `3` to the URL to override the setting.

### Camera angles
593. The cameras are now: Chase, High chase, Hood, Cinematic, Orbit, Overhead, Drone and Side tracking. C cycles them and shows the name.
594. Cinematic is a low, long-lens camera (48° field of view) for showing off the scenery.
595. Overhead looks straight down from 140 m.
596. Drone sweeps high over your shoulder, for city skylines and river valleys.
597. Side tracking runs alongside the truck.
598. Orbit circles slowly around you.
599. On touch screens, swipe-to-look turns the Chase, High chase, Hood and Cinematic cameras around the truck.
600. Pinch-zoom on touch screens zooms every camera in or out, from close-up to wide.

## C. Touch controls for phones and tablets (bonus)

- An analogue stick: steer the truck, or walk and turn on foot. Steering is proportional, not on or off.
- Gas, brake/reverse and handbrake pedals. On foot, these become Run and Jump.
- Swipe anywhere on the view to look around. The view eases back behind you a few seconds after you let go.
- Pinch to zoom the camera. Double-tap to switch cameras.
- A tool tray with get-out, camera and atlas buttons. The ⋯ button opens the rest: job, horn, lights, weather, time-lapse, hour back and forward, rescue, sound, detail and full screen. The full-screen button also locks the screen to landscape where the phone allows it.
- Short vibrations confirm presses on Android.
- Separate layouts for phones held sideways, phones held upright (with a turn-sideways hint) and tablets. All of them respect notches and the home bar.
- In the atlas, one finger pans, two fingers pinch-zoom, and a double-tap zooms in. The search box no longer pops up the keyboard by itself.
- Home-screen web-app tags, with no page zooming and no pull-to-refresh.
- Turned on automatically on touch screens. Add `?touch=1` to force it on a desktop.

## D. Fixes

- Signs no longer read backwards when you see them from behind.
- Building walls facing the camera could vanish at some angles. Facades are now drawn double-sided.
- Hotkeys sent from touch buttons opened the atlas and then closed it straight away. They now go through the same path as the keyboard.
- On some phones, pressing a touch button could throw an error when the browser refused pointer capture.
- Fort McHenry's flag was drawn at the wrong scale.
- OpenStreetMap outlines of the Green Bank Telescope and other modelled landmarks stood as plain blocks over the models. Those outlines are now skipped.
- Along rivers and lakes, the high corners of the bank poked through the water as pale zigzag triangles. Shore ground now sits just under the water line, and shoreline foam fades smoothly instead of forming a ring of pale squares.
- Sun glitter on water showed a regular checkerboard from a distance. The ripples now use six irregular wave trains, and the fine ones fade out with distance.
- If a self-hosted terrain folder was missing a tile, that area sat at sea level and whole towns ended up under the river. Missing tiles now fall back to the public elevation tiles.
