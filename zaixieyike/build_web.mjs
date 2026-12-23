// Build the single-file web game from web/ sources, foley/ WAVs and pwa/ assets.
// Adapted from Tyler-Ruiche/zainieyike's build.mjs: web-only, no ffmpeg / mini-game jobs needed.
import { existsSync, mkdirSync, readFileSync, readdirSync, copyFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { master } from './master_foley.mjs';

const here = dirname(fileURLToPath(import.meta.url));
process.chdir(here);

const read = (f) => readFileSync('web/' + f, 'utf8');
const recordings = {}, durations = {}, takes = {}, rates = {};

for (const name of readdirSync('foley').filter((f) => f.endsWith('.wav')).sort()) {
  const data = readFileSync('foley/' + name), id = name.slice(0, -4);
  if (data.length <= 44 || data.length % 2) throw Error('Invalid WAV length: ' + name);
  const rate = data.readUInt32LE(24);
  if (
    data.toString('ascii', 0, 4) !== 'RIFF' || data.toString('ascii', 36, 40) !== 'data' ||
    data.readUInt16LE(20) !== 1 || data.readUInt16LE(22) !== 1 || ![22050, 44100].includes(rate) ||
    data.readUInt32LE(28) !== 2 * rate || data.readUInt16LE(32) !== 2 ||
    data.readUInt16LE(34) !== 16 || data.readUInt32LE(40) !== data.length - 44
  ) throw Error('Invalid WAV: ' + name);
  const match = /^([a-z]+)(\d+)$/.exec(id);
  if (!match) throw Error('Invalid take name: ' + name);
  (takes[match[1]] ??= []).push(id);
  recordings[id] = master(match[1], data.subarray(44), rate).toString('base64');
  rates[id] = rate;
  durations[id] = Math.ceil(((data.length - 44) * 1000) / (rate * 2));
}

for (const key of ['knock','press','shell','snap','chip','crush','crumb','knead','cream','pop','juice','lift','bag']) {
  if (!(takes[key]?.length >= 2)) throw Error('Missing foley takes: ' + key);
}

// Stable catalogue names keep audio and artwork paired even if the shelf is sorted.
const designs = Object.create(null);
const pairs = [new Set(), new Set()];
for (const row of readFileSync('sound-design.tsv','utf8').split(/\r?\n/)) {
  if (!row || row.startsWith('#')) continue;
  const [name, hit, detail, filling, grain, motion, delay, speed, caption] = row.split('\t');
  if (!caption || designs[name] || !(delay >= 12 && delay <= 155 && speed >= 75 && speed <= 128)) {
    throw Error('Invalid sound design: ' + name);
  }
  for (const family of [hit,detail,filling,grain]) {
    if (!(takes[family]?.length >= 2)) throw Error(name + ' needs two takes of ' + family);
  }
  for (const [set,key] of [[pairs[0], hit+'+'+detail], [pairs[1], filling+'+'+grain]]) {
    if (set.has(key)) throw Error('Duplicate sound pair for ' + name + ': ' + key);
    set.add(key);
  }
  designs[name] = {hit, detail, filling, grain, motion, delay:+delay, pitch:+speed/100, caption};
}

function assemble(names) {
  return 'const foleyTakes=' + JSON.stringify(takes) + ',soundLength=' + JSON.stringify(durations) + ',sampleRates=' + JSON.stringify(rates) + ';\n' + names.map((f) => read(f + '.js')).join('\n')
    .replace('/* recordings */ {}', () => JSON.stringify(recordings))
    .replace('/* sound designs */ {}', () => JSON.stringify(designs))
    .replace("/* surface.frag */ ''", () => JSON.stringify(readFileSync('renderer/surface.frag','utf8').replace(/\r\n/g,'\n')))
    .replace("/* surface-simd.wasm */ ''", () => JSON.stringify(readFileSync('renderer/surface-simd.wasm').toString('base64')))
    .replace("/* surface.wasm */ ''", () => JSON.stringify(readFileSync('renderer/surface.wasm').toString('base64')));
}

// Keep one copy of the drawing code. The optional preloader can use it in
// an isolated OffscreenCanvas worker without a second bundle or any I/O.
const artNames = ['art', 'diyMedia', 'food', 'materials', 'extraArtLib', 'catalogExtra1', 'catalogExtra2', 'catalogExtra3', 'catalogExtra4', 'catalogExtra5', 'catalogExtra6'];
const artwork = artNames.map(f => read(f + '.js')).join('\n');
const shared = ['glSurface', 'surface', 'liquid', 'toppings'];
// Upstream analytics.js is deliberately not bundled: it beacons to an external counter service.
// This personal build has to stay fully offline and must make zero third-party requests.
const web = assemble(['browser', ...shared, 'samples', 'soundDesign', 'playback', 'feedback', 'physics', 'tilt', 'preload', 'game']);
const html = read('page.html')
  .replace('/* styles */', () => read('ui.css'))
  .replace('/* artwork */', () => "'use strict';\n" + artwork)
  .replace('/* game */', () => "'use strict';\n" + web)
  .replace(/\r\n/g, '\n');

const dist = resolve('..', 'dist');
mkdirSync(dist, { recursive: true });
writeFileSync(join(dist, 'index.html'), html);
writeFileSync('index.html', html);
// GitHub Pages serves the repository root. Keep all entry points in sync.
writeFileSync(join('..', 'index.html'), html);

let copied = 0;
if (existsSync('pwa')) {
  for (const f of readdirSync('pwa')) {
    if (!f.endsWith('.png') && !f.endsWith('.webmanifest') && !f.endsWith('.js')) continue;
    copyFileSync(join('pwa', f), join(dist, f));
    copyFileSync(join('pwa', f), join('..', f));
    copied++;
  }
}
console.log(JSON.stringify({ bytes: Buffer.byteLength(html), sounds: Object.keys(recordings).length, designs: Object.keys(designs).length, copiedPwaAssets: copied, dist }, null, 2));
