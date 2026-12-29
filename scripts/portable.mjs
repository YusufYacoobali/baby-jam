// Make a single playable HTML file from the same Expo app as the phone builds.
// Keep the normal web build split so browsers can cache the app and engine.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { extname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = 'web-build';
const target = join(root, 'Play-Baby-Jam.html');
const cli = fileURLToPath(import.meta.resolve('expo/bin/cli'));
execFileSync(process.execPath, [
  cli, 'export', '--platform', 'web', '--output-dir', root, ...process.argv.slice(2),
], { stdio: 'inherit', env: { ...process.env, EXPO_NO_BUNDLE_SPLITTING: '1' } });

const read = path => readFileSync(join(root, path), 'utf8');
const base64 = path => readFileSync(join(root, path)).toString('base64');
const mime = { '.wav': 'audio/wav', '.ttf': 'font/ttf', '.webp': 'image/webp', '.png': 'image/png', '.ico': 'image/x-icon' };
function dataUrl(path) {
  const type = mime[extname(path)];
  assert(type, 'No media type for ' + path);
  return 'data:' + type + ';base64,' + base64(path);
}

const html = read('index.html');
const folder = '_expo/static/js/web';
const entries = readdirSync(join(root, folder)).filter(f => f.endsWith('.js'));
assert.equal(entries.length, 1, 'Expected one unsplit JavaScript file');
const main = '/' + folder + '/' + entries[0];
const script = '<script src="' + main + '" defer></script>';
assert(html.includes(script), 'Could not find the Expo entry script');
let js = read(main);

// Metro stores the exported media URLs as string literals. If that ever
// changes, fail the build rather than producing a partially playable file.
const assets = readdirSync(join(root, 'assets'), { recursive: true, withFileTypes: true }).filter(f => f.isFile());
for (const file of assets) {
  const url = '/' + relative(root, join(file.parentPath, file.name)).split(sep).join('/');
  const literal = JSON.stringify(url);
  assert(js.includes(literal), 'Could not inline ' + url);
  js = js.replaceAll(literal, JSON.stringify(dataUrl(url)));
}

// CanvasKit streams a Blob URL just as it would a local WASM response.
const bootstrap = `<script>
(() => {
  const data = atob("${base64('canvaskit.wasm')}");
  const bytes = new Uint8Array(data.length);
  for (let i = 0; i < data.length; i++) bytes[i] = data.charCodeAt(i);
  const meta = document.createElement("meta");
  meta.name = "baby-jam-wasm";
  meta.content = URL.createObjectURL(new Blob([bytes], { type: "application/wasm" }));
  document.head.appendChild(meta);
})();
</script>`;

const packages = Object.keys(JSON.parse(readFileSync('package.json', 'utf8')).dependencies);
const notices = ['licenses/expo-template.txt', 'licenses/Fredoka-OFL.txt', 'prototype/art/OFL.txt'];
for (const name of [...packages, 'canvaskit-wasm']) {
  const dir = join('node_modules', name);
  const file = readdirSync(dir).find(f => /^licen[sc]e(\.(md|txt))?$/i.test(f));
  if (file) notices.push(join(dir, file));
}
const licenses = notices.map(file => file + '\n\n' + readFileSync(file, 'utf8')).join('\n\n');
const inline = content => content.replace(/<\/script/gi, '<\\/script');
const result = html.replace('/favicon.ico', dataUrl('favicon.ico')).replace(script, () =>
  '<script type="text/plain" id="licenses">\n' + inline(licenses) + '\n</script>\n' +
  bootstrap + '\n<script>\n' + inline(js) + '\n</script>');
writeFileSync(target, result);
console.log('Saved', target, 'with', assets.length, 'embedded media files and CanvasKit');
