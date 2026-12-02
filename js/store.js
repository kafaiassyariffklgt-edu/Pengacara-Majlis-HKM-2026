/* store.js — simpan dan pulihkan keadaan paparan dalam localStorage.
   Kunci lama (i, z, siap, ubah) dikekalkan supaya suntingan sedia ada tidak hilang. */
(function (root) {
  'use strict';

  var SPM = root.SPM = root.SPM || {};

  function baca(kunci, sandaran) {
    try {
      var nilai = root.localStorage.getItem(kunci);
      return nilai == null ? sandaran : JSON.parse(nilai);
    } catch (e) {
      return sandaran;
    }
  }

  function tulis(kunci, nilai) {
    try {
      root.localStorage.setItem(kunci, JSON.stringify(nilai));
    } catch (e) {
      /* localStorage mungkin dimatikan; paparan masih boleh digunakan. */
    }
  }

  SPM.store = {
    state: null,

    mula: function (jumlahItem) {
      var state = {
        i: baca('i', 0),
        mc: 'semua',
        z: baca('z', 1),
        siap: baca('siap', {}),
        ubah: baca('ubah', {}),
        sisi: baca('sisi', true),
        penuh: baca('penuh', false),
        bersih: baca('bersih', false),
        alat: baca('alat', true),
        laju: baca('laju', 36)
      };

      if (!Number.isInteger(state.i) || state.i < 0 || state.i >= jumlahItem) state.i = 0;
      if (typeof state.z !== 'number' || !isFinite(state.z)) state.z = 1;
      if (!state.siap || typeof state.siap !== 'object') state.siap = {};
      if (!state.ubah || typeof state.ubah !== 'object') state.ubah = {};
      if (typeof state.sisi !== 'boolean') state.sisi = true;
      if (typeof state.penuh !== 'boolean') state.penuh = false;
      if (typeof state.bersih !== 'boolean') state.bersih = false;
      if (typeof state.alat !== 'boolean') state.alat = true;
      if (typeof state.laju !== 'number' || !isFinite(state.laju) || state.laju < 4 || state.laju > 240) {
        state.laju = 36;
      } else {
        state.laju = Math.round(state.laju);
      }

      this.state = state;
      return state;
    },

    simpanIndeks: function (i) {
      tulis('i', i);
    },

    simpanZum: function (z) {
      tulis('z', z);
    },

    simpanSiap: function (siap) {
      tulis('siap', siap);
    },

    simpanUbah: function (ubah) {
      tulis('ubah', ubah);
    },

    simpanSisi: function (buka) {
      tulis('sisi', !!buka);
    },

    simpanPenuh: function (buka) {
      tulis('penuh', !!buka);
    },

    simpanBersih: function (buka) {
      tulis('bersih', !!buka);
    },

    simpanAlat: function (buka) {
      tulis('alat', !!buka);
    },

    simpanLaju: function (px) {
      tulis('laju', Math.round(px));
    },

    buangUbah: function (id) {
      if (!this.state || !this.state.ubah) return;
      delete this.state.ubah[id];
      this.simpanUbah(this.state.ubah);
    }
  };
})(window);
