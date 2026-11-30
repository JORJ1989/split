# The 20' Room

Open `index.html` in a browser (or publish this whole folder on GitHub Pages).

- Story campaign, free-roam maps, demo tours, Movie Mode and the Esc level menu are all in `index.html`.
- **Open World** mode loads `openworld/city.html` (the offline OpenStreetMap city). Keep that file
  next to `index.html`, in the `openworld/` folder.
- `openworld/project/` is the full city-building project. To make a different city, follow
  `openworld/project/README.md`, run `node cli.js export-html ... --out city.html`, and replace
  `openworld/city.html` with the new file.
