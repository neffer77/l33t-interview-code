import fs from 'node:fs';
import assert from 'node:assert/strict';
const manifest=JSON.parse(fs.readFileSync('package.json','utf8'));
const lock=JSON.parse(fs.readFileSync('package-lock.json','utf8'));
for(const [name,version] of Object.entries(manifest.dependencies)){
  assert.match(version,/^\d+\.\d+\.\d+$/);
  const entry=lock.packages['node_modules/'+name];
  assert.equal(entry.version,version);
  assert.match(entry.integrity,/^sha512-/);
  assert.match(entry.resolved,/^https:\/\/registry\.npmjs\.org\//);
}
const ionic=fs.readFileSync('src/platform/ionic-shell.js','utf8');
const phaser=fs.readFileSync('src/civilization/phaser/phaser-bootstrap.js','utf8');
assert.match(ionic,/vendor\/@ionic\/core\//,'Ionic must load from the deployed origin');
assert.match(phaser,/vendor\/phaser\/dist\/phaser\.min\.js/,'Phaser must load from the deployed origin');
assert.doesNotMatch(ionic,/cdn\.jsdelivr\.net|ionicons\.esm\.js|ionic\.js'/,'No duplicate external or retired legacy loader');
assert.doesNotMatch(phaser,/https:\/\/cdn\.jsdelivr\.net\/npm\/phaser/);
console.log('Runtime dependencies pinned by integrity; required City shell/engine source paths are first-party.');
