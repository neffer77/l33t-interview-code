#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import {
  PRUNED_RUNTIME_SCRIPTS,
  PRUNED_RUNTIME_STYLES,
  PRUNED_RUNTIME_DOM_IDS,
} from './runtime-prune-manifest.mjs';

const root = path.resolve(process.argv[2] || '_site');
if (!fs.existsSync(root)) {
  console.error(`Deploy bloat audit: missing build directory ${root}`);
  process.exit(1);
}

function walk(dir, base = dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(abs, base));
    else out.push(path.relative(base, abs).replaceAll(path.sep, '/'));
  }
  return out;
}

const files = walk(root);
const violations = [];
const forbiddenPrefixes = ['docs/', 'tests/', 'scripts/', '.github/', 'node_modules/'];
for (const file of files) {
  if (forbiddenPrefixes.some(prefix => file.startsWith(prefix))) {
    violations.push(`${file}: repository/tooling content must not ship to players`);
  }
  if (file === 'README.md' || file === '.gitignore' || file.endsWith('.md')) {
    violations.push(`${file}: repository documentation must not ship to players`);
  }
}

const indexPath = path.join(root, 'index.html');
if (!fs.existsSync(indexPath)) violations.push('index.html: missing deploy entrypoint');
else {
  const html = fs.readFileSync(indexPath, 'utf8');
  if (/<script[^>]+src=["'][^"']*pyodide[^"']*["']/i.test(html)) {
    violations.push('index.html: eager main-thread Pyodide loader is forbidden; normal browsers must use python-worker.js');
  }

  const scriptRefs = [...html.matchAll(/<script[^>]+src=["']([^"']+)["']/g)].map(m => m[1]);
  const localScripts = scriptRefs.filter(ref => !/^(?:https?:|data:)/.test(ref));
  const cssRefs = [...html.matchAll(/<link[^>]+rel=["']stylesheet["'][^>]+href=["']([^"']+)["']/g)].map(m => m[1]);
  const localCss = cssRefs.filter(ref => !/^(?:https?:|data:)/.test(ref));
  const phaseCss = cssRefs.filter(ref => /^phase\d+\.css$/.test(ref));

  if (localScripts.length !== 1 || localScripts[0] !== 'codeopolis-runtime.js') {
    violations.push(`index.html: expected one compiled local runtime script, found ${localScripts.join(', ') || 'none'}`);
  }
  if (localCss.length !== 1 || localCss[0] !== 'codeopolis.css') {
    violations.push(`index.html: expected one compiled local stylesheet, found ${localCss.join(', ') || 'none'}`);
  }
  if (phaseCss.length) violations.push(`index.html: historical phase stylesheet fan-out returned: ${phaseCss.join(', ')}`);
  for (const id of PRUNED_RUNTIME_DOM_IDS) {
    if (new RegExp(`\\bid=["']${id}["']`, 'i').test(html)) {
      violations.push(`index.html: retired runtime root #${id} survived production pruning`);
    }
  }

  console.log(`Runtime bootstrap inventory: ${localScripts.length} local script, ${localCss.length} local stylesheet, ${phaseCss.length} historical phase stylesheets.`);
}

const runtimePath = path.join(root, 'codeopolis-runtime.js');
if (fs.existsSync(runtimePath)) {
  const runtime = fs.readFileSync(runtimePath, 'utf8');
  const gateAt = runtime.indexOf('@codeopolis-source python-runtime-gate.js');
  const appAt = runtime.indexOf('@codeopolis-source app.js');
  const workerAt = runtime.indexOf('@codeopolis-source worker-bridge.js');
  if (gateAt < 0) violations.push('codeopolis-runtime.js: python-runtime-gate.js source is missing');
  if (appAt < 0) violations.push('codeopolis-runtime.js: app.js source is missing');
  if (workerAt < 0) violations.push('codeopolis-runtime.js: worker-bridge.js source is missing');
  if (gateAt >= 0 && appAt >= 0 && gateAt > appAt) violations.push('codeopolis-runtime.js: Python runtime gate must execute before app.js');
  if (appAt >= 0 && workerAt >= 0 && appAt > workerAt) violations.push('codeopolis-runtime.js: app.js must establish judge/render globals before worker-bridge.js overrides them');
  // The Code-first goal receipt needs only this class definition, not
  // the Phaser renderer. The artifact must contain exactly one eager
  // registration before bootstrap, with no standalone duplicate.
  const catalogRef='src/civilization/building-catalog-ui.js';
  const catalogMarker='@codeopolis-source '+catalogRef+' */';
  const catalogAt=runtime.indexOf(catalogMarker);
  const bootstrapAt=runtime.indexOf('@codeopolis-source src/game/bootstrap.js */');
  if (runtime.split(catalogMarker).length!==2 || bootstrapAt<0 || catalogAt>=bootstrapAt) {
    violations.push('codeopolis-runtime.js: expected exactly one eager catalog class before game bootstrap');
  }
  if (files.includes(catalogRef)) violations.push(catalogRef+': bundled catalog source must not deploy separately');
  for (const ref of PRUNED_RUNTIME_SCRIPTS) {
    if (runtime.includes(`@codeopolis-source ${ref}`)) {
      violations.push(`codeopolis-runtime.js: retired source still executes in production: ${ref}`);
    }
  }
}

const cssBundlePath = path.join(root, 'codeopolis.css');
if (fs.existsSync(cssBundlePath)) {
  const css = fs.readFileSync(cssBundlePath, 'utf8');
  for (const ref of PRUNED_RUNTIME_STYLES) {
    if (css.includes(`@codeopolis-source ${ref}`)) {
      violations.push(`codeopolis.css: retired stylesheet still ships in production: ${ref}`);
    }
  }
}

for (const required of ['codeopolis-runtime.js', 'codeopolis.css', 'python-worker.js', 'sw.js', 'manifest.webmanifest']) {
  if (!files.includes(required)) violations.push(`${required}: required runtime asset missing from deploy`);
}
for (const retired of ['python-runtime-gate.js', 'app.js', 'worker-bridge.js', 'styles.css', 'phase26.css', 'phase27.css', ...PRUNED_RUNTIME_SCRIPTS, ...PRUNED_RUNTIME_STYLES]) {
  if (files.includes(retired)) violations.push(`${retired}: retired/source bootstrap asset must not deploy separately`);
}

const swPath = path.join(root, 'sw.js');
if (fs.existsSync(swPath)) {
  const sw = fs.readFileSync(swPath, 'utf8');
  if (!sw.includes("'./codeopolis.css'") && !sw.includes('"./codeopolis.css"')) violations.push('sw.js: compiled stylesheet is missing from precache shell');
  for (const stale of ['./styles.css', './phase26.css', './phase27.css', ...PRUNED_RUNTIME_STYLES.map(ref => `./${ref}`), ...PRUNED_RUNTIME_SCRIPTS.map(ref => `./${ref}`)]) {
    if (sw.includes(stale)) violations.push(`sw.js: stale/retired precache reference survived bundling: ${stale}`);
  }
}

const rows = files.map(file => ({ file, bytes: fs.statSync(path.join(root, file)).size }));
const totalBytes = rows.reduce((sum, row) => sum + row.bytes, 0);
const pythonPrefix='vendor/pyodide/'+JSON.parse(fs.readFileSync('package.json','utf8')).dependencies.pyodide+'/';
const pythonFiles=['pyodide.mjs','pyodide.asm.mjs','pyodide.asm.wasm','python_stdlib.zip','pyodide-lock.json','LICENSE.txt','CPYTHON-LICENSE.txt','SOURCE.txt'];
const pythonRows=rows.filter(row=>row.file.startsWith('vendor/pyodide/'));
const pythonBytes=pythonRows.reduce((sum,row)=>sum+row.bytes,0);
if(pythonBytes>14*1024*1024||pythonRows.length!==pythonFiles.length)violations.push('Pinned Python core exceeds 14 MiB or exact eight-file inventory');
for(const name of pythonFiles)if(!files.includes(pythonPrefix+name))violations.push(pythonPrefix+name+': required Python core or notice missing');
const worker=fs.readFileSync(path.join(root,'python-worker.js'),'utf8');
const runtime=fs.readFileSync(runtimePath,'utf8');
for(const [name,source] of [['python-worker.js',worker],['codeopolis-runtime.js',runtime]]){
  if(/https:\/\/cdn\.jsdelivr\.net\/pyodide\//.test(source))violations.push(name+': third-party Python boot remains');
  if(!source.includes('vendor/pyodide/'))violations.push(name+': first-party Python core path missing');
}
const vendorRows=rows.filter(row=>row.file.startsWith('vendor/')&&!row.file.startsWith('vendor/pyodide/'));
const vendorBytes=vendorRows.reduce((sum,row)=>sum+row.bytes,0);
if(vendorBytes>4*1024*1024||vendorRows.length>1600)violations.push('Pinned browser runtime payload exceeds 4 MiB or 1600 assets');
for(const name of ['vendor/@ionic/core/css/ionic.bundle.css','vendor/@ionic/core/dist/ionic/ionic.esm.js','vendor/@ionic/core/LICENSE.txt','vendor/@ionic/core/IONICONS-LICENSE.txt','vendor/phaser/dist/phaser.min.js','vendor/phaser/LICENSE.txt']){
  if(!files.includes(name))violations.push(name+': required first-party runtime asset missing');
}
console.log(`Python core: ${pythonRows.length} files, ${(pythonBytes/1024/1024).toFixed(2)} MiB (separate 14 MiB cap).`);
const top = rows.sort((a, b) => b.bytes - a.bytes).slice(0, 12);
console.log(`Deploy bloat audit: ${files.length} files, ${(totalBytes / 1024).toFixed(1)} KiB repository-hosted payload.`);
console.log('Largest repository-hosted assets:');
for (const row of top) console.log(`  ${(row.bytes / 1024).toFixed(1).padStart(8)} KiB  ${row.file}`);

if (violations.length) {
  console.error('\nDeploy bloat audit failed:');
  for (const issue of violations) console.error(`- ${issue}`);
  process.exit(1);
}

console.log('Deploy bloat audit passed.');
