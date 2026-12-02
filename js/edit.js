/* edit.js — mod sunting, simpan suntingan dan set semula item. */
(function (root) {
  'use strict';

  var SPM = root.SPM = root.SPM || {};

  function init(pilihan) {
    var body = pilihan.body;
    var butang = pilihan.butang;
    var baca = pilihan.baca;
    var state = pilihan.state;

    function setEditable(on) {
      var isi = pilihan.getIsi();
      if (isi) isi.contentEditable = !!on;
    }

    function simpan() {
      var s = pilihan.getItem();
      var isi = pilihan.getIsi();
      if (!s || !isi) return;
      state.ubah[s.id] = isi.innerHTML;
      pilihan.onSimpan(state.ubah);
    }

    function toggle() {
      var on = body.classList.toggle('edit');
      butang.setAttribute('aria-pressed', on);
      butang.textContent = on ? 'Siap sunting' : 'Sunting';
      setEditable(on);
      if (!on) simpan();
    }

    function reset() {
      var s = pilihan.getItem();
      if (!s) return;
      delete state.ubah[s.id];
      pilihan.onSimpan(state.ubah);
      pilihan.onPapar();
    }

    butang.onclick = toggle;
    pilihan.reset.onclick = reset;

    baca.addEventListener('input', function (e) {
      if (e.target.closest('#isi')) simpan();
    });

    return {
      setEditable: setEditable,
      simpan: simpan,
      toggle: toggle,
      reset: reset
    };
  }

  SPM.edit = { init: init };
})(window);
