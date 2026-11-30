# CAR 1

Open world driving, rideshare and racing in the browser, built with Three.js 0.160.0 (loaded from jsDelivr, so an internet connection is needed).

## Publish on GitHub Pages

1. Create a new repository on GitHub.
2. Unzip, then upload the **contents** of the `car1` folder, so `index.html` is at the top level of the repository.
3. Go to **Settings > Pages**. Under **Build and deployment** choose **Deploy from a branch**, then `main` and `/ (root)`, and save.
4. After a minute or two the game is at `https://YOUR-USERNAME.github.io/YOUR-REPO/`.

## Run locally

Open `index.html` in a browser, or run `python3 -m http.server` in this folder and visit http://localhost:8000.

## Single-file build

`python3 build.py` writes `dist/car1.html`, the whole game in one file.

## Controls

W A S D or arrows drive, Space handbrake, E pick up / drop off, Tab map, C camera, U units, R reset, Esc pause, M mute, F duty, Q siren, G roadside fuel when empty.

## Files

- `index.html`: page layout and menus
- `css/style.css`: styling

JavaScript, in load order (the files share one global scope):

- `js/core/config.js`
- `js/world/roads.js`
- `js/world/water.js`
- `js/world/queries.js`
- `js/game/events.js`
- `js/render/scene.js`
- `js/render/geometry.js`
- `js/world/flora-birds.js`
- `js/world/road-mesh.js`
- `js/world/sites.js`
- `js/world/buildings.js`
- `js/world/buildings-more.js`
- `js/world/placement.js`
- `js/world/props.js`
- `js/world/nature.js`
- `js/world/street-furniture.js`
- `js/world/race-circuit.js`
- `js/game/save.js`
- `js/vehicles/specs.js`
- `js/vehicles/models.js`
- `js/game/beacons.js`
- `js/game/audio.js`
- `js/game/physics.js`
- `js/game/fuel-robotaxi.js`
- `js/game/birds.js`
- `js/game/rideshare-missions.js`
- `js/game/people.js`
- `js/ui/controls-garage.js`
- `js/game/race-mode.js`
- `js/ui/maps-dashboard.js`
- `js/ui/splash-setup.js`
- `js/main.js`

Common edits: driving feel in `js/core/config.js`, vehicles in `js/vehicles/specs.js`, buildings in `js/world/buildings*.js`.
