<p align="center">
  <a href="https://opengamehub.github.io/pic-pop/"><img src="docs/banner.png" alt="Pic Pop: rebuild the pictures, pop them all" width="100%"></a>
</p>

<p align="center">
  <a href="https://github.com/opengamehub/pic-pop/releases/latest"><img src="https://img.shields.io/github/v/release/opengamehub/pic-pop?label=release&color=ff4fa3" alt="Latest release"></a>
  <a href="https://github.com/opengamehub/pic-pop/actions/workflows/web.yml"><img src="https://github.com/opengamehub/pic-pop/actions/workflows/web.yml/badge.svg?branch=main" alt="Web build status"></a>
  <a href="https://github.com/opengamehub/pic-pop/actions/workflows/android.yml"><img src="https://github.com/opengamehub/pic-pop/actions/workflows/android.yml/badge.svg?branch=main" alt="Android build status"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/opengamehub/pic-pop?color=5aa9ff" alt="MIT license"></a>
</p>

<p align="center">
  <a href="https://opengamehub.github.io/pic-pop/"><img src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fopengamehub.goatcounter.com%2Fcounter%2F%252Fpic-pop.json&query=%24.count&suffix=%20plays&style=for-the-badge&label=%F0%9F%9A%80%20Play%20now&labelColor=2b1a5e&color=8b5cf6" alt="Play Pic Pop in your browser" height="36"></a>
  &nbsp;
  <a href="https://github.com/opengamehub/pic-pop/releases/latest/download/pic-pop.apk"><img src="https://img.shields.io/github/downloads/opengamehub/pic-pop/total?style=for-the-badge&label=%F0%9F%A4%96%20Android%20downloads&labelColor=12402a&color=2ea44f" alt="Download Pic Pop for Android" height="36"></a>
</p>

# Pic Pop

A picture puzzle game for the browser and Android. Swap and spin tiles to rebuild each picture, then watch it pop.

<img src="docs/play.gif" alt="A level being solved: tiles are dragged into place and finished pictures pop" width="280" align="right">

- **40 levels** that add spinning tiles, look-alike pictures and ice as you go
- **Endless mode**, where new pictures keep dropping until the board is full
- **27 pictures**, all drawn in code
- **Works offline**, with no ads or accounts. The browser version counts plays with [GoatCounter](https://www.goatcounter.com), which uses no cookies and also notes country and browser type; the app sends nothing
- **Touch, mouse or keyboard**

### How to play

- **Drag** a tile onto another to swap them.
- **Tap a tile twice** to spin it.
- **Finish a picture** and it pops. The white frame corners show where each tile goes.
- **Save moves** to earn more stars.

The Android app needs Android 8.0 or later. Android asks you to allow installs from your browser the first time.

<br clear="right">

## Screenshots

| Menu | Frozen tiles | Endless mode | Level complete |
|:---:|:---:|:---:|:---:|
| <img src="docs/menu.png" alt="Main menu" width="200"> | <img src="docs/ice.png" alt="Level 26 with frozen tiles" width="200"> | <img src="docs/endless.png" alt="A picture popping in endless mode" width="200"> | <img src="docs/win.png" alt="Three stars after a perfect level" width="200"> |

## Run it locally

Open `index.html` in a browser. There is nothing to install or build.

Run the tests with Node.js:

```sh
node --test test/*.test.js
```

## Build the APK

You need JDK 21 and the Android SDK. On macOS:

```sh
brew install openjdk@21
brew install --cask android-commandlinetools
sdkmanager "platforms;android-36" "build-tools;36.0.0"
./android/build.sh
```

On other systems, set `JAVA_HOME` and `ANDROID_HOME` before you run the script.

The first build creates your own signing key. Android refuses to install your build over the released app because the keys differ, so uninstall one before you install the other.

## How the code is organized

| Path | What it does |
|---|---|
| `src/rules.js` | Game rules and levels, with no drawing or input |
| `src/pictures.js` | Every picture, drawn in code |
| `src/audio.js` | Sound effects, made with Web Audio |
| `src/plays.js` | Adds one to the public play count on the live site |
| `src/main.js` | Screens, input, animation and saved progress |
| `android/` | A small Android app that shows the same web game |
| `docs/` | Images for this page |

## Contribute

Read the [contributing guide](https://github.com/opengamehub/.github/blob/main/CONTRIBUTING.md). If you use an AI coding agent, it will find its instructions in `AGENTS.md`.

## Support

The game is free, with no ads. If you enjoy it, [buy me a chiya on Patreon](https://www.patreon.com/cw/AayushKalikote) 🍵 (that's Nepali milk tea).

## Release a new version

This part is for maintainers.

1. Raise `versionCode` and `versionName` in `android/AndroidManifest.xml`, and merge that to `main`.
2. Tag the commit with the same version: `git tag v1.1 && git push origin v1.1`.

GitHub Actions then builds the signed APK and adds it to a new release. The web version updates on every push to `main`.

## License

[MIT](LICENSE)
