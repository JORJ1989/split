# TIME SERVED

A 3D browser simulation of life inside the US justice system, played as a **prisoner** or as a **correctional officer**. It's one self-contained HTML file, built with [three.js](https://threejs.org), with no build step needed to play.

> This is a game, not legal advice. All characters are fictional adults. State and facility data are approximations (see [Data accuracy](#data-accuracy)).

## Play

- **Online:** enable GitHub Pages for this repo (instructions below) and open `https://<your-user>.github.io/<repo>/`.
- **Locally:** open `index.html` in a modern browser, or run `python3 -m http.server 8080` and visit `http://localhost:8080`.
- An internet connection is needed on first load to fetch three.js (pinned to r160) from unpkg.

Works on desktop (keyboard, mouse or gamepad), Android, iPhone and iPad (touch, with optional gyro aiming).

## Features

- **50 states, 293 real-world facilities:** county jails, state prisons, and reception/intake centers, each with its own 3D style and compound layout.
- **500 charges and a randomized legal process:** arrest, first appearance, bail, grand jury or preliminary hearing, motions, plea offers (including Alford pleas), bench or jury trial and sentencing. Each step cites a real US Supreme Court decision.
- **Classification:** intake screenings and a points-based custody level, with reclassification every 6 months.
- **1,000 fixed inmates:** 24 have written storylines. All have daily moods and activities, and some approach you on their own.
- **Daily life:** commissary (103 items), tablet, phone calls, letters, visits, jobs, programs, appeals and parole.
- **Guard mode:** shifts, inmate requests, counts, security rounds, searches, incidents, grades, pay and promotions.
- **Time controls:** fast-forward, rewind, skip lock-in, and a real calendar starting at today's date.
- **25 camera modes:** you can also look out your cell window, use photo mode with filters, watch replays, and record a trailer video.
- **Minigames, emotes, daily challenges, achievements and hidden keepsakes.**
- **Accessibility:** key rebinding, reduce motion, high contrast, subtitles and text size.

## Visual upgrade (v2 look)

- Rebuilt people: modelled bodies, knees/elbows animation, faces with eyes and brows, hair styles, ID patches, guard caps/belts/badges, contact shadows.
- Procedural materials: painted block walls with wear, tiled floors, asphalt with court lines, grass, brushed steel, wood grain, chain-link fence.
- Sky dome with clouds, sun glow, dusk colours and stars; sun shadows follow the player; reflections on metal; lamp halos; fill lights.
- Detailed cells, dayroom, yard, courtroom and tree line; working wall clock.
- Re-framed chase cameras (rule-of-thirds offset, speed FOV, gentle breathing).

## Repository layout

```
index.html                 the built, playable game (what GitHub Pages serves)
src/shell.html             page markup and styles (placeholders /*LOGIC*/ and /*GAME*/)
src/logic.js               simulation core: state rules, charges, case law, registry, guard mode, tests
src/game.js                three.js world, cameras, controls, UI
build.py                   inlines src/*.js into src/shell.html  ->  index.html
tests/run-tests.mjs        runs the simulation tests in Node
.github/workflows/pages.yml  builds, tests and deploys to GitHub Pages on push to main
```

## Develop

```bash
python3 build.py          # rebuild index.html after editing src/
node tests/run-tests.mjs  # 18 simulation tests (also run in CI)
```

In the game, the debug panel (`` ` `` key) runs the same tests plus camera checks, and **🧪 Camera self-test** checks all 25 camera modes in 10 rooms using the real renderer.

## Deploy to GitHub Pages

1. Create a new repository and push these files to the `main` branch.
2. In the repository, go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
3. Push again, or run the workflow by hand. The site URL appears in the workflow summary.

To deploy without the workflow, choose **Deploy from a branch → main / (root)** instead. `index.html` is already built, and `.nojekyll` is included.

## Controls (defaults, rebindable)

| Action | Keyboard | Gamepad | Touch |
|---|---|---|---|
| Move / look | WASD · drag mouse or arrows | Left / right stick | Floating joystick · drag right side |
| Interact | E | A | Orange action button · double-tap |
| Sprint / crouch | Shift / X | RT / LT | 🏃 / 🧎 |
| Cameras | V picker · [ ] · 1–0 · C options | LB / RB · Back | 🎥 buttons · ⚙ |
| Time | Space pause · +/− speed · Ctrl+Z rewind · \ skip lock-in | D-pad | Top time bar |
| Emotes / photo / replay | F4 / F8 / F7 | LT + A/B/X/Y | 😀 |
| Calendar / challenges | F2 / F3 | | ⋯ drawer |

## Data accuracy

Values in the game are labelled **VERIFIED** (checked against a named source), **TYPICAL** (an approximation) or **UNKNOWN**. Hover a label in the game to see its source. Most state rules, wages, prices and facility details are TYPICAL and dated **2026-11-30**. Case law is paraphrased from landmark US Supreme Court decisions. To improve accuracy, edit `STATE_RULES` / `makeRules`, `FACILITIES` and `CHARGES` in `src/logic.js`.

## License

No license has been chosen yet. Add a `LICENSE` file before publishing if you want others to be able to reuse the code. three.js is MIT-licensed and loaded from a CDN.
