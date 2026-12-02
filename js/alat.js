/* alat.js — zum teks, auto-skrol, jam dan suis paparan. */
(function (root) {
  'use strict';

  var SPM = root.SPM = root.SPM || {};
  var raf = null;
  var last = 0;

  function setZum(z, label) {
    document.documentElement.style.setProperty('--z', z);
    if (label) label.textContent = Math.round(z * 100) + '%';
  }

  function initZum(pilihan) {
    var state = pilihan.state;

    function zoom(d) {
      state.z = Math.max(.7, Math.min(1.8, +(state.z + d).toFixed(2)));
      setZum(state.z, pilihan.label);
      if (pilihan.onSimpan) pilihan.onSimpan(state.z);
    }

    pilihan.kecil.onclick = function () { zoom(-.1); };
    pilihan.besar.onclick = function () { zoom(.1); };
    zoom(0);

    return { zoom: zoom };
  }

  var LAJU_MIN = 4;
  var LAJU_MAX = 240;
  var LAJU_SANDARAN = 36;

  function initSkrol(pilihan) {
    var butang = pilihan.butang;
    var terapung = pilihan.terapung;
    var laju = pilihan.laju;
    var nota = pilihan.nota;
    var aktif = false;
    var asalSkrol = null;

    if (laju) {
      var awal = Number(pilihan.nilai);
      if (!isFinite(awal) || awal < LAJU_MIN || awal > LAJU_MAX) awal = LAJU_SANDARAN;
      laju.value = Math.round(awal);
    }

    function bacaLaju() {
      var px = laju ? Number(laju.value) : LAJU_SANDARAN;
      if (!isFinite(px) || px <= 0) px = LAJU_SANDARAN;
      return Math.min(LAJU_MAX, Math.max(LAJU_MIN, px));
    }

    function paparNota() {
      var px = bacaLaju();
      if (nota) {
        nota.textContent = '≈ ' + Math.max(1, Math.round((root.innerHeight || 1) / px)) + ' s / skrin';
      }
      if (terapung) {
        var label = aktif ? 'Hentikan auto-skrol' : 'Mulakan auto-skrol';
        var pc = Math.round(px) + ' px/s';
        terapung.setAttribute('aria-label', label + ' (' + pc + ')');
        terapung.title = label + ' (' + pc + ')';
      }
    }

    function loop(ts) {
      if (!aktif) return;
      var el = document.scrollingElement || document.documentElement;
      var max = el.scrollHeight - root.innerHeight;
      if (max <= 0 || el.scrollTop >= max - 1) {
        setAktif(false);
        return;
      }
      var dt = Math.min(100, Math.max(0, ts - last));
      el.scrollTop = Math.min(max, el.scrollTop + bacaLaju() * dt / 1000);
      last = ts;
      raf = root.requestAnimationFrame(loop);
    }

    function papar() {
      if (butang) {
        butang.setAttribute('aria-pressed', aktif ? 'true' : 'false');
        butang.textContent = aktif ? 'Henti skrol' : 'Auto-skrol';
      }
      if (terapung) {
        terapung.setAttribute('aria-pressed', aktif ? 'true' : 'false');
      }
      paparNota();
    }

    function setAktif(on) {
      on = !!on;
      if (on === aktif) {
        papar();
        return;
      }
      aktif = on;
      var html = document.documentElement;
      if (aktif) {
        asalSkrol = html.style.scrollBehavior;
        html.style.scrollBehavior = 'auto';
        var el = document.scrollingElement || document.documentElement;
        var max = el.scrollHeight - root.innerHeight;
        if (max > 0 && el.scrollTop >= max - 1) el.scrollTop = 0;
        last = performance.now();
        raf = root.requestAnimationFrame(loop);
      } else {
        root.cancelAnimationFrame(raf);
        raf = null;
        if (asalSkrol != null) {
          html.style.scrollBehavior = asalSkrol;
          asalSkrol = null;
        }
      }
      papar();
    }

    function tukar() {
      setAktif(!aktif);
    }

    if (butang) butang.onclick = tukar;
    if (terapung) terapung.onclick = tukar;
    if (laju) {
      laju.addEventListener('input', function () {
        paparNota();
        if (pilihan.onSimpan) pilihan.onSimpan(bacaLaju());
      });
      laju.addEventListener('change', function () {
        laju.value = bacaLaju();
        paparNota();
      });
    }
    root.addEventListener('resize', paparNota);
    papar();

    return {
      henti: function () { setAktif(false); },
      set: setAktif
    };
  }

  function initToggles(pilihan) {
    pilihan.arahan.onchange = function () {
      pilihan.body.classList.toggle('sembunyi-arahan', !this.checked);
    };
    pilihan.slaid.onchange = function () {
      pilihan.body.classList.toggle('sembunyi-slaid', !this.checked);
    };
  }

  function initJam(el, onTick) {
    function tick() {
      var d = new Date();
      var h = d.getHours() % 12 || 12;
      var m = ('0' + d.getMinutes()).slice(-2);
      el.textContent = h + ':' + m + (d.getHours() < 12 ? ' AM' : ' PM');
      if (onTick) onTick();
    }

    tick();
    root.setInterval(tick, 30000);
    return tick;
  }

  function dua(n) {
    return (n < 10 ? '0' : '') + n;
  }

  function tempoh(ms) {
    var total = Math.max(0, Math.floor(ms / 1000));
    var hari = Math.floor(total / 86400);
    var jam = Math.floor((total % 86400) / 3600);
    var minit = Math.floor((total % 3600) / 60);
    var saat = total % 60;
    return (hari ? hari + ' hari ' : '') + dua(jam) + ':' + dua(minit) + ':' + dua(saat);
  }

  function initKiraan(pilihan) {
    var nilai = pilihan.nilai || {};
    var label = pilihan.label || {};
    var mula = pilihan.mula;
    var tamat = pilihan.tamat;

    function tick() {
      var n = new Date();

      if (!(mula instanceof Date) || !(tamat instanceof Date) ||
          isNaN(mula.getTime()) || isNaN(tamat.getTime())) {
        if (nilai.mula) nilai.mula.textContent = '—';
        if (nilai.tamat) nilai.tamat.textContent = '—';
        if (nilai.lalu) nilai.lalu.textContent = '—';
        return;
      }

      var sebelumMula = mula - n;
      if (sebelumMula > 0) {
        if (label.mula) label.mula.textContent = 'Majlis bermula dalam';
        nilai.mula.textContent = tempoh(sebelumMula);
        nilai.mula.classList.remove('telah');
      } else {
        if (label.mula) label.mula.textContent = 'Majlis bermula';
        nilai.mula.textContent = 'Telah bermula';
        nilai.mula.classList.add('telah');
      }

      var sebelumTamat = tamat - n;
      if (sebelumTamat > 0) {
        if (label.tamat) label.tamat.textContent = 'Majlis tamat dalam';
        nilai.tamat.textContent = tempoh(sebelumTamat);
        nilai.tamat.classList.remove('telah');
      } else {
        if (label.tamat) label.tamat.textContent = 'Majlis tamat';
        nilai.tamat.textContent = 'Telah tamat';
        nilai.tamat.classList.add('telah');
      }

      if (n < mula) {
        nilai.lalu.textContent = 'Belum bermula';
        nilai.lalu.classList.add('telah');
      } else {
        var akhir = n < tamat ? n : tamat;
        nilai.lalu.textContent = tempoh(akhir - mula);
        nilai.lalu.classList.remove('telah');
      }
    }

    tick();
    var id = root.setInterval(tick, 1000);

    return {
      tick: tick,
      henti: function () { root.clearInterval(id); }
    };
  }

  SPM.alat = {
    initZum: initZum,
    initSkrol: initSkrol,
    initToggles: initToggles,
    initJam: initJam,
    initKiraan: initKiraan,
    tempoh: tempoh,
    setZum: setZum
  };
})(window);
