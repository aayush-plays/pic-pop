const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const code = fs.readFileSync(path.join(__dirname, '../src/plays.js'), 'utf8');

function play(hostname, pathname, times) {
  const urls = [];
  const window = { location: { hostname, pathname }, fetch: (url) => { urls.push(url); return Promise.reject(new Error('offline')); } };
  vm.runInNewContext(code, { window });
  for (let i = 0; i < times; i++) window.countPlay();
  return urls;
}

test('the live site counts one play per page load, under the game folder', () => {
  const urls = play('opengamehub.github.io', '/pic-pop/', 3);
  assert.strictEqual(urls.length, 1);
  assert.match(urls[0], /^https:\/\/opengamehub\.goatcounter\.com\/count\?p=\/pic-pop&rnd=/);
});

test('the APK, local copies and forks count nothing', () => {
  assert.deepStrictEqual(play('', '/android_asset/index.html', 1), []);
  assert.deepStrictEqual(play('localhost', '/', 1), []);
  assert.deepStrictEqual(play('someone.github.io', '/pic-pop/', 1), []);
});
