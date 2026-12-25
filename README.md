# Pic Pop

A picture puzzle game for the browser and Android. Swap and spin tiles to rebuild each picture, then watch it pop. It has 40 levels and an endless mode, and it works offline.

- **Play in the browser:** https://aayush-plays.github.io/pic-pop/
- **Get the Android app:** download the APK from [Releases](https://github.com/aayush-plays/pic-pop/releases) (Android 8.0 or later)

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
| `src/main.js` | Screens, input, animation and saved progress |
| `android/` | A small Android app that shows the same web game |

## Contribute

Read the [contributing guide](https://github.com/aayush-plays/.github/blob/main/CONTRIBUTING.md). If you use an AI coding agent, it will find its instructions in `AGENTS.md`.

## Release a new version

This part is for maintainers.

1. Raise `versionCode` and `versionName` in `android/AndroidManifest.xml`, and merge that to `main`.
2. Tag the commit with the same version: `git tag v1.1 && git push origin v1.1`.

GitHub Actions then builds the signed APK and adds it to a new release. The web version updates on every push to `main`.

## License

[MIT](LICENSE)
