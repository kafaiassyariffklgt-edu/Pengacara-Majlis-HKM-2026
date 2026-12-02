/* render.js — tukar data skrip kepada HTML.
   Semua fungsi di sini tidak menyentuh DOM; app.js yang memasang hasilnya. */
(function (root) {
  'use strict';

  var SPM = root.SPM = root.SPM || {};

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function teks(s) {
    s = esc(s).replace(/Urutan disahkan \(PDF muka 5\):/, 'Urutan:');
    return s.replace(/([^:.]{3,40}):\s*sahkan\b\.?/gi, '$1: <span class="isi" contenteditable="true" data-ph="isi di sini"></span>');
  }

  function arab(s) {
    return /[\u0600-\u06FF]/.test(s);
  }

  function paragraf(p) {
    if (p && p.pantun) {
      return '<div class="pantun">' + p.pantun.map(function (x) {
        return '<span>' + esc(x) + '</span>';
      }).join('') + '</div>';
    }
    return '<p' + (arab(p) ? ' class="ar" lang="ar"' : '') + '>' + teks(p) + '</p>';
  }

  function blok(b) {
    var m = b.mc || 'NEUTRAL';
    var x = b.text;
    var p = b.paras;

    switch (b.t) {
      case 'speech':
      case 'handoff':
        return '<div class="speech" data-mc="' + m + '">' +
          (m !== 'NEUTRAL' ? '<span class="mcb">' + m + '</span>' : '') +
          (b.caption || b.label ? '<span class="cap">' + esc(b.caption || b.label) + '</span>' : '') +
          (p || []).map(paragraf).join('') +
          '</div>';

      case 'stage':
        return '<div class="arahan" data-mc="' + m + '"><b>Arahan</b>' + teks(x) + '</div>';

      case 'slide':
        return '<div class="arahan slaid" data-mc="' + m + '"><b>Slaid</b>' + teks(x) + '</div>';

      case 'cue':
        return '<div class="arahan cue" data-mc="' + m + '"><b>Cue</b>' + teks(x) + '</div>';

      case 'handoffnote':
        return '<div class="peralihan"><b>Peralihan</b>' + teks(String(x).replace(/^Peralihan:\s*/, '')) + '</div>';

      case 'tr':
        return '<p class="tr">' + teks(x) + '</p>';

      case 'h4':
        return '<h3>' + teks(x) + '</h3>';

      case 'label':
        return '<p class="eyebrow">' + teks(x) + '</p>';

      case 'quote':
        return '<div class="pantun">' + (p || []).map(function (q) {
          return '<span>' + teks(q) + '</span>';
        }).join('') + '</div>';

      case 'end':
        return '<div class="tamat">' + teks(x) + '</div>';

      case 'list':
        var tg = b.ordered ? 'ol' : 'ul';
        return '<' + tg + (b.start ? ' start="' + b.start + '"' : '') + '>' +
          (b.items || []).map(function (i) {
            return '<li>' + teks(i) + '</li>';
          }).join('') +
          '</' + tg + '>';

      case 'table':
        return '<div style="overflow:auto"><table><thead><tr>' +
          (b.header || []).map(function (h) {
            return '<th>' + teks(h) + '</th>';
          }).join('') +
          '</tr></thead><tbody>' +
          (b.rows || []).map(function (r) {
            return '<tr>' + r.map(function (c) {
              return '<td>' + teks(c) + '</td>';
            }).join('') + '</tr>';
          }).join('') +
          '</tbody></table></div>';

      default:
        return '<p class="nota">' + teks(x) + '</p>';
    }
  }

  function senaraiItem(s, i, pilihan) {
    pilihan = pilihan || {};
    var peratus = Math.max(0, Math.min(100, pilihan.peratus || 0));
    return '<button class="it' +
      (pilihan.aktif ? ' aktif' : '') +
      (pilihan.siap ? ' siap' : '') +
      '" data-i="' + i + '">' +
      '<span class="tag">' + esc(pilihan.tag) + '</span> ' +
      '<span class="tag">' + esc(s.mc) + '</span>' +
      '<h3>' + (s.no === 'Pra' ? '' : esc(s.no) + '. ') + esc(s.tajuk) + '</h3>' +
      '<small>' + esc(s.masa12) + ' · ' + esc(s.durasi) + '</small>' +
      '<div class="bar"><i style="width:' + peratus + '%"></i></div>' +
      '</button>';
  }

  function baca(s, pilihan) {
    pilihan = pilihan || {};
    var inner = pilihan.ubah && pilihan.ubah[s.id];
    var idIsi = pilihan.idIsi || 'isi';

    if (!inner) {
      inner = s.blok.filter(function (b) {
        return pilihan.mc === 'semua' ||
          !b.mc ||
          b.mc === 'NEUTRAL' ||
          b.mc.indexOf(pilihan.mc) > -1 ||
          b.t === 'h4';
      }).map(blok).join('');
    }

    return '<div class="kepala">' +
      '<span class="tag">' + (s.no === 'Pra' ? 'Pra-majlis' : 'Item ' + esc(s.no)) + '</span>' +
      '<span class="tag">' + esc(s.mc) + '</span>' +
      '<h2>' + esc(s.tajuk) + '</h2>' +
      '<p class="meta">' + esc(s.masa12) + ' · ' + esc(s.durasi) + '</p>' +
      (pilihan.penuh ? '' : '<button class="btn siapbtn" id="siapbtn">' +
        (pilihan.siap && pilihan.siap[s.id] ? 'Batal tanda selesai' : 'Tanda selesai') +
        '</button>') + '</div>' +
      '<div id="' + esc(idIsi) + '">' + inner + '</div>' +
      (pilihan.penuh ? '' : '<div class="nav">' +
        '<button class="seg" id="sblm"' + (pilihan.i ? '' : ' disabled') + '>Sebelumnya</button>' +
        '<button class="btn" id="seterus"' + (pilihan.i < pilihan.jumlah - 1 ? '' : ' disabled') + '>Seterusnya &rarr;</button>' +
        '</div>');
  }

  SPM.render = {
    esc: esc,
    teks: teks,
    arab: arab,
    paragraf: paragraf,
    blok: blok,
    senaraiItem: senaraiItem,
    baca: baca
  };
})(window);
