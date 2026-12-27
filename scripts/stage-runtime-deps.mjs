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
// The known distribution module actually registers ion-icon itself. Keep all
// its relative chunks and packaged SVGs; do not run another duplicate loader.
const entry=fs.readFileSync(path.join(vendor,'@ionic/core/dist/ionic/ionic.esm.js'),'utf8');
if(!entry.includes('"ion-icon"'))throw Error('Ionic bundle must include the real icon component');
for(const glyph of ['business-outline','code-slash-outline','school-outline','mic-outline','stats-chart-outline','home-outline','ellipsis-horizontal','ellipsis-horizontal-circle-outline']){
  if(!fs.existsSync(path.join(vendor,'@ionic/core/dist/ionic/svg',glyph+'.svg')))throw Error('Missing shell icon '+glyph);
}
console.log('Pinned local browser runtime assets: Ionic '+manifest.dependencies['@ionic/core']+', Phaser '+manifest.dependencies.phaser+'; complete packaged relative chunks and icons.');
