// Only official locked package distribution assets are published, not npm tooling.
import fs from 'node:fs';
import path from 'node:path';
const out=path.resolve(process.argv[2]||'_site');
const vendor=path.join(out,'vendor');
const lock=JSON.parse(fs.readFileSync('package-lock.json','utf8'));
const manifest=JSON.parse(fs.readFileSync('package.json','utf8'));
for(const [id,version] of Object.entries(manifest.dependencies)){
  const actual=JSON.parse(fs.readFileSync(path.join('node_modules',id,'package.json'),'utf8')).version;
  const locked=lock.packages['node_modules/'+id];
  if(actual!==version||locked?.version!==version||!locked.integrity?.startsWith('sha512-'))throw Error('Unverified runtime package '+id);
}
function copy(src,dst){
  if(!fs.existsSync(src))throw Error('Missing runtime asset '+src);
  const dest=path.join(vendor,dst);fs.mkdirSync(path.dirname(dest),{recursive:true});
  fs.cpSync(src,dest,{recursive:true});
}
const ionic='node_modules/@ionic/core/';
copy(ionic+'dist/ionic','@ionic/core/dist/ionic');
copy(ionic+'css/ionic.bundle.css','@ionic/core/css/ionic.bundle.css');
copy(ionic+'LICENSE','@ionic/core/LICENSE.txt');
copy('node_modules/ionicons/LICENSE','@ionic/core/IONICONS-LICENSE.txt');
copy('node_modules/phaser/dist/phaser.min.js','phaser/dist/phaser.min.js');
copy('node_modules/phaser/LICENSE.md','phaser/LICENSE.txt');
// Pyodide ships its CPython interpreter, WebAssembly core, standard library
// and lock together. Only these unmodified runtime bytes are needed for the
// interview judge; no package wheels, demo consoles, source maps or typings.
// Version the path so future package upgrades cannot mix cached core versions.
const pythonVersion=manifest.dependencies.pyodide;
const pythonDir='pyodide/'+pythonVersion+'/';
for(const asset of ['pyodide.mjs','pyodide.asm.mjs','pyodide.asm.wasm','python_stdlib.zip','pyodide-lock.json']){
  copy('node_modules/pyodide/'+asset,pythonDir+asset);
}
copy('scripts/runtime-licenses/PYODIDE-LICENSE.txt',pythonDir+'LICENSE.txt');
copy('scripts/runtime-licenses/CPYTHON-LICENSE.txt',pythonDir+'CPYTHON-LICENSE.txt');
copy('scripts/runtime-licenses/PYODIDE-SOURCE.txt',pythonDir+'SOURCE.txt');

// The known distribution module actually registers ion-icon itself. Keep all
// its relative chunks and packaged SVGs; do not run another duplicate loader.
const entry=fs.readFileSync(path.join(vendor,'@ionic/core/dist/ionic/ionic.esm.js'),'utf8');
if(!entry.includes('"ion-icon"'))throw Error('Ionic bundle must include the real icon component');
for(const glyph of ['business-outline','code-slash-outline','school-outline','mic-outline','stats-chart-outline','home-outline','ellipsis-horizontal','ellipsis-horizontal-circle-outline']){
  if(!fs.existsSync(path.join(vendor,'@ionic/core/dist/ionic/svg',glyph+'.svg')))throw Error('Missing shell icon '+glyph);
}
console.log('Pinned local browser runtime assets: Ionic '+manifest.dependencies['@ionic/core']+', Phaser '+manifest.dependencies.phaser+', Pyodide '+pythonVersion+'; complete packaged relative chunks, icons and bounded Python core.');
