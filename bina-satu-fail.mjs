/* bina-satu-fail.mjs — gabungkan index.html, css/, js/ dan data/skrip.js
   menjadi Skrip-Pengacara.html yang boleh dibawa ke majlis.
   Jalankan: node bina-satu-fail.mjs */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const output = path.join(root, 'Skrip-Pengacara.html');
const CSS = [
  'css/tokens.css',
  'css/base.css',
  'css/komponen.css',
  'css/cetak.css'
];
const JS = [
  'js/store.js',
  'js/render.js',
  'js/alat.js',
  'js/edit.js',
  'data/pdf.js',
  'js/eksport.js',
  'js/app.js'
];

function gagal(mesej) {
  console.error('❌ ' + mesej);
  process.exit(1);
}

function baca(fail) {
  const f = path.join(root, fail);
  if (!fs.existsSync(f)) gagal(fail + ' tidak dijumpai.');
  return fs.readFileSync(f, 'utf8');
}

function dataUri(fail, mime) {
  const f = path.join(root, fail);
  if (!fs.existsSync(f)) gagal(fail + ' tidak dijumpai.');
  return 'data:' + mime + ';base64,' + fs.readFileSync(f).toString('base64');
}

/* Elak </script> dalam data atau kod memutuskan tag <script> inline. */
function selamatSkrip(s) {
  return s.replace(/<\/script/gi, '<\\/script');
}

const sumberJson = path.join(root, 'data', 'skrip.json');
const sumberJs = path.join(root, 'data', 'skrip.js');
if (!fs.existsSync(sumberJson)) gagal('data/skrip.json tidak dijumpai.');
if (!fs.existsSync(sumberJs)) gagal('data/skrip.js tidak dijumpai. Jalankan: node bina-data.mjs');

if (fs.statSync(sumberJs).mtimeMs < fs.statSync(sumberJson).mtimeMs) {
  gagal('data/skrip.js lebih lama daripada data/skrip.json. Jalankan: node bina-data.mjs');
}

let html = baca('index.html');
if (!/<!-- BINA:css -->[\s\S]*?<!-- \/BINA:css -->/.test(html)) {
  gagal('index.html tiada penanda <!-- BINA:css --> ... <!-- /BINA:css -->.');
}
if (!/<!-- BINA:js -->[\s\S]*?<!-- \/BINA:js -->/.test(html)) {
  gagal('index.html tiada penanda <!-- BINA:js --> ... <!-- /BINA:js -->.');
}

const css = CSS.map(function (fail) {
  return '/* ' + fail + ' */\n' + baca(fail).trim();
}).join('\n\n');

html = html.replace(
  /<!-- BINA:css -->[\s\S]*?<!-- \/BINA:css -->/,
  '<style>\n' + css + '\n</style>'
);

const data = baca('data/skrip.js').trim();
const js = JS.map(function (fail) {
  return '/* ' + fail + ' */\n' + baca(fail).trim();
}).join('\n\n');

html = html.replace(
  /<!-- BINA:js -->[\s\S]*?<!-- \/BINA:js -->/,
  '<script>\n' + selamatSkrip(data) + '\n</script>\n<script>\n' + selamatSkrip(js) + '\n</script>'
);

html = html.replace('href="aset/favicon.png"', 'href="' + dataUri('aset/favicon.png', 'image/png') + '"');
html = html.replace('src="aset/logo.png"', 'src="' + dataUri('aset/logo.png', 'image/png') + '"');

if (/BINA:(css|js)/.test(html)) gagal('Penanda BINA masih tinggal dalam output.');

const rujukanTempatan = Array.from(html.matchAll(/(?:src|href)="((?!https?:|data:|#)[^"]*)"/g))
  .map(function (m) { return m[1]; });

if (rujukanTempatan.length) {
  gagal('Masih ada rujukan fail tempatan: ' + rujukanTempatan.join(', '));
}

/* Simpan satu salinan asal sebelum output pertama kali ditimpa. */
if (fs.existsSync(output)) {
  const lama = fs.readFileSync(output, 'utf8');
  if (lama !== html) {
    const arkib = path.join(root, '_arkib');
    const salinan = path.join(arkib, 'Skrip-Pengacara-asal.html');
    if (!fs.existsSync(salinan)) {
      fs.mkdirSync(arkib, { recursive: true });
      fs.writeFileSync(salinan, lama, 'utf8');
      console.log('📦 Salinan asal disimpan: _arkib/Skrip-Pengacara-asal.html');
    }
  }
}

html = html.replace(
  '<!doctype html>',
  '<!doctype html>\n<!-- Dijana oleh bina-satu-fail.mjs daripada index.html, css/, js/ dan data/skrip.js. Jangan sunting fail ini. -->'
);

fs.writeFileSync(output, html, 'utf8');

console.log('✅ Skrip-Pengacara.html — ' +
  (Buffer.byteLength(html) / 1024).toFixed(1) + ' KB, ' +
  JSON.parse(fs.readFileSync(sumberJson, 'utf8')).segmen.length + ' segmen, tiada rujukan fail tempatan.');
