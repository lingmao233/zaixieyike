// Build the single-file web game from web/ sources, audio/ WAVs and pwa/ assets.
// Adapted from Tyler-Ruiche/zainieyike's build.mjs: web-only, no ffmpeg / mini-game jobs needed.
import { existsSync, mkdirSync, readFileSync, readdirSync, copyFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
process.chdir(here);

const read = (f) => readFileSync('web/' + f, 'utf8');
const recordings = {}, durations = {}, files = new Map();

for (const name of readdirSync('audio').filter((f) => f.endsWith('.wav')).sort()) {
  const data = readFileSync('audio/' + name), id = name.slice(0, -4);
  if (
    data.toString('ascii', 0, 4) !== 'RIFF' || data.toString('ascii', 36, 40) !== 'data' ||
    data.readUInt16LE(20) !== 1 || data.readUInt16LE(22) !== 1 || data.readUInt32LE(24) !== 22050 ||
    data.readUInt16LE(34) !== 16 || data.readUInt32LE(40) !== data.length - 44
  ) throw Error('Invalid WAV: ' + name);
  files.set(name, data);
  recordings[id] = data.subarray(44).toString('base64');
  // 22050 Hz * 2 bytes per sample = 44100 bytes per second
  durations[id] = Math.ceil(((data.length - 44) * 1000) / 44100);
}

const extraKeys = ['catalogExtra1.js', 'catalogExtra2.js', 'catalogExtra3.js', 'catalogExtra4.js', 'catalogExtra5.js', 'catalogExtra6.js', 'extraArtLib.js'].flatMap((f) =>
  Array.from(read(f).matchAll(/(?:hit|rub)\s*:\s*['"](\w+)['"]/g), (m) => m[1])
);
const requiredSounds = new Set([
  'down', 'up',
  ...Array.from(read('materials.js').matchAll(/\['\w+','(\w+)','(\w+)',\d+,/g), (m) => m.slice(1)).flat(),
  ...extraKeys,
]);
for (const key of requiredSounds) {
  if (!recordings[key] || !recordings[key + '1']) throw Error('Missing sound ' + key);
}
// New Seedance Sound Workshop layers (task #42 crack, #43 squish) used by feedback.js.
for (const key of ['crisp', 'squishy']) {
  if (!recordings[key] || !recordings[key + '1']) throw Error('Missing new sound ' + key);
}

function assemble(names) {
  return 'const soundLength=' + JSON.stringify(durations) + ';\n' + names.map((f) => read(f + '.js')).join('\n')
    .replace('/* recordings */ {}', () => JSON.stringify(recordings));
}

const shared = ['art', 'diyMedia', 'food', 'materials', 'extraArtLib', 'catalogExtra1', 'catalogExtra2', 'catalogExtra3', 'catalogExtra4', 'catalogExtra5', 'catalogExtra6', 'liquid', 'toppings'];
// Upstream analytics.js is deliberately not bundled: it beacons to an external counter service.
// This personal build has to stay fully offline and must make zero third-party requests.
const web = assemble(['browser', ...shared, 'samples', 'feedback', 'physics', 'game']);
const html = read('page.html')
  .replace('/* styles */', () => read('ui.css'))
  .replace('/* game */', () => "'use strict';\n" + web)
  .replace(/\r\n/g, '\n');

const dist = resolve('..', 'dist');
mkdirSync(dist, { recursive: true });
writeFileSync(join(dist, 'index.html'), html);
writeFileSync('index.html', html);

let copied = 0;
if (existsSync('pwa')) {
  for (const f of readdirSync('pwa')) {
    if (!f.endsWith('.png') && !f.endsWith('.webmanifest') && !f.endsWith('.js')) continue;
    copyFileSync(join('pwa', f), join(dist, f));
    copied++;
  }
}
console.log(JSON.stringify({ bytes: Buffer.byteLength(html), sounds: files.size, copiedPwaAssets: copied, dist }, null, 2));
