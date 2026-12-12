import assert from 'node:assert/strict';
import fs from 'node:fs';

const deployed = new URL('https://neffer77.github.io/l33t-interview-code/');
const page = fs.readFileSync('index.html', 'utf8');
const links = [...page.matchAll(/<link\b[^>]*\brel="([^"]+)"[^>]*\bhref="([^"]+)"/g)];
function oneLink(rel) {
  const found = links.filter(([,kind]) => kind === rel);
  assert.equal(found.length, 1, `index must declare exactly one static ${rel} link`);
  return found[0][2];
}
function relativeAsset(relative, base) {
  assert.match(relative, /^\.?\/?[a-z][a-z0-9./-]+$/i, relative);
  assert.ok(!relative.startsWith("/"), "use a path relative to the hosted game");
  const url = new URL(relative, base);
  assert.equal(url.origin, deployed.origin, relative);
  assert.ok(url.pathname.startsWith(deployed.pathname), relative);
  return url;
}
function pngDimensions(file, expected) {
  const data = fs.readFileSync(file);
  assert.equal(data.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', file);
  assert.deepEqual([data.readUInt32BE(16), data.readUInt32BE(20)], [expected, expected], file);
}
const manifestPath = oneLink('manifest');
const manifestUrl = relativeAsset(manifestPath, deployed);
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
assert.equal(new URL(manifest.scope, manifestUrl).href, deployed.href);
assert.equal(new URL(manifest.start_url, manifestUrl).href, new URL('index.html?source=pwa', deployed).href);
assert.equal(manifest.start_url, "./index.html?source=pwa");
assert.equal(manifest.scope, "./");
assert.equal(manifest.display, 'standalone');
assert.deepEqual(manifest.icons.map(({sizes,purpose}) => [sizes,purpose]), [
  ['192x192','any'], ['512x512','any'], ['512x512','maskable'],
]);
for (const icon of manifest.icons) {
  relativeAsset(icon.src, manifestUrl);
  assert.equal(icon.type, 'image/png');
  pngDimensions(icon.src, Number(icon.sizes.split('x')[0]));
}
assert.notEqual(manifest.icons[1].src, manifest.icons[2].src, 'maskable icon has its own safe inset');
const apple = oneLink('apple-touch-icon');
relativeAsset(apple, deployed);
pngDimensions(apple, 180);
const favicon = oneLink('icon');
relativeAsset(favicon, deployed);
assert.match(fs.readFileSync(favicon, 'utf8'), /<svg\b/);
const sw = fs.readFileSync('sw.js','utf8');
assert.match(sw, /webmanifest\|/, 'manifest updates need the same network-first rule as JSON');
for (const file of [manifestPath, apple, favicon, ...manifest.icons.map(x => x.src)]) {
  assert.ok(sw.includes(`'./${file}'`), `missing shell asset: ${file}`);
}
console.log('PWA icon contract: one manifest, phone assets, scope and cache links');
