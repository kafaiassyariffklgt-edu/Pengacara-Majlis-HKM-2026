/* bina-pdf.mjs — jana PDF A4 siap sedia daripada data/skrip.json.
   PDF ini dimuat turun terus oleh aplikasi; tiada dialog cetak dibuka.
   Jalankan: node bina-pdf.mjs */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const pdfPath = path.join(root, 'data', 'skrip-pengacara-2026.pdf');
const jsPath = path.join(root, 'data', 'pdf.js');
const port = 9333;

const calonChrome = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser'
].filter(Boolean);

const chromePath = calonChrome.find(function (p) { return fs.existsSync(p); });
if (!chromePath) {
  console.error('❌ Chrome/Edge tidak dijumpai. Tetapkan CHROME_PATH.');
  process.exit(1);
}

if (!fs.existsSync(path.join(root, 'data', 'skrip.js'))) {
  console.error('❌ data/skrip.js tiada. Jalankan: node bina-data.mjs');
  process.exit(1);
}

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'spm-pdf-'));
const chrome = spawn(chromePath, [
  '--headless=new',
  '--disable-gpu',
  '--no-sandbox',
  '--no-proxy-server',
  '--no-first-run',
  '--no-default-browser-check',
  '--remote-debugging-port=' + port,
  '--user-data-dir=' + profile,
  'about:blank'
], { stdio: 'ignore' });

function tutupChrome() {
  if (!chrome.killed) {
    if (process.platform === 'win32') {
      spawnSync('taskkill', ['/PID', String(chrome.pid), '/T', '/F'], { stdio: 'ignore' });
    } else {
      chrome.kill('SIGTERM');
    }
  }
}

function tidur(ms) {
  return new Promise(function (r) { setTimeout(r, ms); });
}

async function tungguChrome() {
  for (var i = 0; i < 80; i++) {
    try {
      var r = await fetch('http://127.0.0.1:' + port + '/json/version');
      if (r.ok) return;
    } catch (e) { /* belum sedia */ }
    await tidur(250);
  }
  throw new Error('Chrome tidak membuka port debugging.');
}

async function main() {
  await tungguChrome();
  var target = await (await fetch('http://127.0.0.1:' + port + '/json/new?about:blank', { method: 'PUT' })).json();
  var ws = new WebSocket(target.webSocketDebuggerUrl);
  var id = 0;
  var wait = new Map();

  ws.onmessage = function (e) {
    var m = JSON.parse(e.data);
    if (m.id && wait.has(m.id)) {
      wait.get(m.id)(m);
      wait.delete(m.id);
    }
  };
  await new Promise(function (r) { ws.onopen = r; });

  function send(method, params) {
    return new Promise(function (res) {
      var i = ++id;
      wait.set(i, res);
      ws.send(JSON.stringify({ id: i, method: method, params: params || {} }));
    });
  }

  async function nilai(expr) {
    var r = await send('Runtime.evaluate', {
      expression: expr,
      returnByValue: true,
      awaitPromise: true
    });
    if (r.result && r.result.exceptionDetails) {
      throw new Error(r.result.exceptionDetails.text || 'Ralat JavaScript.');
    }
    return r.result.result.value;
  }

  await send('Runtime.enable');
  await send('Page.enable');
  await send('Page.navigate', { url: pathToFileURL(path.join(root, 'index.html')).href });
  await tidur(1800);

  var sedia = await nilai('!!(window.SPM && SPM.eksport && SPM.eksport.binaCetakHtml && window.SKRIP)');
  if (!sedia) throw new Error('Aplikasi tidak sedia untuk menjana PDF.');

  await nilai('(function(){var h=SPM.eksport.binaCetakHtml(SKRIP,{});document.open();document.write(h);document.close();return true;})()');
  await tidur(700);

  var cetak = await send('Page.printToPDF', {
    landscape: false,
    printBackground: true,
    displayHeaderFooter: false,
    preferCSSPageSize: true,
    scale: 1
  });

  if (cetak.error) throw new Error(cetak.error.message || 'printToPDF gagal.');

  var buf = Buffer.from(cetak.result.data, 'base64');
  fs.writeFileSync(pdfPath, buf);

  var b64 = buf.toString('base64');
  fs.writeFileSync(jsPath,
    '/* data/pdf.js — dijana oleh bina-pdf.mjs. Jangan sunting fail ini. */\n' +
    'window.SKRIP_PDF = ' + JSON.stringify(b64) + ';\n', 'utf8');

  var halaman = (buf.toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length;
  console.log('✅ PDF — ' + halaman + ' halaman, ' + (buf.length / 1024).toFixed(1) + ' KB');
  console.log('   ' + path.relative(root, pdfPath));
  console.log('   ' + path.relative(root, jsPath));

  ws.close();
}

main().catch(function (e) {
  console.error('❌ ' + e.message);
  process.exitCode = 1;
}).finally(function () {
  tutupChrome();
  setTimeout(function () {
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) { /* biarkan */ }
  }, 500);
});
