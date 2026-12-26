// Adds one to this game's public play count. The same file works in every OpenGameHub game: it
// names the counter after the Pages folder. Call countPlay() whenever a game starts.
(function (root) {
  'use strict';
  let counted = false;

  // Counts once per page load, and only on the live site: never in the APK, a fork or a local copy.
  root.countPlay = function () {
    const at = root.location;
    if (counted || !at || at.hostname !== 'opengamehub.github.io') return;
    counted = true;
    root.fetch('https://opengamehub.goatcounter.com/count?p=/' + at.pathname.split('/')[1] + '&rnd=' + Math.random(),
      { mode: 'no-cors', credentials: 'omit', referrerPolicy: 'no-referrer' }).catch(() => { /* offline or blocked: play on */ });
  };
})(typeof window !== 'undefined' ? window : globalThis);
