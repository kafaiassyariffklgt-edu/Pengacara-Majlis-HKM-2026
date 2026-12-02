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

  function jamMinit(s) {
    var m = String(s || '').trim().match(/^(\d{1,2})[:.](\d{2})\s*(AM|PM)$/i);
    if (!m) return null;
    return (+m[1] % 12) * 60 + (Math.floor(+m[2])) + (/PM/i.test(m[3]) ? 720 : 0);
  }

  function masaMajlis() {
    var t = tarikhMajlis();
    if (!t) return null;

    var mula = jamMinit(D.meta.masaMula);
    var tamat = jamMinit(D.meta.masaTamat);

    if (mula == null || tamat == null) {
      S.forEach(function (s) {
        var r = mnt(s);
        if (!r) return;
        if (mula == null || r[0] < mula) mula = r[0];
        if (tamat == null || r[1] > tamat) tamat = r[1];
      });
    }

    if (mula == null || tamat == null) return null;
    if (tamat <= mula) tamat += 24 * 60;

    return {
      mula: new Date(t.getFullYear(), t.getMonth(), t.getDate(), 0, mula),
      tamat: new Date(t.getFullYear(), t.getMonth(), t.getDate(), 0, tamat)
    };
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

  function setEditTersedia(on) {
    ['edit', 'reset'].forEach(function (id) {
      var b = document.getElementById(id);
      if (!b) return;
      b.disabled = !on;
      b.title = on ? '' : 'Tutup Full Skrip untuk menggunakan alat suntingan';
    });
  }

  function papar() {
    var s = S[state.i];
    SPM.store.simpanIndeks(state.i);

    if (state.penuh) {
      var h = '<div class="penuh-kepala">' +
        '<p class="eyebrow">Skrip penuh · ' + S.length + ' item</p>' +
        '<h2>' + SPM.render.esc(D.meta.majlis) + '</h2>' +
        '<p class="meta">' + SPM.render.esc(D.meta.tarikh + ' · ' + D.meta.tempat) + '</p>' +
        '</div>';

      S.forEach(function (seg, i) {
        h += '<section class="seg-penuh" id="seg-' + i + '" data-i="' + i + '">' +
          SPM.render.baca(seg, {
            i: i,
            jumlah: S.length,
            mc: state.mc,
            siap: state.siap,
            ubah: state.ubah,
            penuh: true,
            idIsi: 'isi-' + i
          }) + '</section>';
      });

      el.baca.innerHTML = h;
      setEditTersedia(false);
    } else {
      el.baca.innerHTML = SPM.render.baca(s, {
        i: state.i,
        jumlah: S.length,
        mc: state.mc,
        siap: state.siap,
        ubah: state.ubah
      });
      setEditTersedia(true);
      modEdit.setEditable(document.body.classList.contains('edit'));
    }

    senarai();
    root.scrollTo({ top: 0 });
  }

  function pergi(i) {
    if (i < 0 || i >= S.length) return;
    state.i = i;
    papar();
  }

  var togSisi = document.getElementById('sisi-toggle');
  var togAlat = document.getElementById('alat-toggle');

  function setSisi(buka) {
    state.sisi = !!buka;
    document.body.classList.toggle('sisi-tutup', !state.sisi);
    if (togSisi) {
      var label = state.sisi ? 'Sembunyikan senarai item' : 'Tunjukkan senarai item';
      togSisi.setAttribute('aria-expanded', state.sisi ? 'true' : 'false');
      togSisi.setAttribute('aria-label', label);
      togSisi.title = label;
    }
    SPM.store.simpanSisi(state.sisi);
  }

  function setAlat(buka, simpan) {
    state.alat = !!buka;
    document.body.classList.toggle('alat-tutup', !state.alat);
    if (togAlat) {
      var label = state.alat ? 'Sembunyikan menu alat' : 'Tunjukkan menu alat';
      togAlat.setAttribute('aria-expanded', state.alat ? 'true' : 'false');
      togAlat.setAttribute('aria-label', label);
      togAlat.title = label;
    }
    if (simpan !== false) SPM.store.simpanAlat(state.alat);
  }

  function setBersih(on, simpan) {
    state.bersih = !!on;
    document.body.classList.toggle('bersih', state.bersih);
    var b = document.getElementById('bersih');
    if (b) {
      b.classList.toggle('on', state.bersih);
      b.setAttribute('aria-pressed', state.bersih ? 'true' : 'false');
    }
    if (state.bersih) setAlat(false, simpan);
    if (simpan !== false) SPM.store.simpanBersih(state.bersih);
  }

  function setPenuh(on, simpan) {
    if (on && document.body.classList.contains('edit')) modEdit.toggle();
    state.penuh = !!on;
    var b = document.getElementById('penuh');
    if (b) {
      b.classList.toggle('on', state.penuh);
      b.setAttribute('aria-pressed', state.penuh ? 'true' : 'false');
    }
    if (simpan !== false) SPM.store.simpanPenuh(state.penuh);
  }

  if (togSisi) {
    togSisi.addEventListener('click', function () {
      setSisi(!state.sisi);
    });
    setSisi(state.sisi);
  }

  if (togAlat) {
    togAlat.addEventListener('click', function () {
      setAlat(!state.alat);
    });
  }

  el.senarai.addEventListener('click', function (e) {
    var b = e.target.closest('.it');
    if (!b) return;
    var i = +b.dataset.i;

    if (state.penuh) {
      state.i = i;
      SPM.store.simpanIndeks(i);
      senarai();
      var t = document.getElementById('seg-' + i);
      if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    pergi(i);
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

    if (e.key === 'ArrowRight' && !state.penuh) {
      e.preventDefault();
      pergi(state.i + 1);
    }
    if (e.key === 'ArrowLeft' && !state.penuh) {
      e.preventDefault();
      pergi(state.i - 1);
    }
    if (e.key === '/') {
      e.preventDefault();
      if (state.bersih) setBersih(false);
      if (!state.sisi) setSisi(true);
      setAlat(true);
      el.cari.focus();
    }
    if (e.key === 'Escape' && state.bersih) {
      e.preventDefault();
      setBersih(false);
      setAlat(true);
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
    terapung: document.getElementById('skrol-toggle'),
    laju: document.getElementById('laju'),
    nota: document.getElementById('laju-nota'),
    nilai: state.laju,
    onSimpan: SPM.store.simpanLaju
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

  var bPenuh = document.getElementById('penuh');
  if (bPenuh) {
    bPenuh.onclick = function () {
      setPenuh(!state.penuh);
      papar();
      if (state.penuh) {
        root.requestAnimationFrame(function () {
          var t = document.getElementById('seg-' + state.i);
          if (t) t.scrollIntoView({ block: 'start' });
        });
      }
    };
  }

  var bBersih = document.getElementById('bersih');
  if (bBersih) {
    bBersih.onclick = function () {
      setBersih(!state.bersih);
      if (!state.bersih) setAlat(true);
    };
  }

  setAlat(state.alat, false);
  setBersih(state.bersih, false);
  setPenuh(state.penuh, false);

  var butangMuat = document.getElementById('muat');
  var pilihFormat = document.getElementById('format');
  if (butangMuat && pilihFormat) {
    butangMuat.onclick = function () {
      SPM.eksport.muat(pilihFormat.value, D, state);
    };
  }

  el.meta.textContent = D.meta.majlis + ' · ' + D.meta.tarikh + ' · ' + D.meta.tempat;

  var masa = masaMajlis();
  SPM.alat.initKiraan({
    mula: masa && masa.mula,
    tamat: masa && masa.tamat,
    nilai: {
      mula: document.getElementById('kira-mula'),
      tamat: document.getElementById('kira-tamat'),
      lalu: document.getElementById('kira-lalu')
    },
    label: {
      mula: document.getElementById('label-mula'),
      tamat: document.getElementById('label-tamat')
    }
  });

  SPM.alat.initJam(el.jam, senarai);
  papar();
})(window);
