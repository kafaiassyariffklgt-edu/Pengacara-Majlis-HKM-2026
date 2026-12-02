/* eksport.js - eksport semua skrip ke DOCX, PDF (A4), TXT dan Markdown.
   DOCX dijana terus dalam pelayar (ZIP + Office Open XML), tanpa pakej luar.
   PDF dimuat turun terus daripada fail siap sedia; tiada dialog cetak dibuka. */
(function (root) {
  'use strict';

  var SPM = root.SPM = root.SPM || {};
  var ARAB = /[\u0600-\u06FF]/;
  var XML_DECL = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

  /* ======================================================================
     1. Teks biasa dan blok seragam
     ====================================================================== */

  function escHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function teksParas(p) {
    if (p && typeof p === 'object' && Array.isArray(p.pantun)) return p.pantun.join('\n');
    return String(p == null ? '' : p);
  }

  function dariData(s) {
    return s.blok.map(function (b) {
      var mc = b.mc || 'NEUTRAL';
      switch (b.t) {
        case 'speech':
        case 'handoff':
          return {
            t: 'speech',
            mc: mc,
            caption: b.caption || b.label || '',
            paras: (b.paras || []).map(teksParas)
          };
        case 'stage':
        case 'slide':
        case 'cue':
          return { t: b.t, mc: mc, text: String(b.text == null ? '' : b.text) };
        case 'handoffnote':
          return { t: 'handoffnote', text: String(b.text == null ? '' : b.text).replace(/^Peralihan:\s*/, '') };
        case 'h4':
          return { t: 'h4', text: String(b.text == null ? '' : b.text) };
        case 'label':
          return { t: 'label', text: String(b.text == null ? '' : b.text) };
        case 'quote':
          return { t: 'quote', paras: (b.paras || []).map(teksParas) };
        case 'end':
          return { t: 'end', text: String(b.text == null ? '' : b.text) };
        case 'list':
          return {
            t: 'list',
            ordered: !!b.ordered,
            start: b.start || 1,
            items: (b.items || []).map(function (x) { return String(x == null ? '' : x); })
          };
        case 'table':
          return {
            t: 'table',
            header: (b.header || []).map(function (x) { return String(x == null ? '' : x); }),
            rows: (b.rows || []).map(function (r) {
              return r.map(function (x) { return String(x == null ? '' : x); });
            })
          };
        case 'tr':
          return { t: 'tr', text: String(b.text == null ? '' : b.text) };
        case 'note':
          return { t: 'note', text: String(b.text == null ? '' : b.text) };
        default:
          return { t: 'p', text: String(b.text == null ? '' : b.text) };
      }
    });
  }

  function teksDenganIsi(el) {
    var clone = el.cloneNode(true);
    Array.prototype.forEach.call(clone.querySelectorAll('.isi'), function (x) {
      var t = x.textContent.trim();
      x.textContent = t || '__________';
    });
    return clone.innerText.replace(/\s+/g, ' ').trim();
  }

  function dariJadual(table) {
    var header = [];
    var rows = [];
    var thead = table.querySelector('thead');
    if (thead) {
      header = Array.prototype.map.call(thead.querySelectorAll('th'), function (th) {
        return teksDenganIsi(th);
      });
    }
    Array.prototype.forEach.call(table.querySelectorAll('tbody tr'), function (tr) {
      var cells = Array.prototype.map.call(tr.children, function (td) {
        return teksDenganIsi(td);
      });
      if (cells.length) rows.push(cells);
    });
    return { t: 'table', header: header, rows: rows };
  }

  function dariHtml(html) {
    var div = document.createElement('div');
    div.innerHTML = html;
    var out = [];

    Array.prototype.forEach.call(div.children, function (el) {
      var tag = el.tagName;
      var kelas = el.classList;

      if (kelas.contains('speech')) {
        var paras = Array.prototype.map.call(el.querySelectorAll('p'), function (p) {
          return teksDenganIsi(p);
        });
        if (!paras.length) paras = [teksDenganIsi(el)];
        var cap = el.querySelector('.cap');
        out.push({
          t: 'speech',
          mc: el.getAttribute('data-mc') || 'NEUTRAL',
          caption: cap ? teksDenganIsi(cap) : '',
          paras: paras
        });
      } else if (kelas.contains('arahan')) {
        var jenis = kelas.contains('slaid') ? 'slide' : kelas.contains('cue') ? 'cue' : 'stage';
        out.push({
          t: jenis,
          mc: el.getAttribute('data-mc') || 'NEUTRAL',
          text: teksDenganIsi(el).replace(/^(Arahan|Slaid|Cue)\s*/i, '')
        });
      } else if (kelas.contains('peralihan')) {
        out.push({
          t: 'handoffnote',
          text: teksDenganIsi(el).replace(/^Peralihan\s*/i, '')
        });
      } else if (tag === 'H3') {
        out.push({ t: 'h4', text: teksDenganIsi(el) });
      } else if (kelas.contains('pantun')) {
        out.push({
          t: 'quote',
          paras: Array.prototype.map.call(el.querySelectorAll('span'), function (x) {
            return teksDenganIsi(x);
          })
        });
      } else if (kelas.contains('tamat')) {
        out.push({ t: 'end', text: teksDenganIsi(el) });
      } else if (tag === 'UL' || tag === 'OL') {
        out.push({
          t: 'list',
          ordered: tag === 'OL',
          start: +el.getAttribute('start') || 1,
          items: Array.prototype.map.call(el.children, function (li) {
            return teksDenganIsi(li);
          })
        });
      } else if (tag === 'TABLE') {
        out.push(dariJadual(el));
      } else if (tag === 'P') {
        var t = teksDenganIsi(el);
        if (kelas.contains('eyebrow')) out.push({ t: 'label', text: t });
        else if (kelas.contains('nota')) out.push({ t: 'note', text: t });
        else if (kelas.contains('tr')) out.push({ t: 'tr', text: t });
        else out.push({ t: 'p', text: t });
      } else {
        var table = el.querySelector('table');
        if (table) out.push(dariJadual(table));
        else out.push({ t: 'p', text: teksDenganIsi(el) });
      }
    });

    return out;
  }

  function blokItem(s, state) {
    return state.ubah && state.ubah[s.id] ? dariHtml(state.ubah[s.id]) : dariData(s);
  }

  /* ======================================================================
     2. HTML untuk PDF A4 (dijana semasa bina)
     ====================================================================== */

  function htmlBlok(b) {
    var m = b.mc || 'NEUTRAL';
    var label = m !== 'NEUTRAL' ? '<span class="mcb">' + escHtml(m) + '</span>' : '';
    var paras = (b.paras || []).map(function (p) {
      var s = teksParas(p);
      return '<p' + (ARAB.test(s) ? ' class="ar" lang="ar"' : '') + '>' + escHtml(s) + '</p>';
    }).join('');

    switch (b.t) {
      case 'speech':
        return '<div class="speech" data-mc="' + escHtml(m) + '">' + label +
          (b.caption ? '<span class="cap">' + escHtml(b.caption) + '</span>' : '') +
          paras + '</div>';
      case 'stage':
        return '<div class="arahan" data-mc="' + escHtml(m) + '"><b>Arahan</b>' + escHtml(b.text) + '</div>';
      case 'slide':
        return '<div class="arahan slaid" data-mc="' + escHtml(m) + '"><b>Slaid</b>' + escHtml(b.text) + '</div>';
      case 'cue':
        return '<div class="arahan cue" data-mc="' + escHtml(m) + '"><b>Cue</b>' + escHtml(b.text) + '</div>';
      case 'handoffnote':
        return '<div class="peralihan"><b>Peralihan</b>' + escHtml(b.text) + '</div>';
      case 'h4':
        return '<h3>' + escHtml(b.text) + '</h3>';
      case 'label':
        return '<p class="label">' + escHtml(b.text) + '</p>';
      case 'quote':
        return '<div class="pantun">' + (b.paras || []).map(function (q) {
          return '<span>' + escHtml(q) + '</span>';
        }).join('') + '</div>';
      case 'end':
        return '<p class="tamat">' + escHtml(b.text) + '</p>';
      case 'list':
        var tg = b.ordered ? 'ol' : 'ul';
        return '<' + tg + (b.ordered && b.start ? ' start="' + b.start + '"' : '') + '>' +
          (b.items || []).map(function (i) { return '<li>' + escHtml(i) + '</li>'; }).join('') +
          '</' + tg + '>';
      case 'table':
        return '<table><thead><tr>' + (b.header || []).map(function (h) {
          return '<th>' + escHtml(h) + '</th>';
        }).join('') + '</tr></thead><tbody>' + (b.rows || []).map(function (r) {
          return '<tr>' + r.map(function (c) { return '<td>' + escHtml(c) + '</td>'; }).join('') + '</tr>';
        }).join('') + '</tbody></table>';
      case 'tr':
        return '<p class="tr">' + escHtml(b.text) + '</p>';
      case 'note':
        return '<p class="nota">' + escHtml(b.text) + '</p>';
      default:
        return '<p>' + escHtml(b.text) + '</p>';
    }
  }

  var CSS_CETAK = [
    '@page{size:A4;margin:18mm 16mm 20mm;',
    '  @top-left{content:"KAFA Integrasi As-Syariff";font:8pt Calibri,"Segoe UI",Arial,sans-serif;color:#777}',
    '  @top-right{content:"Skrip Pengacara Majlis 2026";font:8pt Calibri,"Segoe UI",Arial,sans-serif;color:#777}',
    '  @bottom-center{content:"Halaman " counter(page) " daripada " counter(pages);font:9pt Calibri,"Segoe UI",Arial,sans-serif;color:#666}',
    '}',
    '@page :first{@top-left{content:none}@top-right{content:none}}',
    '*{box-sizing:border-box}',
    'html{background:#e8e2d5}',
    'body{margin:0;color:#17140d;font:10.5pt/1.45 Calibri,"Segoe UI",Arial,sans-serif;-webkit-font-smoothing:antialiased}',
    '.kulit{display:flex;flex-direction:column;justify-content:center;min-height:240mm;break-after:page}',
    '.eyebrow{font-size:8.5pt;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#6c5ce7;margin:0 0 4mm}',
    '.kulit h1{font-size:28pt;line-height:1.05;letter-spacing:-.03em;margin:0 0 5mm;max-width:16ch}',
    '.kulit .institusi{font-size:15pt;font-weight:700;margin:0 0 2mm}',
    '.kulit .meta{font-size:11pt;color:#555;margin:0}',
    '.kulit .versi{font-size:9pt;color:#888;margin:2mm 0 0}',
    '.kandungan{margin:12mm 0 0;padding:0;list-style:none;columns:2;column-gap:12mm;font-size:10pt}',
    '.kandungan li{break-inside:avoid;padding:1.4mm 0;border-bottom:1px solid #e2ddd2}',
    '.item{break-before:page}',
    '.item-kepala{border-bottom:2px solid #17140d;padding-bottom:4mm;margin-bottom:5mm}',
    '.item-kepala h2{font-size:19pt;line-height:1.1;letter-spacing:-.02em;margin:0 0 2mm}',
    '.item-kepala .meta{font-size:9.5pt;color:#666;margin:0}',
    '.speech{border-left:3px solid #17140d;padding:0 0 0 5mm;margin:4mm 0;break-inside:avoid}',
    '.speech[data-mc=MC1]{border-color:#6c5ce7}.speech[data-mc=MC2]{border-color:#ff7a59}',
    '.mcb{display:inline-block;font-size:7.5pt;font-weight:800;letter-spacing:.12em;border:1px solid #17140d;padding:.4mm 2mm;margin:0 0 1.5mm;background:#fff}',
    '.cap{display:block;font-size:8pt;font-weight:700;color:#666;text-transform:uppercase;letter-spacing:.1em;margin:0 0 1.5mm}',
    '.speech p{margin:0 0 2mm}',
    '.arahan,.peralihan,.nota{font-size:9pt;line-height:1.4;padding:2.5mm 3mm;margin:3mm 0;border:1px dashed #999;background:#f7f7f7;color:#444;break-inside:avoid}',
    '.arahan b,.peralihan b{font-size:7.5pt;letter-spacing:.12em;text-transform:uppercase;margin-right:2mm;color:#17140d}',
    '.arahan.slaid,.arahan.cue{background:#eefaf6}.peralihan{background:#fff0ea;color:#4a2d22}',
    '.tr{font-size:8.5pt;color:#777;font-style:italic;border-left:2px solid #d4cbff;padding-left:3mm;margin:2mm 0 3mm}',
    '.label{font-size:9pt;font-weight:700;color:#555;margin:3mm 0 1mm}',
    'h3{font-size:12pt;margin:5mm 0 2mm;letter-spacing:-.01em;break-after:avoid}',
    '.pantun{margin:3mm 0 4mm;padding:3mm 4mm;background:#f1edff;border-left:3px solid #6c5ce7;font-style:italic;break-inside:avoid}',
    '.pantun span{display:block}',
    '.ar{font-family:"Traditional Arabic","Segoe UI",Arial,serif;direction:rtl;text-align:right;font-size:12.5pt;line-height:2}',
    'ul,ol{margin:2mm 0 3mm;padding-left:6mm}li{margin:0 0 1.2mm}',
    'table{width:100%;border-collapse:collapse;font-size:8.5pt;margin:3mm 0 4mm}',
    'th,td{border:1px solid #888;padding:1.6mm 2mm;text-align:left;vertical-align:top}',
    'th{background:#e7e0ff;font-weight:700}tr{break-inside:avoid}',
    '.tamat{text-align:center;font-weight:800;margin:6mm 0;padding:3mm;background:#17140d;color:#fff}',
    '@media screen{',
    '  body{padding:10mm 0}',
    '  .kulit,.item{width:210mm;min-height:297mm;margin:0 auto 10mm;padding:18mm 16mm 20mm;background:#fff;box-shadow:0 4px 18px rgba(0,0,0,.18)}',
    '}',
    '@media print{',
    '  html{background:#fff}',
    '  .kulit,.item{width:auto;min-height:0;margin:0;padding:0;background:none;box-shadow:none}',
    '  .kulit{min-height:240mm}',
    '  .item{break-before:page}',
    '}'
  ].join('\n');

  function binaCetakHtml(data, state) {
    var senarai = data.segmen.map(function (s) {
      return '<li>' + (s.no === 'Pra' ? '' : escHtml(s.no) + '. ') + escHtml(s.tajuk) + '</li>';
    }).join('');

    var item = data.segmen.map(function (s) {
      return '<section class="item">' +
        '<header class="item-kepala">' +
        '<p class="eyebrow">' + (s.no === 'Pra' ? 'Pra-majlis' : 'Item ' + escHtml(s.no)) + ' · ' + escHtml(s.mc) + '</p>' +
        '<h2>' + escHtml(s.tajuk) + '</h2>' +
        '<p class="meta">' + escHtml(s.masa12) + ' · ' + escHtml(s.durasi) + '</p>' +
        '</header>' +
        blokItem(s, state).map(htmlBlok).join('') +
        '</section>';
    }).join('');

    return '<!doctype html><html lang="ms"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width, initial-scale=1">' +
      '<title>Skrip Pengacara Majlis 2026</title>' +
      '<style>' + CSS_CETAK + '</style></head><body>' +
      '<section class="kulit">' +
      '<p class="eyebrow">' + escHtml(data.meta.tajuk) + '</p>' +
      '<h1>' + escHtml(data.meta.majlis) + '</h1>' +
      '<p class="institusi">' + escHtml(data.meta.institusi) + '</p>' +
      '<p class="meta">' + escHtml(data.meta.tarikh) + ' · ' + escHtml(data.meta.tempat) + '</p>' +
      '<p class="versi">Versi ' + escHtml(data.meta.versi || '') + ' · ' + data.segmen.length + ' item</p>' +
      '<ol class="kandungan">' + senarai + '</ol>' +
      '</section>' +
      item +
      '</body></html>';
  }

  function pdf(data, state) {
    var nama = namaFail(data, 'pdf');

    if (state && state.ubah && Object.keys(state.ubah).length) {
      var terus = root.confirm(
        'PDF ini ialah versi bina asal dan tidak termasuk suntingan terkini. ' +
        'Untuk versi yang ada suntingan, pilih Word (.docx). Teruskan muat turun PDF?'
      );
      if (!terus) return;
    }

    /* Fail tunggal: PDF dibenamkan supaya boleh dimuat turun tanpa internet. */
    if (root.SKRIP_PDF) {
      try {
        var bin = root.atob(root.SKRIP_PDF);
        var bytes = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        muatFail(new Blob([bytes], { type: 'application/pdf' }), nama);
      } catch (e) {
        root.alert('PDF tidak dapat disediakan. Sila pilih Word (.docx).');
      }
      return;
    }

    /* Versi modular: muat turun terus fail PDF siap sedia, tanpa dialog cetak. */
    var pautan = document.createElement('a');
    pautan.href = root.SKRIP_PDF_URL || 'data/skrip-pengacara-2026.pdf';
    pautan.download = nama;
    document.body.appendChild(pautan);
    pautan.click();
    pautan.remove();
  }

  /* ======================================================================
     3. DOCX (Office Open XML)
     ====================================================================== */

  function xmlEsc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c];
    });
  }

  function xmlRun(text, o) {
    o = o || {};
    var rPr = '';
    if (o.font) rPr += '<w:rFonts w:ascii="' + o.font + '" w:hAnsi="' + o.font + '" w:cs="Arial"/>';
    if (o.bold) rPr += '<w:b/><w:bCs/>';
    if (o.italic) rPr += '<w:i/><w:iCs/>';
    if (o.color) rPr += '<w:color w:val="' + o.color + '"/>';
    if (o.size) rPr += '<w:sz w:val="' + o.size + '"/><w:szCs w:val="' + o.size + '"/>';
    if (o.rtl) rPr += '<w:rtl/>';

    var lines = String(text == null ? '' : text).split(/\r?\n/);
    var content = lines.map(function (line, i) {
      return (i ? '<w:br/>' : '') + '<w:t xml:space="preserve">' + xmlEsc(line) + '</w:t>';
    }).join('');

    return '<w:r>' + (rPr ? '<w:rPr>' + rPr + '</w:rPr>' : '') + content + '</w:r>';
  }

  function runsTeks(text, o) {
    o = o || {};
    var s = String(text == null ? '' : text);
    if (!o.boldSahkan) return xmlRun(s, o);

    return s.split(/(sahkan)/gi).map(function (p) {
      if (!p) return '';
      var r = Object.assign({}, o, { bold: o.bold || /^sahkan$/i.test(p) });
      return xmlRun(p, r);
    }).join('');
  }

  function xmlPara(runs, o) {
    o = o || {};
    var pPr = '';
    if (o.style) pPr += '<w:pStyle w:val="' + o.style + '"/>';
    if (o.keepNext) pPr += '<w:keepNext/>';
    if (o.pageBreakBefore) pPr += '<w:pageBreakBefore/>';

    var bdr = '';
    if (o.borderLeft) bdr += '<w:left w:val="single" w:sz="18" w:space="8" w:color="' + o.borderLeft + '"/>';
    if (o.borderBottom) bdr += '<w:bottom w:val="single" w:sz="6" w:space="4" w:color="' + o.borderBottom + '"/>';
    if (bdr) pPr += '<w:pBdr>' + bdr + '</w:pBdr>';

    if (o.shading) pPr += '<w:shd w:val="clear" w:color="auto" w:fill="' + o.shading + '"/>';
    if (o.bidi) pPr += '<w:bidi/>';

    var sp = '';
    if (o.spacingBefore != null) sp += ' w:before="' + o.spacingBefore + '"';
    if (o.spacingAfter != null) sp += ' w:after="' + o.spacingAfter + '"';
    if (o.line) sp += ' w:line="' + o.line + '" w:lineRule="auto"';
    if (sp) pPr += '<w:spacing' + sp + '/>';

    if (o.indent) pPr += '<w:ind w:left="' + o.indent + '"' + (o.hanging ? ' w:hanging="' + o.hanging + '"' : '') + '/>';
    if (o.align) pPr += '<w:jc w:val="' + o.align + '"/>';

    var runsXml = Array.isArray(runs) ? runs.join('') : String(runs || '');
    return '<w:p>' + (pPr ? '<w:pPr>' + pPr + '</w:pPr>' : '') + runsXml + '</w:p>';
  }

  function xmlTextPara(text, o) {
    o = o || {};
    return xmlPara(runsTeks(text, o), o);
  }

  function paraTeks(text, o) {
    o = Object.assign({}, o || {});
    if (ARAB.test(String(text == null ? '' : text))) {
      o.bidi = true;
      o.rtl = true;
      if (!o.size) o.size = 24;
    }
    return xmlTextPara(text, o);
  }

  function docxRow(cells, header, cols, width) {
    var out = '';
    for (var i = 0; i < cols; i++) {
      var shd = header ? '<w:shd w:val="clear" w:color="auto" w:fill="D4CBFF"/>' : '';
      out += '<w:tc><w:tcPr><w:tcW w:w="' + width + '" w:type="dxa"/>' + shd + '</w:tcPr>' +
        xmlTextPara(cells[i] || '', { bold: !!header, size: 18 }) + '</w:tc>';
    }
    return '<w:tr>' + out + '</w:tr>';
  }

  function docxTable(b) {
    var cols = (b.header || []).length;
    (b.rows || []).forEach(function (r) { cols = Math.max(cols, r.length); });
    cols = Math.max(1, cols);
    var width = Math.floor(9638 / cols);

    var grid = '';
    for (var i = 0; i < cols; i++) grid += '<w:gridCol w:w="' + width + '"/>';

    var bdr = '';
    ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].forEach(function (s) {
      bdr += '<w:' + s + ' w:val="single" w:sz="4" w:space="0" w:color="999999"/>';
    });

    var rows = '';
    if ((b.header || []).length) rows += docxRow(b.header, true, cols, width);
    (b.rows || []).forEach(function (r) { rows += docxRow(r, false, cols, width); });

    return '<w:tbl><w:tblPr><w:tblW w:w="9638" w:type="dxa"/>' +
      '<w:tblBorders>' + bdr + '</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr>' +
      '<w:tblGrid>' + grid + '</w:tblGrid>' + rows + '</w:tbl>' +
      xmlTextPara('', { spacingAfter: 120 });
  }

  function docxBlok(b) {
    var m = b.mc || 'NEUTRAL';
    var warna = m === 'MC1' ? '6C5CE7' : m === 'MC2' ? 'FF7A59' : '17140D';

    switch (b.t) {
      case 'speech':
        var out = '';
        if (m !== 'NEUTRAL') out += xmlTextPara(m, { bold: true, size: 16, color: warna, spacingAfter: 20 });
        if (b.caption) out += xmlTextPara(b.caption, { italic: true, size: 18, color: '666666', spacingAfter: 40 });
        (b.paras || []).forEach(function (p) {
          out += paraTeks(p, { borderLeft: warna, spacingAfter: 120, boldSahkan: true });
        });
        return out;

      case 'stage':
      case 'slide':
      case 'cue':
        var label = b.t === 'stage' ? 'ARAHAN  ' : b.t === 'slide' ? 'SLAID  ' : 'CUE  ';
        var fill = b.t === 'stage' ? 'F5F5F5' : 'EAF7F3';
        return xmlPara([
          xmlRun(label, { bold: true, size: 16, color: '555555' }),
          xmlRun(b.text, { italic: true, size: 18, color: '444444' })
        ], { shading: fill, borderLeft: '999999', spacingBefore: 100, spacingAfter: 100 });

      case 'handoffnote':
        return xmlPara([
          xmlRun('PERALIHAN  ', { bold: true, size: 16, color: '8A4B2F' }),
          xmlRun(b.text, { italic: true, size: 18, color: '5A3A2A' })
        ], { shading: 'FFF0EA', borderLeft: 'FF7A59', spacingBefore: 100, spacingAfter: 100 });

      case 'h4':
        return xmlTextPara(b.text, { style: 'Heading2' });

      case 'label':
        return xmlTextPara(b.text, { bold: true, size: 18, color: '555555', spacingBefore: 120, spacingAfter: 40 });

      case 'quote':
        return paraTeks((b.paras || []).join('\n'), {
          italic: true, shading: 'F1EDFF', borderLeft: '6C5CE7',
          indent: 360, spacingBefore: 120, spacingAfter: 120
        });

      case 'end':
        return xmlTextPara(b.text, {
          align: 'center', bold: true, shading: '17140D', color: 'FFFFFF',
          spacingBefore: 240, spacingAfter: 240
        });

      case 'list':
        var senarai = '';
        (b.items || []).forEach(function (item, i) {
          var prefix = b.ordered ? ((b.start || 1) + i) + '.  ' : '•  ';
          senarai += xmlTextPara(prefix + item, {
            indent: 360, hanging: 360, spacingAfter: 40, boldSahkan: true
          });
        });
        return senarai;

      case 'table':
        return docxTable(b);

      case 'tr':
        return xmlTextPara(b.text, { italic: true, size: 18, color: '777777', spacingBefore: 60, spacingAfter: 60 });

      case 'note':
        return xmlTextPara(b.text, {
          italic: true, size: 18, color: '666666', shading: 'F7F7F7',
          spacingBefore: 80, spacingAfter: 80
        });

      default:
        return paraTeks(b.text, { spacingAfter: 120, boldSahkan: true });
    }
  }

  var STYLES_XML = XML_DECL +
    '<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
    '<w:docDefaults><w:rPrDefault><w:rPr>' +
    '<w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Arial"/>' +
    '<w:sz w:val="22"/><w:szCs w:val="22"/>' +
    '<w:lang w:val="ms-MY" w:eastAsia="ms-MY" w:bidi="ar-SA"/>' +
    '</w:rPr></w:rPrDefault><w:pPrDefault><w:pPr>' +
    '<w:spacing w:after="120" w:line="276" w:lineRule="auto"/>' +
    '</w:pPr></w:pPrDefault></w:docDefaults>' +
    '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>' +
    '<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/>' +
    '<w:pPr><w:spacing w:before="240" w:after="240"/><w:jc w:val="center"/></w:pPr>' +
    '<w:rPr><w:b/><w:sz w:val="56"/><w:szCs w:val="56"/></w:rPr></w:style>' +
    '<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/>' +
    '<w:pPr><w:keepNext/><w:spacing w:before="240" w:after="120"/><w:outlineLvl w:val="0"/></w:pPr>' +
    '<w:rPr><w:b/><w:sz w:val="32"/><w:szCs w:val="32"/></w:rPr></w:style>' +
    '<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/>' +
    '<w:pPr><w:keepNext/><w:spacing w:before="200" w:after="80"/><w:outlineLvl w:val="1"/></w:pPr>' +
    '<w:rPr><w:b/><w:sz w:val="26"/><w:szCs w:val="26"/></w:rPr></w:style>' +
    '</w:styles>';

  var SETTINGS_XML = XML_DECL +
    '<w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
    '<w:updateFields w:val="true"/><w:defaultTabStop w:val="720"/>' +
    '<w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat>' +
    '</w:settings>';

  function fieldXml(instr) {
    var rPr = '<w:rPr><w:sz w:val="18"/><w:szCs w:val="18"/><w:color w:val="666666"/></w:rPr>';
    return '<w:r>' + rPr + '<w:fldChar w:fldCharType="begin"/></w:r>' +
      '<w:r>' + rPr + '<w:instrText xml:space="preserve"> ' + instr + ' </w:instrText></w:r>' +
      '<w:r>' + rPr + '<w:fldChar w:fldCharType="separate"/></w:r>' +
      '<w:r>' + rPr + '<w:t>1</w:t></w:r>' +
      '<w:r>' + rPr + '<w:fldChar w:fldCharType="end"/></w:r>';
  }

  var FOOTER_XML = XML_DECL +
    '<w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
    '<w:p><w:pPr><w:jc w:val="center"/></w:pPr>' +
    xmlRun('Halaman ', { size: 18, color: '666666' }) +
    fieldXml('PAGE') +
    xmlRun(' daripada ', { size: 18, color: '666666' }) +
    fieldXml('NUMPAGES') +
    '</w:p></w:ftr>';

  var HEADER_XML = XML_DECL +
    '<w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
    '<w:p><w:pPr><w:jc w:val="center"/></w:pPr>' +
    '<w:r><w:rPr><w:sz w:val="16"/><w:color w:val="777777"/></w:rPr>' +
    '<w:t>Skrip Pengacara Majlis 2026 · KAFA Integrasi As-Syariff</w:t></w:r>' +
    '</w:p></w:hdr>';

  function crc32(buf) {
    if (!crc32.table) {
      crc32.table = new Uint32Array(256);
      for (var i = 0; i < 256; i++) {
        var c = i;
        for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
        crc32.table[i] = c >>> 0;
      }
    }
    var crc = 0xFFFFFFFF;
    for (var j = 0; j < buf.length; j++) crc = crc32.table[(crc ^ buf[j]) & 0xFF] ^ (crc >>> 8);
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }

  function zipStor(files) {
    var enc = new TextEncoder();
    var parts = [];
    var central = [];
    var offset = 0;
    var now = new Date();
    var dosTime = ((now.getHours() & 31) << 11) | ((now.getMinutes() & 63) << 5) | ((Math.floor(now.getSeconds() / 2)) & 31);
    var dosDate = (((now.getFullYear() - 1980) & 127) << 9) | (((now.getMonth() + 1) & 15) << 5) | (now.getDate() & 31);

    files.forEach(function (f) {
      var name = enc.encode(f.name);
      var data = typeof f.data === 'string' ? enc.encode(f.data) : f.data;
      var crc = crc32(data);

      var local = new Uint8Array(30 + name.length);
      var lv = new DataView(local.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true);
      lv.setUint16(8, 0, true);
      lv.setUint16(10, dosTime, true);
      lv.setUint16(12, dosDate, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, data.length, true);
      lv.setUint32(22, data.length, true);
      lv.setUint16(26, name.length, true);
      lv.setUint16(28, 0, true);
      local.set(name, 30);
      parts.push(local, data);

      var cd = new Uint8Array(46 + name.length);
      var cv = new DataView(cd.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, dosTime, true);
      cv.setUint16(14, dosDate, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, data.length, true);
      cv.setUint32(24, data.length, true);
      cv.setUint16(28, name.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      cd.set(name, 46);
      central.push(cd);

      offset += local.length + data.length;
    });

    var centralSize = central.reduce(function (a, b) { return a + b.length; }, 0);
    var end = new Uint8Array(22);
    var ev = new DataView(end.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    return new Blob(parts.concat(central, [end]), {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    });
  }

  function binaDocx(data, state) {
    var meta = data.meta || {};
    var body = '';

    body += xmlTextPara('SKRIP PENGACARA MAJLIS', { style: 'Title' });
    body += xmlTextPara(meta.majlis || '', { align: 'center', bold: true, size: 30 });
    body += xmlTextPara(meta.institusi || '', { align: 'center', size: 24, color: '444444' });
    body += xmlTextPara((meta.tarikh || '') + ' · ' + (meta.tempat || ''), { align: 'center', size: 20, color: '666666' });
    body += xmlTextPara('Versi ' + (meta.versi || ''), { align: 'center', size: 18, color: '999999' });
    body += xmlTextPara('', {});
    body += xmlTextPara('SENARAI KANDUNGAN', { bold: true, size: 22, spacingBefore: 240, spacingAfter: 120 });
    data.segmen.forEach(function (s) {
      body += xmlTextPara((s.no === 'Pra' ? '' : s.no + '. ') + s.tajuk, { size: 20, spacingAfter: 40 });
    });

    data.segmen.forEach(function (s) {
      body += xmlTextPara(s.no === 'Pra' ? 'Pra-Majlis' : s.no + '. ' + s.tajuk, {
        style: 'Heading1', pageBreakBefore: true
      });
      body += xmlTextPara(s.masa12 + ' · ' + s.durasi + ' · ' + s.mc, {
        size: 18, color: '666666', spacingAfter: 160, borderBottom: 'CCCCCC'
      });
      blokItem(s, state).forEach(function (b) { body += docxBlok(b); });
    });

    var documentXml = XML_DECL +
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" ' +
      'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      '<w:body>' + body +
      '<w:sectPr>' +
      '<w:headerReference w:type="default" r:id="rId2"/>' +
      '<w:footerReference w:type="default" r:id="rId1"/>' +
      '<w:pgSz w:w="11906" w:h="16838"/>' +
      '<w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/>' +
      '<w:docGrid w:linePitch="360"/>' +
      '</w:sectPr></w:body></w:document>';

    var contentTypes = XML_DECL +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
      '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' +
      '<Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/>' +
      '<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>' +
      '<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>' +
      '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>' +
      '<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>' +
      '</Types>';

    var rels = XML_DECL +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
      '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>' +
      '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>' +
      '</Relationships>';

    var docRels = XML_DECL +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>' +
      '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/>' +
      '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
      '<Relationship Id="rId4" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/>' +
      '</Relationships>';

    var now = new Date().toISOString();
    var core = XML_DECL +
      '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" ' +
      'xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" ' +
      'xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">' +
      '<dc:title>' + xmlEsc(meta.tajuk || 'Skrip Pengacara Majlis') + '</dc:title>' +
      '<dc:subject>' + xmlEsc(meta.majlis || '') + '</dc:subject>' +
      '<dc:creator>KAFA Integrasi As-Syariff</dc:creator>' +
      '<cp:lastModifiedBy>KAFA Integrasi As-Syariff</cp:lastModifiedBy>' +
      '<dcterms:created xsi:type="dcterms:W3CDTF">' + now + '</dcterms:created>' +
      '<dcterms:modified xsi:type="dcterms:W3CDTF">' + now + '</dcterms:modified>' +
      '</cp:coreProperties>';

    var app = XML_DECL +
      '<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" ' +
      'xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes">' +
      '<Application>Sistem Pengacara Majlis HKM</Application>' +
      '<DocSecurity>0</DocSecurity><ScaleCrop>false</ScaleCrop>' +
      '<Company>KAFA Integrasi As-Syariff</Company>' +
      '<AppVersion>1.0</AppVersion></Properties>';

    return zipStor([
      { name: '[Content_Types].xml', data: contentTypes },
      { name: '_rels/.rels', data: rels },
      { name: 'word/document.xml', data: documentXml },
      { name: 'word/styles.xml', data: STYLES_XML },
      { name: 'word/settings.xml', data: SETTINGS_XML },
      { name: 'word/header1.xml', data: HEADER_XML },
      { name: 'word/footer1.xml', data: FOOTER_XML },
      { name: 'word/_rels/document.xml.rels', data: docRels },
      { name: 'docProps/core.xml', data: core },
      { name: 'docProps/app.xml', data: app }
    ]);
  }

  /* ======================================================================
     4. TXT dan Markdown
     ====================================================================== */

  function txtBlok(b) {
    switch (b.t) {
      case 'speech':
        var s = '';
        if (b.caption) s += '[' + b.caption + ']\n';
        (b.paras || []).forEach(function (p) {
          s += (b.mc !== 'NEUTRAL' ? b.mc + ': ' : '') + p + '\n\n';
        });
        return s.trim();
      case 'stage': return 'ARAHAN: ' + b.text;
      case 'slide': return 'SLAID: ' + b.text;
      case 'cue': return 'CUE: ' + b.text;
      case 'handoffnote': return 'PERALIHAN: ' + b.text;
      case 'h4': return '-- ' + b.text + ' --';
      case 'label': return '[' + b.text + ']';
      case 'quote': return (b.paras || []).map(function (q) { return '  ' + q; }).join('\n');
      case 'end': return '=== ' + b.text + ' ===';
      case 'list':
        return (b.items || []).map(function (item, i) {
          return (b.ordered ? ((b.start || 1) + i) + '. ' : '- ') + item;
        }).join('\n');
      case 'table':
        var rows = [];
        if ((b.header || []).length) rows.push(b.header.join(' | '));
        (b.rows || []).forEach(function (r) { rows.push(r.join(' | ')); });
        return rows.join('\n');
      case 'note': return 'NOTA: ' + b.text;
      case 'tr': return b.text;
      default: return b.text;
    }
  }

  function binaTxt(data, state) {
    var o = data.meta.majlis + '\n' + data.meta.tarikh + ', ' + data.meta.tempat + '\n\n';
    data.segmen.forEach(function (s) {
      o += '== ' + (s.no === 'Pra' ? '' : s.no + '. ') + s.tajuk + ' (' + s.masa12 + ') ==\n';
      blokItem(s, state).forEach(function (b) {
        var t = txtBlok(b);
        if (t) o += t + '\n\n';
      });
    });
    return o.trim() + '\n';
  }

  function mdTeks(s) {
    return String(s == null ? '' : s).replace(/\b(sahkan)\b/gi, '**$1**');
  }

  function mdSel(s) {
    return String(s == null ? '' : s).replace(/\|/g, '\\|');
  }

  function mdBlok(b) {
    switch (b.t) {
      case 'speech':
        var o = '';
        if (b.mc !== 'NEUTRAL') o += '**' + b.mc + '**' + (b.caption ? ' — *' + b.caption + '*' : '') + '\n\n';
        else if (b.caption) o += '*' + b.caption + '*\n\n';
        (b.paras || []).forEach(function (p) {
          o += '> ' + mdTeks(p) + '\n>\n';
        });
        return o.replace(/\n>$/, '').trim();
      case 'stage': return '> **ARAHAN:** ' + mdTeks(b.text);
      case 'slide': return '> **SLAID:** ' + mdTeks(b.text);
      case 'cue': return '> **CUE:** ' + mdTeks(b.text);
      case 'handoffnote': return '> **PERALIHAN:** ' + mdTeks(b.text);
      case 'h4': return '### ' + b.text;
      case 'label': return '**' + b.text + '**';
      case 'quote': return (b.paras || []).map(function (q) { return '> *' + q + '*'; }).join('\n>\n');
      case 'end': return '**=== ' + b.text + ' ===**';
      case 'list':
        return (b.items || []).map(function (item, i) {
          return (b.ordered ? ((b.start || 1) + i) + '. ' : '- ') + mdTeks(item);
        }).join('\n');
      case 'table':
        var head = b.header || [];
        var rows = b.rows || [];
        if (!head.length && rows.length) head = rows.shift();
        var md = '| ' + head.map(mdSel).join(' | ') + ' |\n';
        md += '| ' + head.map(function () { return '---'; }).join(' | ') + ' |\n';
        rows.forEach(function (r) {
          md += '| ' + r.map(mdSel).join(' | ') + ' |\n';
        });
        return md.trim();
      case 'note': return '> *Nota:* ' + mdTeks(b.text);
      case 'tr': return '*' + mdTeks(b.text) + '*';
      default: return mdTeks(b.text);
    }
  }

  function binaMd(data, state) {
    var o = '# ' + data.meta.tajuk + '\n\n';
    o += '**Majlis:** ' + data.meta.majlis + '  \n';
    o += '**Tarikh:** ' + data.meta.tarikh + '  \n';
    o += '**Tempat:** ' + data.meta.tempat + '  \n';
    o += '**Institusi:** ' + data.meta.institusi + '  \n';
    o += '**Versi:** ' + data.meta.versi + '\n\n---\n\n';

    data.segmen.forEach(function (s) {
      o += '## ' + (s.no === 'Pra' ? 'Pra-Majlis' : s.no + '. ' + s.tajuk) + '\n\n';
      o += '**Masa:** ' + s.masa12 + ' · **Durasi:** ' + s.durasi + ' · **MC:** ' + s.mc + '\n\n';
      blokItem(s, state).forEach(function (b) {
        var t = mdBlok(b);
        if (t) o += t + '\n\n';
      });
      o += '---\n\n';
    });
    return o.trim() + '\n';
  }

  /* ======================================================================
     5. Muat turun
     ====================================================================== */

  function namaFail(data, ext) {
    var versi = data.meta.versi ? '-v' + data.meta.versi : '';
    return 'skrip-pengacara-2026' + versi + '.' + ext;
  }

  function muatFail(blob, nama) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = nama;
    document.body.appendChild(a);
    a.click();
    a.remove();
    root.setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  function docx(data, state) {
    muatFail(binaDocx(data, state), namaFail(data, 'docx'));
  }

  function txt(data, state) {
    muatFail(new Blob([binaTxt(data, state)], { type: 'text/plain;charset=utf-8' }), namaFail(data, 'txt'));
  }

  function md(data, state) {
    muatFail(new Blob([binaMd(data, state)], { type: 'text/markdown;charset=utf-8' }), namaFail(data, 'md'));
  }

  function muat(format, data, state) {
    switch (format) {
      case 'docx': docx(data, state); break;
      case 'pdf': pdf(data, state); break;
      case 'md': md(data, state); break;
      case 'txt': txt(data, state); break;
      default: txt(data, state);
    }
  }

  SPM.eksport = {
    muat: muat,
    txt: txt,
    md: md,
    docx: docx,
    pdf: pdf,
    binaTxt: binaTxt,
    binaMd: binaMd,
    binaDocx: binaDocx,
    binaCetakHtml: binaCetakHtml
  };
})(window);
