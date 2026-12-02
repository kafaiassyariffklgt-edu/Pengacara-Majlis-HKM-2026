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

  function initSkrol(pilihan) {
    var butang = pilihan.butang;
    var laju = pilihan.laju;

    function loop(ts) {
      var v = +laju.value * 12;
      root.scrollBy(0, v * (ts - last) / 1000);
      last = ts;
      raf = root.requestAnimationFrame(loop);
    }

    butang.onclick = function () {
      var on = this.getAttribute('aria-pressed') !== 'true';
      this.setAttribute('aria-pressed', on);
      this.textContent = on ? 'Henti skrol' : 'Auto-skrol';
      if (on) {
        last = performance.now();
        raf = root.requestAnimationFrame(loop);
      } else {
        root.cancelAnimationFrame(raf);
      }
    };

    return {
      henti: function () {
        butang.setAttribute('aria-pressed', 'false');
        butang.textContent = 'Auto-skrol';
        root.cancelAnimationFrame(raf);
      }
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

  SPM.alat = {
    initZum: initZum,
    initSkrol: initSkrol,
    initToggles: initToggles,
    initJam: initJam,
    setZum: setZum
  };
})(window);
