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
// The browser must not depend on a third-party Python CDN, including fallback.
assert.equal(manifest.dependencies.pyodide,'314.0.3');
for(const file of ['python-worker.js','python-runtime-gate.js','app.js','src/platform/phase43-p0-runtime.js']){
  const source=fs.readFileSync(file,'utf8');
  assert.doesNotMatch(source,/cdn\.jsdelivr\.net\/pyodide/,'External Python runtime remains in '+file);
  if(file==='python-worker.js'||file==='python-runtime-gate.js')assert.match(source,/vendor\/pyodide\//,'Missing same-origin runtime in '+file);
}
const staging=fs.readFileSync('scripts/stage-runtime-deps.mjs','utf8');
for(const name of ['pyodide.mjs','pyodide.asm.mjs','pyodide.asm.wasm','python_stdlib.zip','pyodide-lock.json','LICENSE.txt','CPYTHON-LICENSE.txt'])assert.ok(staging.includes(name),'Missing packaged core or notice '+name);
assert.doesNotMatch(fs.readFileSync('sw.js','utf8').split('self.addEventListener')[0],/vendor\/pyodide/,'Do not eagerly precache the Python core');
