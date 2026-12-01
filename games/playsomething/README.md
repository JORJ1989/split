# Play Something!

260+ free card, casino, puzzle, word and arcade games in a single offline app. No sign-up, no ads, no tracking — data stays on the device.

## Publish (5 minutes)
1. Create a GitHub repo.
2. Upload everything in this folder (keep `.github/` and `.nojekyll`). Web uploads can skip hidden files, so check they arrived.
3. **Settings → Pages → Source: GitHub Actions.** The *Deploy site* workflow publishes `https://YOUR-USER.github.io/YOUR-REPO/`.
4. iPhone and Android users can install straight from that page (PWA, works offline).

## Build the downloadable apps
Push a version tag — GitHub builds everything and attaches it to a Release:
```
git tag v1.4.1 && git push origin v1.4.1
```
(or run **Build apps and release** manually from the Actions tab).

| Platform | Release file | How |
|---|---|---|
| Windows | `GamesHub-Windows.exe` | Electron + NSIS |
| macOS | `GamesHub-Mac.dmg` | Electron (unsigned) |
| Linux | `GamesHub-Linux.AppImage` | Electron |
| Android | `GamesHub-Android.apk` | Capacitor (debug-signed, installable) |
| iPhone / iPad | — | Safari → Share → Add to Home Screen (PWA) |

The app does not link to these files. Download them from the repo's Releases page. The in-app **ℹ️ → Install** tab covers installing from the browser.

## Honest notes
- Unsigned builds: Windows SmartScreen and macOS Gatekeeper show a warning the first time (Windows: More info → Run anyway; macOS: right-click → Open). Code-signing certificates are needed to remove it.
- A native iOS app needs an Apple Developer account ($99/yr) and Xcode; this repo uses the home-screen web app instead.
- Android release for Google Play needs a proper signing key; the APK here is for direct install.
- The workflows were written without being able to run them; if a build step fails, the Actions log shows which — most likely a version bump to `electron`/Android SDK.

## Updating the games
Replace `index.html` with the new build, bump the version in `app/package.json`, `sw.js` and `VERSION` in `index.html`, push, tag.

## Card Room theme
In-game design for the Solitaire, Poker and Blackjack games. Source lives in `theme-src/` (`theme.css`, `theme.js`, subsetted fonts). After editing it, run `python3 theme-src/build.py` to write it into `index.html`, then bump the version in `sw.js`.

## Shared improvement layer
Accessibility, layout and robustness fixes for all games and the home screen live in `src/` (`store.js`, `early.js`, `game.js`, `game.css`, `hub.js`). After editing, run `python3 src/build.py` to write them into `index.html`, then bump the version in `sw.js`.
