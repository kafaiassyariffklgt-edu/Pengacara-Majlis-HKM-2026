/* bina-data.mjs — jana data/skrip.js daripada data/skrip.json.
   Jalankan: node bina-data.mjs */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const sumber = path.join(root, 'data', 'skrip.json');
const output = path.join(root, 'data', 'skrip.js');
const JENIS_BLOK = new Set([
  'speech', 'handoff', 'stage', 'slide', 'cue', 'handoffnote',
  'tr', 'h4', 'label', 'quote', 'end', 'list', 'table', 'p', 'note'
]);

function gagal(mesej) {
  console.error('❌ ' + mesej);
  process.exit(1);
}

if (!fs.existsSync(sumber)) {
  gagal('data/skrip.json tidak dijumpai. Pastikan fail sumber wujud.');
}

let data;
try {
  data = JSON.parse(fs.readFileSync(sumber, 'utf8'));
} catch (e) {
  gagal('data/skrip.json bukan JSON yang sah: ' + e.message);
}

if (!data || typeof data !== 'object') gagal('Kandungan skrip.json mesti objek.');
if (!data.meta || typeof data.meta !== 'object') gagal('Skrip mesti mempunyai "meta".');
if (!Array.isArray(data.segmen) || data.segmen.length === 0) {
  gagal('Skrip mesti mempunyai array "segmen" yang tidak kosong.');
}

const id = new Set();
let jumlahBlok = 0;

data.segmen.forEach(function (s, i) {
  if (!s || typeof s !== 'object') gagal('Segmen ' + (i + 1) + ' bukan objek.');
  if (typeof s.id !== 'string' || !s.id) gagal('Segmen ' + (i + 1) + ' tiada id.');
  if (id.has(s.id)) gagal('Id segmen berulang: ' + s.id);
  id.add(s.id);

  if (typeof s.tajuk !== 'string' || !s.tajuk) gagal(s.id + ': tajuk tiada.');
  if (typeof s.masa12 !== 'string' || !s.masa12) gagal(s.id + ': masa12 tiada.');
  if (!Array.isArray(s.blok)) gagal(s.id + ': blok mesti array.');

  s.blok.forEach(function (b, j) {
    if (!b || typeof b !== 'object') gagal(s.id + ': blok ' + (j + 1) + ' bukan objek.');
    if (!JENIS_BLOK.has(b.t)) {
      console.warn('⚠️  ' + s.id + ': jenis blok tidak dikenali "' + b.t + '" — akan dipaparkan sebagai nota.');
    }
  });

  jumlahBlok += s.blok.length;
});

const json = JSON.stringify(data).replace(/<\//g, '<\\/');
const kod = '/* Dijana oleh bina-data.mjs daripada data/skrip.json. Jangan sunting fail ini. */\n' +
  'window.SKRIP=' + json + ';\n';

fs.writeFileSync(output, kod, 'utf8');

console.log('✅ data/skrip.js — ' + data.segmen.length + ' segmen, ' +
  jumlahBlok + ' blok, ' + (Buffer.byteLength(kod) / 1024).toFixed(1) + ' KB' +
  (data.meta.versi ? ' (versi ' + data.meta.versi + ')' : ''));
