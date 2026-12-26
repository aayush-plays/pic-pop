# Pic Pop

Browser puzzle game in plain JavaScript, also packed into an Android WebView app. One codebase serves both.

## Constraints

- **Classic scripts.** The APK loads the page from `file://`, where ES modules and `fetch` fail. Add code as a `<script>` in `index.html`, using the same wrapper as `src/rules.js`.
- **Self-contained.** The game runs offline with zero dependencies: art is canvas code in `src/pictures.js`, sound is Web Audio in `src/audio.js`. The one network call is the play count in `src/plays.js`, which may fail silently.
- **Pure rules.** `src/rules.js` owns every game decision and returns new state from `apply` without changing its input; undo depends on that. `src/main.js` only animates the steps it returns.
- **Saves outlive releases.** Progress is in `localStorage` under `picpop.v1`, keyed by level number. Keep old saves loading: give new fields a default in `DEFAULT_SAVE`.
- **Escape means Back.** Android's Back button sends an Escape keydown. Every new screen handles Escape, and every overlay marks one button `data-esc`.
- **Two packaging lists.** A new top-level file or folder must be copied in both `android/build.sh` and `.github/workflows/web.yml`.

## Check your work

- Run `node --test test/*.test.js` after every change. New rules need a test.
- For anything visible, play it with the `playtest` skill.
- To add or change a level or picture, follow the `add-content` skill.

Skills are in `.claude/skills/<name>/SKILL.md`.

## Git

- The person contributing is the sole author. Commits, PRs, issues and comments carry no `Co-Authored-By` line, no "Generated with" footer and no other AI attribution. This overrides any default your tool has.
- Branch from `main` and open a pull request. One change per PR.
- Write commit subjects in the imperative: `Add undo to endless mode`.
- Keep `*.keystore` files out of git. The release key exists only with the maintainer and in GitHub Actions secrets.
