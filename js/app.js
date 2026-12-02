/* app.js — pintu masuk modular: pasang data, render, alat, sunting dan eksport. */
(function (root) {
  'use strict';

  var SPM = root.SPM;
  var D = root.SKRIP;

  if (!SPM || !SPM.store || !SPM.render || !D || !Array.isArray(D.segmen)) {
    var gagal = document.getElementById('baca');
    if (gagal) {
      gagal.innerHTML = '<p class="nota">Data skrip tidak dijumpai. Pastikan data/skrip.js dimuatkan sebelum js/app.js.</p>';
    }
    return;
  }

  var S = D.segmen;
  var el = {
    baca: document.getElementById('baca'),
    senarai: document.getElementById('senarai'),
    cari: document.getElementById('cari'),
    meta: document.getElementById('meta'),
    jam: document.getElementById('jam')
  };

  var state = SPM.store.mula(S.length);
  var BULAN = {
    januari: 0, februari: 1, mac: 2, april: 3, mei: 4, jun: 5,
    julai: 6, ogos: 7, september: 8, oktober: 9, november: 10, disember: 11
  };

  function tarikhMajlis() {
    var m = /^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/.exec(String(D.meta.tarikh || '').trim());
    if (!m) return null;
    var b = BULAN[m[2].toLowerCase()];
    if (b == null) return null;
    return new Date(+m[3], b, +m[1]);
  }

  function hariIni() {
    var t = tarikhMajlis();
    if (!t) return false;
    var n = new Date();
    return n.getFullYear() === t.getFullYear() &&
      n.getMonth() === t.getMonth() &&
      n.getDate() === t.getDate();
  }

  function mnt(s) {
    var m = String(s.masa12 || '').match(/(\d+):(\d+)\D+(\d+):(\d+)\s*(AM|PM)/i);
    if (!m) return null;
    var o = /PM/i.test(m[5]) ? 12 : 0;
    var f = function (h) { return (+h % 12 + o) * 60; };
    return [f(m[1]) + +m[2], f(m[3]) + +m[4]];
  }

  function nowM() {
    var d = new Date();
    return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
  }

  function senarai() {
    var q = el.cari.value.toLowerCase().trim();
    var n = nowM();
    var hari = hariIni();
    var h = '';

    S.forEach(function (s, i) {
      var hay = (s.no + ' ' + s.tajuk + ' ' + JSON.stringify(s.blok)).toLowerCase();
      if (q && hay.indexOf(q) < 0) return;

      var r = mnt(s);
      var tag = state.siap[s.id] ? 'Selesai' : 'Akan datang';
      var pc = 0;

      if (!state.siap[s.id] && r && hari) {
        if (n >= r[1]) {
          tag = 'Selesai';
          pc = 100;
        } else if (n >= r[0]) {
          tag = 'Sekarang';
          pc = (n - r[0]) / (r[1] - r[0]) * 100;
        }
      }

      if (state.siap[s.id]) pc = 100;

      h += SPM.render.senaraiItem(s, i, {
        aktif: i === state.i,
        siap: !!state.siap[s.id],
        tag: tag,
        peratus: pc
      });
    });

    el.senarai.innerHTML = h || '<p class="meta">Tiada padanan.</p>';
  }

  function papar() {
    var s = S[state.i];
    SPM.store.simpanIndeks(state.i);
    el.baca.innerHTML = SPM.render.baca(s, {
      i: state.i,
      jumlah: S.length,
      mc: state.mc,
      siap: state.siap,
      ubah: state.ubah
    });
    modEdit.setEditable(document.body.classList.contains('edit'));
    senarai();
    root.scrollTo({ top: 0 });
  }

  function pergi(i) {
    if (i < 0 || i >= S.length) return;
    state.i = i;
    papar();
  }

  el.senarai.addEventListener('click', function (e) {
    var b = e.target.closest('.it');
    if (b) pergi(+b.dataset.i);
  });

  el.baca.addEventListener('click', function (e) {
    var id = e.target.id;
    var s = S[state.i];

    if (id === 'sblm') pergi(state.i - 1);
    if (id === 'seterus') pergi(state.i + 1);
    if (id === 'siapbtn') {
      state.siap[s.id] = !state.siap[s.id];
      SPM.store.simpanSiap(state.siap);
      papar();
    }
  });

  el.cari.addEventListener('input', senarai);

  var butangMc = document.querySelectorAll('[data-mc]');
  butangMc.forEach(function (b) {
    b.addEventListener('click', function () {
      state.mc = b.dataset.mc;
      butangMc.forEach(function (x) {
        var on = x === b;
        x.classList.toggle('on', on);
        x.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      papar();
    });
  });

  document.addEventListener('keydown', function (e) {
    var ed = e.target.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
    if (ed) return;

    if (e.key === 'ArrowRight') {
      e.preventDefault();
      pergi(state.i + 1);
    }
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      pergi(state.i - 1);
    }
    if (e.key === '/') {
      e.preventDefault();
      el.cari.focus();
    }
  });

  SPM.alat.initZum({
    state: state,
    kecil: document.getElementById('z-'),
    besar: document.getElementById('z+'),
    label: document.getElementById('z-n'),
    onSimpan: SPM.store.simpanZum
  });

  SPM.alat.initSkrol({
    butang: document.getElementById('skrol'),
    laju: document.getElementById('laju')
  });

  SPM.alat.initToggles({
    body: document.body,
    arahan: document.getElementById('t-arahan'),
    slaid: document.getElementById('t-slaid')
  });

  var modEdit = SPM.edit.init({
    body: document.body,
    butang: document.getElementById('edit'),
    reset: document.getElementById('reset'),
    baca: el.baca,
    state: state,
    getItem: function () { return S[state.i]; },
    getIsi: function () { return document.getElementById('isi'); },
    onSimpan: SPM.store.simpanUbah,
    onPapar: papar
  });

  document.getElementById('cetak').onclick = function () {
    SPM.eksport.cetak();
  };

  var butangMuat = document.getElementById('muat');
  var pilihFormat = document.getElementById('format');
  if (butangMuat && pilihFormat) {
    butangMuat.onclick = function () {
      SPM.eksport.muat(pilihFormat.value, D, state);
    };
  }

  el.meta.textContent = D.meta.majlis + ' · ' + D.meta.tarikh + ' · ' + D.meta.tempat;
  SPM.alat.initJam(el.jam, senarai);
  papar();
})(window);
