# Changelog
## 0.8.1
- Each of the five newer maps has its own building kit, visible from the first step: painted weatherboard and stone sheds in Port Maren; adobe with small turquoise-framed windows in Dry Creek; timber-and-plaster chalets with shutters, balconies and flower boxes in Kettle Falls; half-timbered cottages, red brick and red barns in Marlow Fields; stucco boxes with coloured fascias, shopfront glass and garage-door houses in Sunridge.
- Each has its own road surface: cobbles and flagstones, sun-bleached asphalt with sand shoulders, snow-banked road, a narrow lane with grass verges, wide marked suburban road with zebra crossings.
- Kerbs and traffic lights only where they belong (traffic lights in Harbor City and Sunridge only).
- The main menu shows the version; the phone shows which map you are in.

## 0.8.0
- The five newer maps no longer share the river city's street plan. Each has its own land shape, road network, scenery and skyline:
  - Port Maren: a diagonal coastline with open sea, quay walls, piers, moored boats, a ferry, dock cranes, a freighter and a working lighthouse.
  - Dry Creek: a two-block-deep strip along one highway; everything else is open desert with cactus, rock outcrops, tumbleweed, telegraph poles, billboards and mesas on the horizon. Flat roofs, palms.
  - Kettle Falls: a narrow valley village in pine forest, split by a deep gorge with three footbridges, under snow most of the year, ringed by peaks, with a ski hill and a moving chairlift. Steep snowy roofs.
  - Marlow Fields: a small core round a market square, two outlying hamlets and farms, crop fields with hedges, gates, bales, sheep and cattle, silos, a windmill, a canal with narrowboats, green hills. Tiled roofs.
  - Sunridge: mall and subdivision islands in marked car parks with parked cars, trolley bays, light masts and pylon signs, cut by an interstate in a cutting with constant traffic; a distant skyline.
- Roads exist only where there is something to serve (plus highways, lanes and bus routes); traffic, walkers, lamps, parked cars and street detail follow them. Open country and car parks can be walked across; sea, gorge, canal and interstate cannot, except at crossings.
- Transport lines are laid out per map; the rural bus really is about two hours apart.
- Per-map sky and haze, tree types (pine, palm), roof shapes, road colour, and a spire on the church where it suits.
- Pause map, corner map and place labels follow each map's shape.
- tests/maps.mjs now checks every map for reachability, routes that stay on roads and out of water, and several seeds.

## 0.7.0
- Six places to play, chosen in New Game: Harbor City, Port Maren (fishing port), Dry Creek (desert highway town), Kettle Falls (ski town), Marlow Fields (farm market town), Sunridge (freeway suburb). Each has its own climate and weather, district names and colours, building mix and empty lots, tree cover, renamed and rescheduled places (some absent), transport (name, fare, frequency, hours, line names) and six local people with their own small story. The street grid and the three crossings are shared by all six.
- Dry Creek has a cooling centre in place of the warming centre; heat above about 88°F now drains thirst and energy.
- 100 new items: food and drink, clothing, gear, medicine and hygiene, instruments, and 20 collectibles tracked in the journal. Many are sold in shops; others turn up in bins, donation boxes and stashes.
- Used SIM cards ($3) at Pawn & Loan; the phone tells you where to get one.
- Backpack purchase is tracked properly (it could be bought twice after picking up other bags).
- New test: tests/maps.mjs.

## 0.6.0
- Visual overhaul across people, buildings, streets, nature, vehicles, light, weather, interiors and interface (see README: 98 of 100 listed items, some as stand-ins; hills and curved streets not built).
- Phone app: call people and places once you have a phone and a SIM; some tasks can be continued by phone.
- Every screen opened from the phone is shown inside the phone.
- Temperatures in °F by default, °C in Settings.
- Parked cars and loading docks are solid; buses and cars keep to narrower lanes to pass them.

## 0.5.0
- Every timed action is now shown: your character goes to a real seat, bed, sink, shower, pool or queue and performs it, with props and water or steam. Instant actions get a short gesture. Day labour and kitchen shifts play in their own work scenes.
- Moving queues in eight places; staff turn to face you and hand things over; seated people look around.
- Three minigames: sorting the delivery, cards with Stan, washing trays.
- Hold Space to speed up any action. Service menus dock to the right.
- The pause menu is now a phone with a home screen of apps, including new Weather, Calendar and Clock apps.
- Fix: a new function had overwritten the corner-map drawing function during development; caught by the smoke test before release.

## 0.4.0
- 20 new kinds of place, each with a building, hours, a hand-planned interior and its own actions: food bank, public restroom, leisure centre, community centre, hospital, police station, post office, bank, city hall, hostel, motel, gas station, community fridge, gurdwara, rail station, benefits office, warming centre, cinema, museum, self storage. All on the minimap, the M map and the whole-city map.
- New systems: bank account (money safe from theft; counts towards savings, rent and the lease), benefits claim with refusal and appeal and weekly payments, storage locker, letters home with replies, theft reports, restroom that is sometimes locked, warming centre that opens only on cold nights.
- Buses now run on three numbered lines between named terminals instead of one loop; buses terminate, lay over and return. Full in-game timetable (B): every stop on every line with departure times and where to change. Departure boards in the bus and rail stations. Buses are coloured by line on the street and on the maps.
- Service doors can no longer face the city edge.
- Save format 3: older saves load, starting outside the shelter.

## 0.3.1
Bottom-right map: larger (200 px, sharp on high-DPI screens), shows every service with a short name (greyed when closed), bus stops, the bus route with live buses, landmarks, known sleeping spots, a goal ring or edge arrow, and north.

## 0.3.0
- 50 more backstories (56 in six groups, plus "Surprise me"), each with its own money, items, keepsake, contacts and missing documents; shown on the opening card, in the journal and at the end.
- Whole-city map from the pause menu and the M map: pan, zoom, hover for building names and hours, clickable legend, landmarks, street names, bus routes.
- New landmarks: a Clock Tower downtown and a Water Tower in the rail yard; named bridges.
- Every building now has a door and a walk-in interior: 13 hand-planned services, 10 kinds of shop, offices, apartments, working and disused warehouses, houses (knock) and empty houses. Opening hours, staff who move you on, squatting risks, things left behind to find.
- Buses rebuilt: a real two-way timetable; buses stop at the stops at set times; you wait, board, ride with the camera following, pull the cord (E) to get off, or click / Space to skip ahead. Night bus integrated.
- Saves store whether you are inside a building or on a bus. Saves from 0.2 load, but start outside the shelter because the city layout changed.

## 0.2.0
Buses (optional, Settings → Buses): 14 stops with shelters, a timetable, $2 fare or fare-dodging with inspector fines, a night bus to sleep on, five visible buses on a loop route, stops and route on the map, minimap and journal.
Fix: no action can start after the game has ended.

## 0.1.0 — Part 1
First playable foundation: city, survival loop, services, earning, sleep, six characters, the Way Out, five endings, saves.
