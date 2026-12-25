/* =====================================================================
   ekspor.js · Unduhan instan di browser (tanpa server, tanpa pustaka luar)
   · ZIP (STORE + CRC32) → XLSX dengan gaya, sel gabung, logo, setelan cetak
   · PDF (Helvetica, WinAnsi, gambar JPEG) dengan tata letak raport
   · Pratinjau HTML raport (sumber tata letak yang sama)
   ===================================================================== */
var Ekspor = (function () {
  var enc = new TextEncoder();
  /* ---------------- ZIP */
  var CRC = (function () { var t = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u) { var c = 0xFFFFFFFF; for (var i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function gabung(parts) { var n = 0; parts.forEach(function (p) { n += p.length; }); var o = new Uint8Array(n), i = 0; parts.forEach(function (p) { o.set(p, i); i += p.length; }); return o; }
  function zip(files) {
    var parts = [], central = [], off = 0;
    files.forEach(function (f) {
      var nama = enc.encode(f.nama), data = typeof f.data === 'string' ? enc.encode(f.data) : f.data, crc = crc32(data);
      var h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true); h.setUint16(10, 0, true); h.setUint16(12, 0x21, true);
      h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, nama.length, true); h.setUint16(28, 0, true);
      parts.push(new Uint8Array(h.buffer), nama, data);
      var c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true); c.setUint16(12, 0, true); c.setUint16(14, 0x21, true);
      c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, nama.length, true); c.setUint32(42, off, true);
      central.push(new Uint8Array(c.buffer), nama);
      off += 30 + nama.length + data.length;
    });
    var cd = gabung(central), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cd.length, true); e.setUint32(16, off, true);
    return gabung(parts.concat([cd, new Uint8Array(e.buffer)]));
  }
  function b64(u8) { var s = '', i, CH = 0x8000; for (i = 0; i < u8.length; i += CH) s += String.fromCharCode.apply(null, u8.subarray(i, i + CH)); return btoa(s); }
  function dataUrlKeByte(u) { var s = atob(String(u).split(',')[1] || ''), o = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) o[i] = s.charCodeAt(i); return o; }
  function ukuranJpeg(b) {                                   // baca lebar/tinggi dari penanda SOF
    var i = 2; while (i < b.length) { if (b[i] !== 0xFF) { i++; continue; } var m = b[i + 1], len = (b[i + 2] << 8) | b[i + 3];
      if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) return { h: (b[i + 5] << 8) | b[i + 6], w: (b[i + 7] << 8) | b[i + 8], komp: b[i + 9] }; i += 2 + len; }
    return null;
  }

  /* ---------------- XLSX */
  function x(s) { return String(s === null || s === undefined ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function kol(c) { var s = ''; c++; while (c > 0) { var m = (c - 1) % 26; s = String.fromCharCode(65 + m) + s; c = Math.floor((c - 1) / 26); } return s; }
  function Gaya(nf) { this.nf = nf || 'Arial'; this.font = ['<font><sz val="10"/><name val="' + this.nf + '"/></font>']; this.fill = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>']; this.border = ['<border><left/><right/><top/><bottom/><diagonal/></border>']; this.xf = ['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>']; this.peta = {}; this.fPeta = {}; }
  Gaya.prototype.id = function (g) {
    if (!g) return 0; var k = JSON.stringify(g); if (this.peta[k] !== undefined) return this.peta[k];
    var f = '<font>' + (g.b ? '<b/>' : '') + (g.i ? '<i/>' : '') + (g.u ? '<u/>' : '') + '<sz val="' + (g.sz || 10) + '"/>' + (g.warna ? '<color rgb="FF' + g.warna + '"/>' : '') + '<name val="' + this.nf + '"/></font>';
    var fi = this.fPeta['f' + f]; if (fi === undefined) { fi = this.font.length; this.font.push(f); this.fPeta['f' + f] = fi; }
    var fl = 0; if (g.isi) { var fs = '<fill><patternFill patternType="solid"><fgColor rgb="FF' + g.isi + '"/><bgColor indexed="64"/></patternFill></fill>'; fl = this.fPeta['l' + fs]; if (fl === undefined) { fl = this.fill.length; this.fill.push(fs); this.fPeta['l' + fs] = fl; } }
    var bd = 0; if (g.garis) { var t = g.garis === true ? 'thin' : g.garis, bs = g.garis === 'bawahGanda' ? '<border><left/><right/><top/><bottom style="double"><color auto="1"/></bottom><diagonal/></border>' : '<border><left style="' + t + '"><color auto="1"/></left><right style="' + t + '"><color auto="1"/></right><top style="' + t + '"><color auto="1"/></top><bottom style="' + t + '"><color auto="1"/></bottom><diagonal/></border>';
      bd = this.fPeta['b' + bs]; if (bd === undefined) { bd = this.border.length; this.border.push(bs); this.fPeta['b' + bs] = bd; } }
    var al = '<alignment horizontal="' + ({ c: 'center', r: 'right', l: 'left', j: 'justify' }[g.al] || 'general') + '" vertical="' + (g.va === 't' ? 'top' : 'center') + '"' + (g.wrap ? ' wrapText="1"' : '') + '/>';
    var num = g.num === '0.00' ? 2 : g.num === '0' ? 1 : g.num === '@' ? 49 : 0;
    var id = this.xf.length; this.xf.push('<xf numFmtId="' + num + '" fontId="' + fi + '" fillId="' + fl + '" borderId="' + bd + '" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"' + (num ? ' applyNumberFormat="1"' : '') + '>' + al + '</xf>');
    this.peta[k] = id; return id;
  };
  Gaya.prototype.xml = function () { return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="' + this.font.length + '">' + this.font.join('') + '</fonts><fills count="' + this.fill.length + '">' + this.fill.join('') + '</fills><borders count="' + this.border.length + '">' + this.border.join('') + '</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="' + this.xf.length + '">' + this.xf.join('') + '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'; };
  function Lembar(nama) { this.nama = nama; this.sel = {}; this.tinggi = {}; this.gab = []; this.lebar = []; this.gbr = []; this.cetak = { orientasi: 'portrait', kertas: 9 }; this.maks = 0; this.beku = null; }
  Lembar.prototype.set = function (r, c, v, g) { (this.sel[r] = this.sel[r] || {})[c] = { v: v, g: g }; if (r > this.maks) this.maks = r; return this; };
  Lembar.prototype.kotak = function (r0, c0, r1, c1, v, g) { for (var r = r0; r <= r1; r++) for (var c = c0; c <= c1; c++) this.set(r, c, r === r0 && c === c0 ? v : null, g); if (r1 > r0 || c1 > c0) this.gab.push(kol(c0) + (r0 + 1) + ':' + kol(c1) + (r1 + 1)); return this; };
  function buatXLSX(lembar, fontNama) {
    var gy = new Gaya(fontNama), files = [], media = [], idMedia = {}, ct = [];
    lembar.forEach(function (ws, si) {
      var rows = [];
      for (var r = 0; r <= ws.maks; r++) {
        var row = ws.sel[r], ht = ws.tinggi[r];
        if (!row && !ht) continue;
        var cells = '';
        Object.keys(row || {}).map(Number).sort(function (a, b) { return a - b; }).forEach(function (c) {
          var s = row[c], ref = kol(c) + (r + 1), st = gy.id(s.g);
          if (s.v === null || s.v === undefined || s.v === '') cells += '<c r="' + ref + '" s="' + st + '"/>';
          else if (typeof s.v === 'number' && isFinite(s.v)) cells += '<c r="' + ref + '" s="' + st + '"><v>' + s.v + '</v></c>';
          else cells += '<c r="' + ref + '" s="' + st + '" t="inlineStr"><is><t xml:space="preserve">' + x(s.v) + '</t></is></c>';
        });
        rows.push('<row r="' + (r + 1) + '"' + (ht ? ' ht="' + ht + '" customHeight="1"' : '') + '>' + cells + '</row>');
      }
      var punyaGbr = ws.gbr.length > 0;
      var xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>' +
        '<sheetViews><sheetView workbookViewId="0"' + (ws.tanpaGrid ? ' showGridLines="0"' : '') + (si === 0 ? ' tabSelected="1"' : '') + '>' + (ws.beku ? '<pane xSplit="' + ws.beku[1] + '" ySplit="' + ws.beku[0] + '" topLeftCell="' + kol(ws.beku[1]) + (ws.beku[0] + 1) + '" activePane="bottomRight" state="frozen"/>' : '') + '</sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/>' +
        (ws.lebar.length ? '<cols>' + ws.lebar.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('') + '</cols>' : '') +
        '<sheetData>' + rows.join('') + '</sheetData>' + (ws.gab.length ? '<mergeCells count="' + ws.gab.length + '">' + ws.gab.map(function (g) { return '<mergeCell ref="' + g + '"/>'; }).join('') + '</mergeCells>' : '') +
        (ws.validasi && ws.validasi.length ? '<dataValidations count="' + ws.validasi.length + '">' + ws.validasi.map(function (v) { return '<dataValidation type="decimal" operator="between" allowBlank="1" showErrorMessage="1" errorStyle="stop" errorTitle="' + x(v.judul || '') + '" error="' + x(v.pesan || '') + '" sqref="' + v.ref + '"><formula1>' + v.min + '</formula1><formula2>' + v.maks + '</formula2></dataValidation>'; }).join('') + '</dataValidations>' : '') +
        '<printOptions horizontalCentered="1"/><pageMargins left="0.5" right="0.5" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="' + ws.cetak.kertas + '" orientation="' + ws.cetak.orientasi + '" fitToWidth="1" fitToHeight="' + (ws.cetak.halTinggi || 0) + '"/>' + (punyaGbr ? '<drawing r:id="rId1"/>' : '') + '</worksheet>';
      files.push({ nama: 'xl/worksheets/sheet' + (si + 1) + '.xml', data: xml });
      ct.push('<Override PartName="/xl/worksheets/sheet' + (si + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>');
      if (punyaGbr) {
        var rel = '', anc = '';
        ws.gbr.forEach(function (g, gi) {
          if (idMedia[g.src] === undefined) { idMedia[g.src] = media.length + 1; media.push(dataUrlKeByte(g.src)); }
          rel += '<Relationship Id="rId' + (gi + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image' + idMedia[g.src] + '.jpeg"/>';
          var cx = Math.round(g.w * 12700), cy = Math.round(g.h * 12700);
          anc += '<xdr:oneCellAnchor><xdr:from><xdr:col>' + g.c + '</xdr:col><xdr:colOff>' + Math.round((g.dx || 0) * 12700) + '</xdr:colOff><xdr:row>' + g.r + '</xdr:row><xdr:rowOff>' + Math.round((g.dy || 0) * 12700) + '</xdr:rowOff></xdr:from><xdr:ext cx="' + cx + '" cy="' + cy + '"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="' + (gi + 2) + '" name="Logo ' + (gi + 1) + '"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rId' + (gi + 1) + '"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor>';
        });
        files.push({ nama: 'xl/drawings/drawing' + (si + 1) + '.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' + anc + '</xdr:wsDr>' });
        files.push({ nama: 'xl/drawings/_rels/drawing' + (si + 1) + '.xml.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + rel + '</Relationships>' });
        files.push({ nama: 'xl/worksheets/_rels/sheet' + (si + 1) + '.xml.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing' + (si + 1) + '.xml"/></Relationships>' });
        ct.push('<Override PartName="/xl/drawings/drawing' + (si + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>');
      }
    });
    media.forEach(function (m, i) { files.push({ nama: 'xl/media/image' + (i + 1) + '.jpeg', data: m }); });
    var pakai = {}, namaAman = lembar.map(function (ws) { var n = String(ws.nama).replace(/[\[\]:*?\/\\]/g, ' ').trim().slice(0, 28) || 'Sheet', b = n, i = 2; while (pakai[n.toLowerCase()]) n = b.slice(0, 25) + ' (' + (i++) + ')'; pakai[n.toLowerCase()] = 1; return n; });
    files.push({ nama: 'xl/workbook.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets>' + namaAman.map(function (n, i) { return '<sheet name="' + x(n) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets></workbook>' });
    files.push({ nama: 'xl/_rels/workbook.xml.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + lembar.map(function (w, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') + '<Relationship Id="rId' + (lembar.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' });
    files.push({ nama: 'xl/styles.xml', data: gy.xml() });
    files.push({ nama: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' });
    files.unshift({ nama: '[Content_Types].xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + ct.join('') + '</Types>' });
    return zip(files);
  }

  /* ---------------- PDF */
  /* Times New Roman (Times-Roman/Bold/BoldItalic, font bawaan PDF; lebar glif identik) */
  var W_REG = [250, 333, 408, 500, 500, 833, 778, 180, 333, 333, 500, 564, 250, 333, 250, 278, 500, 500, 500, 500, 500, 500, 500, 500, 500, 500, 278, 278, 564, 564, 564, 444, 921, 722, 667, 667, 722, 611, 556, 722, 722, 333, 389, 722, 611, 889, 722, 722, 556, 722, 667, 556, 611, 722, 722, 944, 722, 722, 611, 333, 278, 333, 469, 500, 333, 444, 500, 444, 500, 444, 333, 500, 500, 278, 278, 500, 278, 778, 500, 500, 500, 500, 333, 389, 278, 500, 500, 722, 500, 500, 444, 480, 200, 480, 541];
  var W_BOLD = [250, 333, 555, 500, 500, 1000, 833, 278, 333, 333, 500, 570, 250, 333, 250, 278, 500, 500, 500, 500, 500, 500, 500, 500, 500, 500, 333, 333, 570, 570, 570, 500, 930, 722, 667, 722, 722, 667, 611, 778, 778, 389, 500, 778, 667, 944, 722, 778, 611, 778, 722, 556, 667, 722, 722, 1000, 722, 722, 667, 333, 278, 333, 581, 500, 333, 500, 556, 444, 556, 444, 333, 500, 556, 278, 333, 556, 278, 833, 556, 500, 556, 556, 444, 389, 333, 556, 500, 722, 500, 500, 444, 394, 220, 394, 520];
  var W_BI = [250, 389, 555, 500, 500, 833, 778, 278, 333, 333, 500, 570, 250, 333, 250, 278, 500, 500, 500, 500, 500, 500, 500, 500, 500, 500, 333, 333, 570, 570, 570, 500, 832, 667, 667, 667, 722, 667, 667, 722, 778, 389, 500, 667, 611, 889, 722, 722, 611, 722, 667, 556, 611, 722, 667, 889, 667, 611, 611, 333, 278, 333, 570, 500, 333, 500, 500, 444, 500, 444, 333, 500, 556, 278, 278, 500, 278, 778, 556, 500, 500, 500, 389, 389, 278, 556, 444, 667, 500, 444, 389, 348, 220, 348, 570];
  /* Helvetica-Bold (pengganti Arial Black untuk nama siswa di sampul) */
  var W_HB = [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584];
  /* Helvetica (pengganti Arial untuk raport STS) */
  var W_H = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
  function rgb(h) { return String(h).replace('#', '').match(/\w\w/g).map(function (v) { return (parseInt(v, 16) / 255).toFixed(3); }).join(' '); }
  var WIN = { 8211: 150, 8212: 151, 8216: 145, 8217: 146, 8220: 147, 8221: 148, 8226: 149, 8230: 133, 8364: 128 };
  function winAnsi(s) { var o = ''; for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); if (c === 9 || c === 10 || c === 13) c = 32; o += String.fromCharCode(c < 256 ? c : WIN[c] || 63); } return o; }
  function PDF(w, h) { this.w = w; this.h = h; this.hal = []; this.cur = null; this.img = []; this.imgId = {}; }
  PDF.prototype = {
    halaman: function () { this.cur = []; this.hal.push(this.cur); return this.hal.length - 1; },
    lebar: function (s, sz, b) { var t = winAnsi(String(s)), w = 0, tb = b === 'hb' ? W_HB : b === 'h' ? W_H : b === 'bi' ? W_BI : b ? W_BOLD : W_REG; for (var i = 0; i < t.length; i++) { var c = t.charCodeAt(i); w += c >= 32 && c <= 126 ? tb[c - 32] : 556; } return w * sz / 1000; },
    bungkus: function (s, sz, b, maks) {
      var self = this, out = []; String(s === null || s === undefined ? '' : s).split(/\n/).forEach(function (par) {
        var kata = par.split(/\s+/).filter(Boolean), baris = '';
        if (!kata.length) { out.push(''); return; }
        kata.forEach(function (k) {
          while (self.lebar(k, sz, b) > maks) { var n = k.length; while (n > 1 && self.lebar(k.slice(0, n), sz, b) > maks) n--; if (baris) { out.push(baris); baris = ''; } out.push(k.slice(0, n)); k = k.slice(n); }
          var c = baris ? baris + ' ' + k : k; if (self.lebar(c, sz, b) <= maks) baris = c; else { out.push(baris); baris = k; }
        });
        if (baris) out.push(baris);
      });
      return out.length ? out : [''];
    },
    /* seperti bungkus, tetapi tiap baris tahu apakah ia baris terakhir paragrafnya (untuk rata kanan-kiri) */
    paragraf: function (s, sz, b, maks) {
      var self = this, out = [];
      String(s === null || s === undefined ? '' : s).split(/\n/).forEach(function (par) { var bs = self.bungkus(par, sz, b, maks); bs.forEach(function (t, i) { out.push({ t: t, akhir: i === bs.length - 1 }); }); });
      return out.length ? out : [{ t: '', akhir: true }];
    },
    teks: function (x, y, s, o) {
      o = o || {}; var sz = o.sz || 10, t = winAnsi(String(s === null || s === undefined ? '' : s)), lw = this.lebar(s, sz, o.b);
      if (o.al === 'c') x = x - lw / 2; else if (o.al === 'r') x = x - lw;
      var wr = o.w ? '1 1 1' : o.warna ? rgb(o.warna) : '';
      if (o.tebal) wr = wr || '0 0 0';                              // tebal ekstra: isi + garis tepi (mirip Arial Black)
      var sp = (t.match(/ /g) || []).length, tw = o.jw && sp && lw < o.jw ? (o.jw - lw) / sp : 0;   // rata kanan-kiri: jarak antarkata (Tw)
      this.cur.push((wr || tw ? 'q ' : '') + (wr ? wr + ' rg ' + (o.tebal ? wr + ' RG ' + o.tebal + ' w 2 Tr ' : '') : '') + 'BT /' + (o.b === 'hb' ? 'F4' : o.b === 'h' ? 'F5' : o.b === 'bi' ? 'F3' : o.b ? 'F2' : 'F1') + ' ' + sz + ' Tf ' + (tw ? tw.toFixed(3) + ' Tw ' : '') + x.toFixed(2) + ' ' + (this.h - y).toFixed(2) + ' Td (' + t.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)') + ') Tj ET' + (wr || tw ? ' Q' : ''));
      if (o.u) this.garis(x, y + 1.6, x + lw, y + 1.6, 0.6);
      if (o.cor) this.garis(x, y - sz * 0.3, x + lw, y - sz * 0.3, 0.7);
      return tw ? o.jw : lw;
    },
    garis: function (x1, y1, x2, y2, lw, warna) { this.cur.push((warna ? 'q ' + rgb(warna) + ' RG ' : '') + (lw || 0.6) + ' w ' + x1.toFixed(2) + ' ' + (this.h - y1).toFixed(2) + ' m ' + x2.toFixed(2) + ' ' + (this.h - y2).toFixed(2) + ' l S' + (warna ? ' Q' : '')); },
    kotak: function (x, y, w, h, o) {
      o = o || {}; var p = x.toFixed(2) + ' ' + (this.h - y - h).toFixed(2) + ' ' + w.toFixed(2) + ' ' + h.toFixed(2) + ' re ';
      if (o.isi) { var c = o.isi.match(/\w\w/g).map(function (v) { return (parseInt(v, 16) / 255).toFixed(3); }).join(' '); this.cur.push('q ' + c + ' rg ' + p + 'f Q'); }
      if (o.garis !== false) this.cur.push((o.warna ? 'q ' + rgb(o.warna) + ' RG ' : '') + (o.lw || 0.6) + ' w ' + p + 'S' + (o.warna ? ' Q' : ''));
    },
    gambar: function (dataUrl, x, y, w, h) {
      if (!dataUrl) return; var id = this.imgId[dataUrl];
      if (id === undefined) { var b = dataUrlKeByte(dataUrl), u = ukuranJpeg(b); if (!u) return; id = this.img.length; this.img.push({ b: b, w: u.w, h: u.h, komp: u.komp }); this.imgId[dataUrl] = id; }
      var im = this.img[id], sk = Math.min(w / im.w, h / im.h), dw = im.w * sk, dh = im.h * sk;
      this.cur.push('q ' + dw.toFixed(2) + ' 0 0 ' + dh.toFixed(2) + ' ' + (x + (w - dw) / 2).toFixed(2) + ' ' + (this.h - y - (h + dh) / 2).toFixed(2) + ' cm /Im' + id + ' Do Q');
    },
    selesai: function () {
      var objs = [], tambah = function (s) { objs.push(s); return objs.length; };
      var katalog = tambah(''), halaman = tambah(''), f1 = tambah('<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman /Encoding /WinAnsiEncoding >>'), f2 = tambah('<< /Type /Font /Subtype /Type1 /BaseFont /Times-Bold /Encoding /WinAnsiEncoding >>'), f3 = tambah('<< /Type /Font /Subtype /Type1 /BaseFont /Times-BoldItalic /Encoding /WinAnsiEncoding >>'), f4 = tambah('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'), f5 = tambah('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
      var imgRef = this.img.map(function (im) { return tambah({ dict: '<< /Type /XObject /Subtype /Image /Width ' + im.w + ' /Height ' + im.h + ' /ColorSpace /' + (im.komp === 1 ? 'DeviceGray' : im.komp === 4 ? 'DeviceCMYK' : 'DeviceRGB') + ' /BitsPerComponent 8 /Filter /DCTDecode /Length ' + im.b.length + ' >>', bin: im.b }); });
      var res = '<< /Font << /F1 ' + f1 + ' 0 R /F2 ' + f2 + ' 0 R /F3 ' + f3 + ' 0 R /F4 ' + f4 + ' 0 R /F5 ' + f5 + ' 0 R >>' + (imgRef.length ? ' /XObject << ' + imgRef.map(function (r, i) { return '/Im' + i + ' ' + r + ' 0 R'; }).join(' ') + ' >>' : '') + ' >>', self = this;
      var kids = this.hal.map(function (h) { var isi = h.join('\n'), c = tambah({ dict: '<< /Length ' + isi.length + ' >>', str: isi }); return tambah('<< /Type /Page /Parent ' + halaman + ' 0 R /MediaBox [0 0 ' + self.w.toFixed(2) + ' ' + self.h.toFixed(2) + '] /Resources ' + res + ' /Contents ' + c + ' 0 R >>'); });
      objs[katalog - 1] = '<< /Type /Catalog /Pages ' + halaman + ' 0 R >>';
      objs[halaman - 1] = '<< /Type /Pages /Kids [' + kids.map(function (k) { return k + ' 0 R'; }).join(' ') + '] /Count ' + kids.length + ' >>';
      var bag = [], pos = 0, off = [], tulis = function (s) { var u = typeof s === 'string' ? keLatin(s) : s; bag.push(u); pos += u.length; };
      function keLatin(s) { var u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i) & 0xFF; return u; }
      tulis('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
      objs.forEach(function (o, i) {
        off.push(pos); tulis((i + 1) + ' 0 obj\n');
        if (typeof o === 'string') tulis(o + '\nendobj\n');
        else { tulis(o.dict + '\nstream\n'); tulis(o.bin || o.str); tulis('\nendstream\nendobj\n'); }
      });
      var xref = pos; tulis('xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + off.map(function (o) { return ('0000000000' + o).slice(-10) + ' 00000 n \n'; }).join(''));
      tulis('trailer\n<< /Size ' + (objs.length + 1) + ' /Root ' + katalog + ' 0 R /Info << /Producer (E-Raport SMK) /Title (Raport) >> >>\nstartxref\n' + xref + '\n%%EOF');
      return gabung(bag);
    }
  };

  /* Kertas SVG: API sama dengan PDF, dipakai untuk pratinjau dan cetak raport agar hasilnya identik dengan PDF.
     Lebar setiap baris dikunci (textLength) ke ukuran huruf PDF, jadi teks tidak pernah keluar dari sel walau font perangkat berbeda. */
  var FONT_SVG = {
    '': ['Times New Roman, Times, Liberation Serif, serif', 400, 'normal'], b: ['Times New Roman, Times, Liberation Serif, serif', 700, 'normal'],
    bi: ['Times New Roman, Times, Liberation Serif, serif', 700, 'italic'], hb: ['Arial, Helvetica, Liberation Sans, sans-serif', 700, 'normal'], h: ['Arial, Helvetica, Liberation Sans, sans-serif', 400, 'normal']
  };
  function xs(s) { return String(s === null || s === undefined ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function n2(v) { return (Math.round(v * 100) / 100).toString(); }
  function SVGDok(w, h) { this.w = w; this.h = h; this.hal = []; this.cur = null; }
  SVGDok.prototype = {
    halaman: PDF.prototype.halaman, lebar: PDF.prototype.lebar, bungkus: PDF.prototype.bungkus, paragraf: PDF.prototype.paragraf,
    teks: function (x, y, s, o) {
      o = o || {}; var sz = o.sz || 10, str = String(s === null || s === undefined ? '' : s).replace(/[\t\r\n]/g, ' '), lw = this.lebar(str, sz, o.b);
      if (o.al === 'c') x = x - lw / 2; else if (o.al === 'r') x = x - lw;
      var f = FONT_SVG[o.b === true ? 'b' : o.b || ''] || FONT_SVG[''], isi = o.w ? '#fff' : o.warna ? '#' + o.warna : '#000';
      var atr = ' font-family="' + f[0] + '" font-size="' + sz + '"' + (f[1] !== 400 ? ' font-weight="' + f[1] + '"' : '') + (f[2] !== 'normal' ? ' font-style="' + f[2] + '"' : '') + ' fill="' + isi + '"' + (o.tebal ? ' stroke="' + isi + '" stroke-width="' + o.tebal + '"' : '');
      var kata = str.split(' '), sp = kata.length - 1, lebarAkhir = lw;
      if (o.jw && sp > 0 && lw < o.jw) {                         /* rata kanan-kiri: tiap kata ditempatkan seperti di PDF */
        var tambah = (o.jw - lw) / sp, ws = this.lebar(' ', sz, o.b), px = x, self = this;
        this.cur.push('<text y="' + n2(y) + '"' + atr + '>' + kata.map(function (k) {
          var lk = self.lebar(k, sz, o.b), t = k ? '<tspan x="' + n2(px) + '" textLength="' + n2(lk) + '" lengthAdjust="spacingAndGlyphs">' + xs(k) + '</tspan>' : ''; px += lk + ws + tambah; return t;
        }).join('') + '</text>');
        lebarAkhir = o.jw;
      } else if (str.trim()) {
        this.cur.push('<text x="' + n2(x) + '" y="' + n2(y) + '"' + atr + ' textLength="' + n2(lw) + '" lengthAdjust="spacingAndGlyphs" xml:space="preserve">' + xs(str) + '</text>');
      }
      if (o.u) this.garis(x, y + 1.6, x + lw, y + 1.6, 0.6);
      if (o.cor) this.garis(x, y - sz * 0.3, x + lw, y - sz * 0.3, 0.7);
      return lebarAkhir;
    },
    garis: function (x1, y1, x2, y2, lw, warna) { this.cur.push('<line x1="' + n2(x1) + '" y1="' + n2(y1) + '" x2="' + n2(x2) + '" y2="' + n2(y2) + '" stroke="' + (warna ? '#' + warna : '#000') + '" stroke-width="' + (lw || 0.6) + '"/>'); },
    kotak: function (x, y, w, h, o) {
      o = o || {}; var g = o.garis !== false;
      this.cur.push('<rect x="' + n2(x) + '" y="' + n2(y) + '" width="' + n2(w) + '" height="' + n2(h) + '" fill="' + (o.isi ? '#' + o.isi : 'none') + '"' + (g ? ' stroke="' + (o.warna ? '#' + o.warna : '#000') + '" stroke-width="' + (o.lw || 0.6) + '"' : '') + '/>');
    },
    gambar: function (dataUrl, x, y, w, h) { if (dataUrl) this.cur.push('<image href="' + xs(dataUrl) + '" x="' + n2(x) + '" y="' + n2(y) + '" width="' + n2(w) + '" height="' + n2(h) + '" preserveAspectRatio="xMidYMid meet"/>'); },
    selesai: function () {
      var w = n2(this.w), h = n2(this.h);
      return this.hal.map(function (isi) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="xMidYMin meet" role="img" aria-label="Halaman raport"><rect width="' + w + '" height="' + h + '" fill="#fff"/>' + isi.join('') + '</svg>'; });
    }
  };

  /* ---------------- data raport bersama */
  function tanggal(kop) { var d = kop.tglRaport ? new Date(kop.tglRaport + 'T00:00:00') : new Date(); return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }); }
  function kapital(t) { return String(t === null || t === undefined ? '' : t).toUpperCase(); }
  function identitas(d, s) {
    return { kiri: [['Nama Siswa', kapital(s.nama), true], ['Nomor Induk', s.nis || '-', true], ['Kompetensi', kapital(s.keahlian), true], ['Kelas', s.kelas, true]],
      kanan: [['Fase', s.fase, true], ['Semester', s.semester + ' ( ' + s.semesterLabel + ' )', true], ['Tahun Pelajaran', s.tahun, true]] };
  }
  /* Baris kontak kop: "Telp. 021. 54211832  - Email : smk_midi@yahoo.com" (tanpa website, tanpa NPSN) */
  function kontak(k) { var em = k.email || k.web; return [k.telp ? 'Telp. ' + k.telp : '', em ? 'Email : ' + em : ''].filter(Boolean).join('  - '); }
  function subjudul(k, s) { var t = String(k.subjudul || ''); return /ganjil|genap/i.test(t) ? t : (t + ' ' + kapital(s.semesterLabel)).trim(); }
  function sekolahTtd(k) { return 'SMKS ' + String(k.sekolah || '').replace(/^SMKS?\s+/i, '').toLowerCase().replace(/(^|\s)\S/g, function (c) { return c.toUpperCase(); }); }
  var ANGKA_KLS = { X: ['10', 'Sepuluh'], XI: ['11', 'Sebelas'], XII: ['12', 'Dua Belas'] }, KLS_NAIK = { X: 'XI', XI: 'XII' };
  /* Data raport yang sama untuk pratinjau, PDF, dan Excel */
  function olah(d, s) {
    var no = 0, kel = s.kelompok.map(function (g) {
      var m = /^([A-Z]\.)\s*(.*)$/.exec(g.nama) || ['', '', g.nama];
      return { huruf: m[1], judul: kapital(m[2]), mapel: g.mapel.map(function (x) { no++; return { no: no, nama: x.nama, na: x.na === null || x.na === undefined ? '-' : x.na, capaian: x.capaian || '-' }; }) };
    });
    var min3 = function (a, f) { var o = a.map(f); while (o.length < 3) o.push(['-', '-', '-']); return o; };
    var kep = null;
    if (d.genap) {
      var t = s.tingkat, naik = KLS_NAIK[t], pil = /^(naik|lulus)\b/i.test(s.keputusan || '') ? 0 : /^(tinggal|tidak)/i.test(s.keputusan || '') ? 1 : -1;
      kep = { pil: pil, teks: t === 'XII' ? 'Berdasarkan Pencapaian Kompetensi Pada Semester ke - 1 sampai Semester ke - 6, Peserta Didik Dinyatakan :' : 'Berdasarkan Pencapaian Kompetensi Pada Semester ke -1 dan ke-2, Peserta didik Dinyatakan :', opsi: naik ? [['Naik Ke Kelas', ': ' + ANGKA_KLS[naik][0] + ' ( ' + ANGKA_KLS[naik][1] + ' )'], ['Tinggal di Kelas', ': ' + ANGKA_KLS[t][0] + ' ( ' + ANGKA_KLS[t][1] + ' )']] : [['Lulus', ''], ['Tidak Lulus', '']] };
    }
    var ab = function (n) { return n ? String(n) : '-'; };
    return { kel: kel, jumlah: s.jumlah === null || s.jumlah === undefined ? '-' : s.jumlah,
      ekskul: min3(s.ekskul, function (x) { return [kapital(x.nama), kapital(x.predikat), '-']; }),
      prestasi: min3(s.prestasi, function (x) { return [kapital(x.jenis), kapital(x.ket || '-'), '-']; }),
      absen: [['1.', 'Sakit', ab(s.absen.sakit)], ['2.', 'Izin', ab(s.absen.izin)], ['3.', 'Tanpa Keterangan', ab(s.absen.alpa)]],
      catatan: s.catatan || '-', kep: kep, kota: d.kop.kota, tgl: tanggal(d.kop), waliNama: d.wali.nama || '', kepsek: d.kop.kepsek, sekolahTtd: sekolahTtd(d.kop) };
  }

  /* ---------------- PRATINJAU HTML (meniru tata letak PDF referensi sekolah) */
  function raportHTML(d, s) {
    var k = d.kop, e = esc, id = identitas(d, s), o = olah(d, s);
    var idHtml = '<table class="rp-id"><tbody>' + [0, 1, 2, 3].map(function (i) { var a = id.kiri[i], b = id.kanan[i]; return '<tr><td class="l">' + e(a[0]) + '</td><td class="k">:</td><td class="v">' + e(a[1]) + '</td>' + (b ? '<td class="l2">' + e(b[0]) + '</td><td class="k">:</td><td class="v">' + e(b[1]) + '</td>' : '<td colspan="3"></td>') + '</tr>'; }).join('') + '</tbody></table>';
    var tbl = '<table class="rp-t"><colgroup><col style="width:4.4%"><col style="width:36.2%"><col style="width:13%"><col></colgroup><thead><tr><th>No.</th><th>MATA PELAJARAN</th><th>NILAI AKHIR</th><th>CAPAIAN KOMPETENSI</th></tr></thead><tbody>' +
      o.kel.map(function (g) { return '<tr class="g"><td class="c">' + e(g.huruf) + '</td><td colspan="3">' + e(g.judul) + '</td></tr>' + g.mapel.map(function (m) { return '<tr><td class="c">' + m.no + '</td><td>' + e(m.nama) + '</td><td class="c">' + e(m.na) + '</td><td class="cp">' + e(m.capaian) + '</td></tr>'; }).join(''); }).join('') +
      '<tr class="jml"><td colspan="2">JUMLAH</td><td>' + e(o.jumlah) + '</td><td></td></tr>' +
      (k.tampilPeringkat && s.peringkat ? '<tr class="jml"><td colspan="2">PERINGKAT</td><td>' + s.peringkat + '</td><td style="text-align:left">dari ' + s.jumlahSiswa + ' siswa</td></tr>' : '') + '</tbody></table>';
    var kecil = function (judul, kolom, baris) { return '<div class="rp-sub">' + judul + '</div><table class="rp-k"><colgroup><col style="width:4.4%"><col style="width:49%"><col></colgroup><thead><tr>' + kolom.map(function (c) { return '<th>' + c + '</th>'; }).join('') + '</tr></thead><tbody>' + baris.map(function (b, i) { return '<tr><td>' + (i + 1) + '</td><td>' + e(b[0]) + '</td><td>' + e(b[1]) + '</td></tr>'; }).join('') + '</tbody></table>'; };
    var ab = '<div class="rp-sub">KETIDAK HADIRAN</div><table class="rp-k rp-ab"><thead><tr><th>No.</th><th>ABSENSI</th><th>JUMLAH</th></tr></thead><tbody>' + o.absen.map(function (b) { return '<tr><td>' + b[0] + '</td><td class="kr">' + b[1] + '</td><td>' + b[2] + '</td></tr>'; }).join('') + '</tbody></table>';
    var cat = '<div class="rp-sub">CATATAN WALI KELAS</div><div class="rp-cat">' + e(o.catatan) + '</div>';
    var tgl = '<div class="rp-tgl"><span>Diberikan di</span><span>: ' + e(o.kota) + '</span><span>Pada Tanggal</span><span>: ' + e(o.tgl) + '</span></div>';
    var kepH = '';
    if (o.kep) kepH = '<div class="rp-kep"><div class="h">KEPUTUSAN RAPAT DEWAN GURU</div><div class="b">' + e(o.kep.teks) + '</div>' + o.kep.opsi.map(function (p, i) { return '<div class="o' + (o.kep.pil >= 0 && o.kep.pil !== i ? ' coret' : '') + '"><span>' + e(p[0]) + '</span><span>' + e(p[1]) + '</span></div>'; }).join('') + '</div>';
    var ttd = '<div class="rp-ttd' + (o.kep ? ' dgn-kep' : '') + '"><div><b>Orang Tua /Wali</b><div class="nm">..............................</div></div>' + kepH + '<div><b>Wali Kelas</b><div class="nm"><u>' + e(o.waliNama || '..............................') + '</u></div></div></div>' +
      '<div class="rp-kepsek">Kepala Sekolah<br>' + e(o.sekolahTtd) + '<div class="nm"><u>' + e(o.kepsek) + '</u></div></div>';
    return '<div class="kertas rp">' + (k.watermark ? '<div class="rp-wm"><img src="' + k.watermark + '" alt=""></div>' : '') + '<div class="rp-kop">' + (k.logoKiri ? '<img src="' + k.logoKiri + '" alt="">' : '<span></span>') + '<div><div class="y">' + e(k.yayasan) + '</div><div class="s">' + e(k.sekolah) + '</div><div class="a">' + e(k.alamat) + '</div><div class="a t">' + e(kontak(k)) + '</div></div>' + (k.logoKanan ? '<img src="' + k.logoKanan + '" alt="">' : '<span></span>') + '</div>' +
      '<div class="rp-jdl"><b>' + e(k.judul) + '</b><b>' + e(subjudul(k, s)) + '</b></div>' + idHtml + tbl +
      kecil('EKSTRA KURIKULER', ['No', 'NAMA EKSTRAKULIKULER', 'PREDIKAT'], o.ekskul) + kecil('PRESTASI', ['No', 'BIDANG PRESTASI', 'KETERANGAN'], o.prestasi) + ab + cat + tgl + ttd + '</div>';
  }

  /* ---------------- SAMPUL (cover) RAPORT, F4 215 x 330 mm, mengikuti contoh sampul Kurikulum Merdeka */
  var SAMPUL = { navy: '1D3A8A', teks: '0E1729', judulId: '1D293B', garisBaris: 'CBD5E1' };
  function barisSampul(d, s) {
    var kh = d.keahlian || {};
    return [['Nama Peserta Didik', kapital(s.nama), true], ['Nomor Induk Siswa', s.nis || '-'], ['Bidang Keahlian', kh.bidang || '-'], ['Program Keahlian', kh.program || '-'], ['Konsentrasi Keahlian', kh.konsentrasi || '-']];
  }
  function baris(t) { return String(t === null || t === undefined ? '' : t).split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function sampulPDF(d, daftar) {
    var W = 609.45, H = 935.43, cx = W / 2, pdf = new PDF(W, H), sp = d.sampul || {}, C = SAMPUL;
    var TX = 93, TW = 423;                                         // kotak identitas & garis bawah
    daftar.forEach(function (s) {
      pdf.halaman();
      /* bingkai garis ganda */
      pdf.kotak(50.8, 50.8, W - 101.6, H - 101.6 + 0.4, { lw: 0.7, warna: C.navy });
      pdf.kotak(52.9, 52.9, W - 105.8, H - 105.8 + 0.4, { lw: 1.2, warna: C.navy });
      if (sp.logo) pdf.gambar(sp.logo, cx - 61, 77, 122, 122);
      pdf.teks(cx, 233, 'LAPORAN HASIL BELAJAR', { sz: 21, b: true, al: 'c', warna: C.teks });
      pdf.teks(cx, 260, 'PESERTA DIDIK', { sz: 21, b: true, al: 'c', warna: C.teks });
      pdf.teks(cx, 290.5, 'SEKOLAH MENENGAH KEJURUAN (SMK)', { sz: 15.5, b: true, al: 'c', warna: C.navy });
      pdf.teks(cx, 308, 'KURIKULUM MERDEKA', { sz: 15.5, b: true, al: 'c', warna: C.navy });
      pdf.garis(cx - 91.5, 334.2, cx + 91.5, 334.2, 1.8, C.navy);
      pdf.teks(cx, 378.5, 'IDENTITAS PESERTA DIDIK', { sz: 12, b: true, al: 'c', warna: C.judulId });
      /* tabel identitas */
      var y0 = 393, rh = 39.4, rows = barisSampul(d, s);
      rows.forEach(function (r, i) {
        var y = y0 + i * rh, by = y + 23.6;
        if (i) pdf.garis(TX, y, TX + TW, y, 0.6, C.garisBaris);
        pdf.teks(108, by, r[0], { sz: 11.5, b: true, warna: C.teks }); pdf.teks(249, by, ':', { sz: 11.5, b: true, warna: C.teks });
        var maks = TX + TW - 265 - 10;
        if (r[2]) {                                                 // nama: huruf tebal tanpa kait, mengecil lalu dua baris bila panjang
          var sz = 15; while (sz > 11 && pdf.lebar(r[1], sz, 'hb') > maks) sz -= 0.25;
          var ln = pdf.lebar(r[1], sz, 'hb') > maks ? pdf.bungkus(r[1], sz, 'hb', maks).slice(0, 2) : [r[1]];
          ln.forEach(function (t, q) { pdf.teks(265, by + (ln.length > 1 ? (q - 0.5) * (sz + 1.5) : 0) + 0.6, t, { sz: sz, b: 'hb', tebal: 0.5 }); });
        } else {
          var sz2 = 11.5; while (sz2 > 9 && pdf.lebar(r[1], sz2) > maks) sz2 -= 0.25;
          var l2 = pdf.lebar(r[1], sz2) > maks ? pdf.bungkus(r[1], sz2, false, maks).slice(0, 2) : [r[1]];
          l2.forEach(function (t, q) { pdf.teks(265, by + (l2.length > 1 ? (q - 0.5) * (sz2 + 1.5) : 0), t, { sz: sz2 }); });
        }
      });
      pdf.kotak(TX, y0, TW, rh * rows.length, { lw: 0.8, warna: C.navy });
      /* data sekolah */
      var al = baris(sp.alamat), yy = 646;
      [['Nama Sekolah', [kapital(sp.sekolah)]], ['NPSN', [sp.npsn || '-']], ['Alamat Sekolah', al.length ? al : ['-']]].forEach(function (r) {
        pdf.teks(104, yy, r[0], { sz: 11, b: true, warna: C.teks }); pdf.teks(255, yy, ':', { sz: 11, b: true, warna: C.teks });
        var ln = []; r[1].forEach(function (t) { ln = ln.concat(pdf.bungkus(t, 11, true, 540 - 280)); });
        ln.slice(0, 4).forEach(function (u, q) { pdf.teks(280, yy + q * 15.6, u, { sz: 11, b: true, warna: C.teks }); });
        yy += (Math.min(ln.length, 4) - 1) * 15.6 + 27.5;             // jarak antarbaris data seperti contoh
      });
      pdf.garis(TX, 775.5, TX + TW, 775.5, 1.2, C.navy);
      var km = []; baris(sp.kementerian).forEach(function (t) { km = km.concat(pdf.bungkus(t, 12.5, true, TW)); });
      km.forEach(function (t, q) { pdf.teks(cx, 812 + q * 17.3, t, { sz: 12.5, b: true, al: 'c', warna: C.teks }); });
    });
    return pdf.selesai();
  }
  /* Pratinjau HTML: ukuran mengikuti lebar kertas (satuan cqw), jadi sama di layar HP, laptop, dan saat dicetak */
  function sampulHTML(d, s) {
    var sp = d.sampul || {}, e = function (t) { return String(t === null || t === undefined ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var rows = barisSampul(d, s);
    return '<div class="kertas sampul"><div class="sp-bingkai">' +
      (sp.logo ? '<img class="sp-logo" src="' + e(sp.logo) + '" alt="">' : '<div class="sp-logo"></div>') +
      '<div class="sp-judul">LAPORAN HASIL BELAJAR<br>PESERTA DIDIK</div><div class="sp-smk">SEKOLAH MENENGAH KEJURUAN (SMK)<br>KURIKULUM MERDEKA</div><div class="sp-garis"></div>' +
      '<div class="sp-idj">IDENTITAS PESERTA DIDIK</div><table class="sp-id"><tbody>' + rows.map(function (r) { return '<tr><th>' + e(r[0]) + '</th><td class="t">:</td><td' + (r[2] ? ' class="nama"' : '') + '>' + e(r[1]) + '</td></tr>'; }).join('') + '</tbody></table>' +
      '<table class="sp-sek"><tbody><tr><th>Nama Sekolah</th><td class="t">:</td><td>' + e(kapital(sp.sekolah)) + '</td></tr><tr><th>NPSN</th><td class="t">:</td><td>' + e(sp.npsn || '-') + '</td></tr><tr><th>Alamat Sekolah</th><td class="t">:</td><td>' + (baris(sp.alamat).map(e).join('<br>') || '-') + '</td></tr></tbody></table>' +
      '<div class="sp-garis2"></div><div class="sp-kaki">' + baris(sp.kementerian).map(e).join('<br>') + '</div></div></div>';
  }
  /* ---------------- RAPORT SAS: satu mesin tata letak untuk PDF, pratinjau, dan cetak
     Kertas (PDF atau SVG) punya API yang sama: halaman, lebar, bungkus, paragraf, teks, garis, kotak, gambar.
     Setiap raport dicoba dari kepadatan 0; bila lebih dari 2 halaman, diulang lebih rapat sampai muat 2 halaman. */
  var BIRU = '4F81BD', BIRU_MUDA = 'DCE6F1';
  function ukuranKertas(n) { return n === 'LEGAL' ? [612, 1008] : n === 'F4' ? [609.45, 935.43] : [595.28, 841.89]; }
  /* fm/lm = huruf & jarak baris nama mapel, fc/lc = capaian, pad/min = ruang & tinggi minimal baris, km = lebar kolom mapel,
     jg = jarak judul ke identitas, kp = jarak baris identitas, gk/rk = jarak & tinggi baris tabel kecil, tt/ks = ruang tanda tangan */
  var PADAT = [
    { fm: 9.5, lm: 11.5, fc: 8.5, lc: 10, pad: 16, min: 32, km: 180, jg: 46, kp: 13, gk: 16, rk: 13.5, tt: 74, ks: 100 },
    { fm: 9.5, lm: 11.5, fc: 8.5, lc: 10, pad: 11, min: 28, km: 172, jg: 40, kp: 13, gk: 14, rk: 13.5, tt: 70, ks: 96 },
    { fm: 9.5, lm: 11, fc: 8.2, lc: 9.6, pad: 9, min: 26, km: 164, jg: 36, kp: 12.5, gk: 13, rk: 13, tt: 66, ks: 92 },
    { fm: 9, lm: 10.6, fc: 7.8, lc: 9.1, pad: 8, min: 24, km: 154, jg: 32, kp: 12, gk: 12, rk: 12.5, tt: 62, ks: 88 },
    { fm: 8.6, lm: 10.1, fc: 7.4, lc: 8.6, pad: 6, min: 22, km: 146, jg: 30, kp: 12, gk: 11, rk: 12, tt: 58, ks: 82 },
    { fm: 8.2, lm: 9.6, fc: 7, lc: 8.1, pad: 5, min: 20, km: 138, jg: 30, kp: 11.5, gk: 10, rk: 11.5, tt: 54, ks: 76 },
    { fm: 7.8, lm: 9.1, fc: 6.5, lc: 7.5, pad: 4, min: 18, km: 130, jg: 30, kp: 11, gk: 10, rk: 11, tt: 50, ks: 70 },
    { fm: 7.4, lm: 8.6, fc: 6.1, lc: 7, pad: 3, min: 16, km: 122, jg: 30, kp: 10.5, gk: 10, rk: 10.5, tt: 46, ks: 64 },
    { fm: 7, lm: 8.1, fc: 5.7, lc: 6.5, pad: 3, min: 15, km: 114, jg: 30, kp: 10, gk: 10, rk: 10, tt: 42, ks: 58 }
  ];
  var MAKS_HAL = 2;
  function tataRaport(doc, d, daftar) {
    var k = d.kop, W = doc.w, H = doc.h, L = 64, R = W - 50, T = 38, B = H - 50, LB = R - L, cx = W / 2, y = 0;
    var wm = function () { if (k.watermark) { var u = Math.min(W - 2 * L, 360); doc.gambar(k.watermark, (W - u) / 2, (H - u) / 2, u, u); } };
    var baru = function () { doc.halaman(); wm(); y = T; }, pastikan = function (h) { if (y + h > B) { baru(); return true; } return false; };
    function satu(s, o, P) {
      baru();
      /* kop */
      if (k.logoKiri) doc.gambar(k.logoKiri, L, y - 4, 58, 58); if (k.logoKanan) doc.gambar(k.logoKanan, R - 58, y - 4, 58, 58);
      doc.teks(cx, y + 9, k.yayasan, { sz: 13, b: true, al: 'c' }); doc.teks(cx, y + 28, k.sekolah, { sz: 18.5, b: true, al: 'c' });
      doc.teks(cx, y + 43, k.alamat, { sz: 10, al: 'c' }); var kt = kontak(k); if (kt) doc.teks(cx, y + 56, kt, { sz: 11, al: 'c' });
      y += 66; doc.garis(L, y, R, y, 1.6); doc.garis(L, y + 2.4, R, y + 2.4, 0.6); y += 20;
      doc.teks(cx, y, k.judul, { sz: 10.5, b: true, al: 'c' }); doc.teks(cx, y + 15, subjudul(k, s), { sz: 10.5, b: true, al: 'c' }); y += P.jg;
      /* identitas */
      var id = identitas(d, s), mid = L + LB * 0.6;
      for (var i = 0; i < 4; i++) {
        var a = id.kiri[i], b = id.kanan[i], szA = 10, maksA = mid - (L + 79) - 8; while (szA > 7.5 && doc.lebar(a[1], szA, true) > maksA) szA -= 0.25;
        doc.teks(L, y, a[0], { sz: 10 }); doc.teks(L + 70, y, ':', { sz: 10 }); doc.teks(L + 79, y, a[1], { sz: szA, b: !!a[2] });
        if (b) { doc.teks(mid, y, b[0], { sz: 10 }); doc.teks(mid + 73, y, ':', { sz: 10 }); doc.teks(mid + 80, y, b[1], { sz: 10, b: !!b[2] }); }
        y += P.kp;
      }
      y += 8;
      /* tabel nilai: garis tepi tebal digambar per halaman, jadi tabel yang bersambung ke halaman 2 tetap rapi */
      var cw = [22, P.km, 65, LB - 87 - P.km], cxs = [L, L + 22, L + 22 + P.km, L + 87 + P.km], yTabel = y;
      var kepala = function () { yTabel = y; doc.kotak(L, y, LB, 24, { isi: BIRU }); ['No.', 'MATA PELAJARAN', 'NILAI AKHIR', 'CAPAIAN KOMPETENSI'].forEach(function (t, j) { if (j) doc.garis(cxs[j], y, cxs[j], y + 24); doc.teks(cxs[j] + cw[j] / 2, y + 15, t, { sz: 9.5, b: true, al: 'c', w: true }); }); y += 24; };
      var tutup = function () { doc.kotak(L, yTabel, LB, y - yTabel, { lw: 1.2 }); };
      var pindah = function (h) { if (y + h > B) { tutup(); baru(); kepala(); } };
      var ukur = function (m) {
        var lm = doc.bungkus(m.nama, P.fm, false, cw[1] - 10), lc = doc.paragraf(m.capaian, P.fc, false, cw[3] - 10);
        return { lm: lm, lc: lc, h: Math.max(P.min, Math.max(lm.length * P.lm, lc.length * P.lc) + P.pad) };
      };
      kepala();
      o.kel.forEach(function (g) {
        var ms = g.mapel.map(ukur);
        pindah(20 + (ms.length ? ms[0].h : 0));                    /* judul kelompok tidak ditinggal sendirian di bawah halaman */
        doc.kotak(L, y, cw[0], 20); doc.kotak(cxs[1], y, LB - cw[0], 20); doc.teks(L + cw[0] / 2, y + 14, g.huruf, { sz: 10, b: true, al: 'c' }); doc.teks(cxs[1] + 3, y + 14, g.judul, { sz: 10, b: true }); y += 20;
        g.mapel.forEach(function (m, mi) {
          var u = ms[mi], h = u.h; pindah(h);
          cw.forEach(function (w, c) { doc.kotak(cxs[c], y, w, h); });
          doc.teks(cxs[0] + cw[0] / 2, y + h / 2 + P.fm * 0.35, String(m.no), { sz: P.fm, al: 'c' });
          var oy = (h - u.lm.length * P.lm) / 2 + P.lm * 0.74; u.lm.forEach(function (t, q) { doc.teks(cxs[1] + 4, y + oy + q * P.lm, t, { sz: P.fm }); });
          doc.teks(cxs[2] + cw[2] / 2, y + h / 2 + P.fm * 0.35, String(m.na), { sz: P.fm, al: 'c' });
          var oc = (h - u.lc.length * P.lc) / 2 + P.lc * 0.73;
          u.lc.forEach(function (b, q) { doc.teks(cxs[3] + 5, y + oc + q * P.lc, b.t, { sz: P.fc, jw: b.akhir ? 0 : cw[3] - 10 }); });   /* rata kanan-kiri, baris terakhir paragraf rata kiri */
          y += h;
        });
      });
      var barisJml = function (label, nilai, ket) { pindah(20); doc.kotak(L, y, LB, 20, { isi: BIRU }); doc.garis(cxs[2], y, cxs[2], y + 20); doc.garis(cxs[3], y, cxs[3], y + 20); doc.teks(L + (cw[0] + cw[1]) / 2, y + 14, label, { sz: 10, b: true, al: 'c', w: true }); doc.teks(cxs[2] + cw[2] / 2, y + 14, String(nilai), { sz: 10, b: true, al: 'c', w: true }); if (ket) doc.teks(cxs[3] + 5, y + 14, ket, { sz: 9, b: true, w: true }); y += 20; };
      barisJml('JUMLAH', o.jumlah);
      if (k.tampilPeringkat && s.peringkat) barisJml('PERINGKAT', s.peringkat, 'dari ' + s.jumlahSiswa + ' siswa');
      tutup();
      /* tabel kecil bertajuk biru */
      var tabelKecil = function (judul, kolomL, kolomW, baris, opsi) {
        opsi = opsi || {}; var rh = P.rk; pastikan(P.gk + 18 + rh * baris.length); y += P.gk;
        doc.teks(L, y, judul, { sz: 9.5, b: true }); y += 4;
        var xs = [L]; kolomW.forEach(function (w, c) { xs.push(xs[c] + w); }); var tot = xs[xs.length - 1] - L;
        doc.kotak(L, y, tot, 14, { isi: BIRU }); kolomL.forEach(function (t, c) { if (c) doc.garis(xs[c], y, xs[c], y + 14); doc.teks(xs[c] + kolomW[c] / 2, y + 10.5, t, { sz: 9, b: true, al: 'c', w: true }); }); y += 14;
        var y0 = y - 14;
        baris.forEach(function (r) { kolomW.forEach(function (w, c) { doc.kotak(xs[c], y, w, rh); var kiri = opsi.kiri && opsi.kiri.indexOf(c) >= 0; doc.teks(kiri ? xs[c] + 4 : xs[c] + w / 2, y + rh * 0.76, r[c], { sz: 9, b: opsi.tebal === false ? false : true, al: kiri ? 'l' : 'c' }); }); y += rh; });
        doc.kotak(L, y0, tot, y - y0, { lw: 1.2 });
      };
      tabelKecil('EKSTRA KURIKULER', ['No', 'NAMA EKSTRAKULIKULER', 'PREDIKAT'], [22, 245, LB - 267], o.ekskul.map(function (r, i) { return [String(i + 1), r[0], r[1]]; }));
      tabelKecil('PRESTASI', ['No', 'BIDANG PRESTASI', 'KETERANGAN'], [22, 245, LB - 267], o.prestasi.map(function (r, i) { return [String(i + 1), r[0], r[1]]; }));
      tabelKecil('KETIDAK HADIRAN', ['No.', 'ABSENSI', 'JUMLAH'], [22, 112, 71], o.absen, { kiri: [1], tebal: false });
      /* catatan wali kelas */
      var lcat = doc.bungkus(o.catatan, 9.5, 'bi', LB - 24), hc = Math.max(32, lcat.length * 12 + 14); pastikan(P.gk + 4 + hc); y += P.gk;
      doc.teks(L, y, 'CATATAN WALI KELAS', { sz: 9.5, b: true }); y += 4; doc.kotak(L, y, LB, hc, { lw: 1.2 });
      lcat.forEach(function (t, q) { doc.teks(cx, y + (hc - lcat.length * 12) / 2 + 9 + q * 12, t, { sz: 9.5, b: 'bi', al: 'c' }); }); y += hc;
      /* tanggal + tanda tangan: tinggi blok dihitung utuh agar nama kepala sekolah tidak keluar halaman */
      var tt = o.kep ? Math.max(P.tt, 76) : P.tt, hTtd = 20 + 40 + P.ks + tt + 6;
      pastikan(hTtd); y += 20;
      var tx = L + LB * 0.56; doc.teks(tx, y, 'Diberikan di', { sz: 10 }); doc.teks(tx + 72, y, ': ' + o.kota, { sz: 10 }); doc.teks(tx, y + 13, 'Pada Tanggal', { sz: 10 }); doc.teks(tx + 72, y + 13, ': ' + o.tgl, { sz: 10 });
      y += 40; var xl = L + 82, xr = R - 92;
      doc.teks(xl, y, 'Orang Tua /Wali', { sz: 10, b: true, al: 'c' }); doc.teks(xr, y, 'Wali Kelas', { sz: 10, b: true, al: 'c' });
      doc.teks(xl, y + tt, '..............................', { sz: 10, b: true, al: 'c' }); doc.teks(xr, y + tt, o.waliNama || '..............................', { sz: 10, b: true, al: 'c', u: !!o.waliNama });
      if (o.kep) {
        var bw = 178, bx = cx - bw / 2 + 4, by = y - 9, bh = 80; doc.kotak(bx, by, bw, 14, { isi: BIRU_MUDA }); doc.teks(cx + 4, y + 1.2, 'KEPUTUSAN RAPAT DEWAN GURU', { sz: 8.5, b: true, al: 'c' });
        doc.kotak(bx, by, bw, bh); doc.garis(bx, by + 14, bx + bw, by + 14, 0.6);
        doc.bungkus(o.kep.teks, 8.5, false, bw - 16).forEach(function (t, q) { doc.teks(cx + 4, by + 25 + q * 10, t, { sz: 8.5, al: 'c' }); });
        o.kep.opsi.forEach(function (p, i) { var yy = by + 56 + i * 11, cor = o.kep.pil >= 0 && o.kep.pil !== i; doc.teks(bx + 6, yy, p[0], { sz: 8.5, b: true, cor: cor }); if (p[1]) doc.teks(bx + 80, yy, p[1], { sz: 8.5, b: true, cor: cor }); });
      }
      y += P.ks; doc.teks(cx, y, 'Kepala Sekolah', { sz: 10, al: 'c' }); doc.teks(cx, y + 12, o.sekolahTtd, { sz: 10, al: 'c' }); doc.teks(cx, y + tt, o.kepsek, { sz: 10, b: true, al: 'c', u: true });
      y += tt;
    }
    daftar.forEach(function (s) {
      var o = olah(d, s), mulai = doc.hal.length;
      for (var lv = 0; lv < PADAT.length; lv++) {
        satu(s, o, PADAT[lv]);
        if (doc.hal.length - mulai <= MAKS_HAL || lv === PADAT.length - 1) break;
        doc.hal.splice(mulai);                                   /* terlalu panjang: ulangi lebih rapat */
      }
      /* nomor halaman hanya bila lebih dari 1 halaman */
      var total = doc.hal.length - mulai;
      if (total > 1) for (var h = mulai; h < doc.hal.length; h++) { doc.cur = doc.hal[h]; doc.teks(R, H - 24, 'Halaman ' + (h - mulai + 1) + ' dari ' + total, { sz: 8, al: 'r' }); }
      doc.cur = doc.hal[doc.hal.length - 1];
    });
    return doc;
  }
  function raportPDF(d, daftar) { var uk = ukuranKertas(d.kop.kertas); return tataRaport(new PDF(uk[0], uk[1]), d, daftar).selesai(); }
  /* Halaman raport sebagai SVG (sama persis dengan PDF) untuk pratinjau di layar dan tombol Cetak */
  function raportSVG(d, s) { var uk = ukuranKertas(d.kop.kertas), doc = tataRaport(new SVGDok(uk[0], uk[1]), d, [s]); return { w: uk[0], h: uk[1], kertas: d.kop.kertas || 'A4', hal: doc.selesai() }; }

  /* ---------------- XLSX RAPORT (1 sheet per siswa) */
  function barisTeks(s, lebarKar) { return String(s || '').split('\n').reduce(function (a, p) { return a + Math.max(1, Math.ceil(p.length / lebarKar)); }, 0); }
  function raportXLSX(d, daftar) {
    var k = d.kop, G = function (o) { return o; }, sel = { garis: true, va: 'c', wrap: true }, selC = { garis: true, al: 'c', wrap: true }, kepalaT = { garis: true, b: true, al: 'c', isi: BIRU, warna: 'FFFFFF', wrap: true }, tebalC = { garis: true, b: true, al: 'c' };
    var lembar = daftar.map(function (s) {
      var o = olah(d, s), ws = new Lembar(s.nama), r = 0; ws.lebar = [5, 32, 11, 24, 17, 28]; ws.tanpaGrid = true; ws.cetak.kertas = k.kertas === 'LEGAL' ? 5 : k.kertas === 'F4' ? 14 : 9; ws.cetak.halTinggi = 2;   /* dicetak muat 2 halaman */
      if (k.logoKiri) ws.gbr.push({ src: k.logoKiri, c: 0, r: 0, dx: 4, dy: 4, w: 50, h: 50 }); if (k.logoKanan) ws.gbr.push({ src: k.logoKanan, c: 5, r: 0, dx: 112, dy: 4, w: 50, h: 50 });
      ws.kotak(0, 0, 0, 5, k.yayasan, G({ b: true, al: 'c', sz: 13 })); ws.kotak(1, 0, 1, 5, k.sekolah, G({ b: true, al: 'c', sz: 18 })); ws.tinggi[0] = 18; ws.tinggi[1] = 24;
      ws.kotak(2, 0, 2, 5, k.alamat, G({ al: 'c', sz: 10 })); ws.kotak(3, 0, 3, 5, kontak(k), G({ al: 'c', sz: 11, garis: 'bawahGanda' }));
      ws.kotak(5, 0, 5, 5, k.judul, G({ b: true, al: 'c', sz: 10 })); ws.kotak(6, 0, 6, 5, subjudul(k, s), G({ b: true, al: 'c', sz: 10 })); r = 8;
      var id = identitas(d, s);
      for (var i = 0; i < 4; i++) { ws.set(r, 1, id.kiri[i][0]); ws.kotak(r, 2, r, 3, ': ' + id.kiri[i][1], G({ b: true, sz: String(id.kiri[i][1]).length > 24 ? 8 : 10 })); if (id.kanan[i]) { ws.set(r, 4, id.kanan[i][0]); ws.set(r, 5, ': ' + id.kanan[i][1], G({ b: true })); } r++; }
      r++;
      ws.set(r, 0, 'No.', kepalaT); ws.set(r, 1, 'MATA PELAJARAN', kepalaT); ws.set(r, 2, 'NILAI AKHIR', kepalaT); ws.kotak(r, 3, r, 5, 'CAPAIAN KOMPETENSI', kepalaT); ws.tinggi[r] = 22; r++;
      o.kel.forEach(function (g) {
        ws.set(r, 0, g.huruf, tebalC); ws.kotak(r, 1, r, 5, g.judul, G({ garis: true, b: true })); r++;
        g.mapel.forEach(function (m) {
          ws.set(r, 0, m.no, selC); ws.set(r, 1, m.nama, sel); ws.set(r, 2, m.na, selC); ws.kotak(r, 3, r, 5, m.capaian, G({ garis: true, wrap: true, sz: 9, va: 'c', al: 'j' }));
          ws.tinggi[r] = Math.max(32, Math.max(barisTeks(m.nama, 32), barisTeks(m.capaian, 70)) * 12 + 10); r++;
        });
      });
      var jm = { garis: true, b: true, al: 'c', isi: BIRU, warna: 'FFFFFF' };
      ws.kotak(r, 0, r, 1, 'JUMLAH', jm); ws.set(r, 2, o.jumlah, jm); ws.kotak(r, 3, r, 5, '', jm); r++;
      if (k.tampilPeringkat && s.peringkat) { ws.kotak(r, 0, r, 1, 'PERINGKAT', jm); ws.set(r, 2, s.peringkat, jm); ws.kotak(r, 3, r, 5, 'dari ' + s.jumlahSiswa + ' siswa', jm); r++; }
      var kecil = function (judul, kol, baris) { r++; ws.set(r, 0, judul, G({ b: true })); r++; ws.set(r, 0, 'No', kepalaT); ws.kotak(r, 1, r, 2, kol[0], kepalaT); ws.kotak(r, 3, r, 5, kol[1], kepalaT); r++; baris.forEach(function (b, i) { ws.set(r, 0, i + 1, tebalC); ws.kotak(r, 1, r, 2, b[0], tebalC); ws.kotak(r, 3, r, 5, b[1], tebalC); r++; }); };
      kecil('EKSTRA KURIKULER', ['NAMA EKSTRAKULIKULER', 'PREDIKAT'], o.ekskul); kecil('PRESTASI', ['BIDANG PRESTASI', 'KETERANGAN'], o.prestasi);
      r++; ws.set(r, 0, 'KETIDAK HADIRAN', G({ b: true })); r++; ws.set(r, 0, 'No.', kepalaT); ws.set(r, 1, 'ABSENSI', kepalaT); ws.set(r, 2, 'JUMLAH', kepalaT); r++;
      o.absen.forEach(function (a) { ws.set(r, 0, a[0], selC); ws.set(r, 1, a[1], sel); ws.set(r, 2, a[2], selC); r++; });
      r++; ws.set(r, 0, 'CATATAN WALI KELAS', G({ b: true })); r++; ws.kotak(r, 0, r, 5, o.catatan, G({ garis: true, wrap: true, b: true, i: true, al: 'c' })); ws.tinggi[r] = Math.max(34, barisTeks(o.catatan, 100) * 13 + 10); r += 2;
      ws.set(r, 4, 'Diberikan di : ' + o.kota); r++; ws.set(r, 4, 'Pada Tanggal : ' + o.tgl); r += 2;
      var c = G({ al: 'c' }), cb = G({ al: 'c', b: true });
      ws.set(r, 1, 'Orang Tua /Wali', cb); if (o.kep) { ws.kotak(r, 2, r, 3, 'KEPUTUSAN RAPAT DEWAN GURU', G({ garis: true, b: true, al: 'c', isi: BIRU_MUDA })); } ws.kotak(r, 4, r, 5, 'Wali Kelas', cb); r++;
      if (o.kep) { ws.kotak(r, 2, r, 3, o.kep.teks, G({ al: 'c', wrap: true, sz: 9 })); ws.tinggi[r] = s.tingkat === 'XII' ? 38 : 26; }
      r++; ws.tinggi[r] = ws.tinggi[r + 1] = 16;
      if (o.kep) o.kep.opsi.forEach(function (p, i) { ws.kotak(r, 2, r, 3, p[0] + (p[1] ? '  ' + p[1] : '') + (o.kep.pil >= 0 && o.kep.pil !== i ? '  (tidak)' : ''), G({ b: true })); r++; });
      else r += 2;
      r += 2; ws.set(r, 1, '..............................', cb); ws.kotak(r, 4, r, 5, o.waliNama || '..............................', G({ al: 'c', b: true, u: !!o.waliNama })); r += 2;
      ws.kotak(r, 2, r, 3, 'Kepala Sekolah', c); r++; ws.kotak(r, 2, r, 3, o.sekolahTtd, c); r++;
      ws.tinggi[r] = ws.tinggi[r + 1] = ws.tinggi[r + 2] = 16; r += 3; ws.kotak(r, 2, r, 3, o.kepsek, G({ al: 'c', b: true, u: true }));
      return ws;
    });
    return buatXLSX(lembar, 'Times New Roman');
  }


  /* ---------------- RAPORT STS / UTS (Arial/Helvetica, mengikuti format "RAPORT PRINT" sekolah) */
  var BIRU_STS = '4F81BD';
  function kertasXlsx(n) { return n === 'LEGAL' ? 5 : n === 'F4' ? 14 : 9; }
  function nilaiSts(v) { return v === null || v === undefined || v === '' ? '-' : String(v); }
  function padSts(a, n) { a = (a || []).slice(0, n); while (a.length < n) a.push(null); return a; }
  /* jumlah kolom UH/Tugas di raport STS = terbanyak di antara mapel kelas itu (bawaan 2 + 2) */
  function kolomSts(d) { var k = d.kolom || { uh: 2, tugas: 2 }; return { ku: Math.max(1, k.uh || 0), kt: Math.max(1, k.tugas || 0) }; }
  function stsTeks(d, s) {
    var k = d.kop, kh = d.keahlian || {}, t = d.tingkat, kelasX = t === 'X', K = kolomSts(d);
    var kons = String(kh.konsentrasi || '').replace(/\s*\([^)]*\)\s*$/, '').trim() || kh.nama || d.jurusan || '';
    var sub = String(k.subjudul || 'PENILAIAN SUMATIF TENGAH SEMESTER');
    var huruf = 'A', kel = [['Umum', 'KELOMPOK MATA PELAJARAN UMUM'], ['Kejuruan', 'KELOMPOK MATA PELAJARAN KEJURUAN']].map(function (g) {
      var mp = d.mapel.filter(function (m) { return m.kelompok === g[0]; }); if (!mp.length) return null;
      var h = huruf; huruf = String.fromCharCode(huruf.charCodeAt(0) + 1);
      var baris = [];
      mp.forEach(function (m, i) {
        var no = m.no || i + 1, sub = m.induk ? m.sub || '' : '', v = s.nilai[m.kode] || { uh: [], tugas: [] };
        if (sub === 'a') baris.push({ judul: true, label: no + '. ' + m.induk });
        baris.push({ no: no, sub: sub, label: (sub || no) + '. ' + m.nama, nama: m.nama, kkm: m.kkm, v: padSts(v.uh, K.ku).concat(padSts(v.tugas, K.kt), [v.sts]).map(nilaiSts) });
      });
      return { huruf: h, judul: g[1], mapel: baris };
    }).filter(Boolean);
    var ab = function (n) { return n ? String(n) : '-'; };
    return {
      sekolah: kapital(k.sekolah), program: kelasX ? 'PROGRAM KEAHLIAN ' + kapital(kh.program || kons) : 'KONSENTRASI KEAHLIAN ' + kapital(kons), alamat: k.alamat || '',
      judul: [kapital(k.judul || 'HASIL EVALUASI BELAJAR'), /ganjil|genap/i.test(sub) ? kapital(sub) : kapital(sub + ' ' + d.periode.semester), 'TAHUN PELAJARAN ' + d.periode.tahun.replace('/', ' / ')],
      id: [['Nama', kapital(s.nama)], ['Kelas/Bidang Keahlian', t + (kh.bidang ? ' / ' + kh.bidang : '')], ['Nomor Induk Siswa', s.nis || '-'], ['Fase', d.fase], [kelasX ? 'Kompetensi Keahlian' : 'Konsentrasi Keahlian', kons || '-']],
      kel: kel, hurufEkskul: huruf, ekskul: s.ekskul && s.ekskul.length ? s.ekskul.map(function (e) { return [e.nama, e.ket || '-']; }) : [['-', '-']],
      /* X: "Ekstrakurikuler" + baris judul KEGIATAN; XI/XII: "Kegiatan" (mis. PRAKERIN, PRAMUKA) tanpa baris judul, sesuai raport sekolah */
      labelEkskul: kelasX ? 'Ekstrakurikuler' : 'Kegiatan', kepalaEkskul: kelasX ? 'KEGIATAN' : '',
      absen: [['Sakit', ab(s.absen.sakit)], ['Ijin', ab(s.absen.izin)], ['Tanpa Keterangan', ab(s.absen.alpa)]],
      kota: k.kota || '', tgl: tanggal(k), wali: d.wali.nama || '', kepsek: k.kepsek || '', sekolahTtd: sekolahTtd(k),
      ku: K.ku, kt: K.kt, nv: K.ku + K.kt + 1, lblU: K.ku > 1 ? 'Nilai Ulangan' : 'Ulangan', lblT: K.kt > 1 ? 'Nilai Tugas' : 'Tugas'
    };
  }
  function stsHTML(d, s) {
    var o = stsTeks(d, s), e = esc, nv = o.nv, no = [];
    for (var i = 4; i <= 3 + nv; i++) no.push('<th>' + i + '</th>');
    var kep = '<thead><tr><th rowspan="2">NO</th><th rowspan="2" colspan="2">KELOMPOK DAN MATA PELAJARAN</th><th rowspan="2">KKTP</th><th colspan="' + nv + '">REKAPITULASI NILAI</th></tr><tr><th colspan="' + o.ku + '">' + o.lblU + '</th><th colspan="' + o.kt + '">' + o.lblT + '</th><th>STS</th></tr>' +
      '<tr class="no"><th>1</th><th colspan="2">2</th><th>3</th>' + no.join('') + '</tr></thead>';
    var isi = o.kel.map(function (g) {
      return '<tr class="g"><td>' + g.huruf + '</td><td colspan="' + (3 + nv) + '" class="l">' + e(g.judul) + '</td></tr>' + g.mapel.map(function (m) {
        if (m.judul) return '<tr class="ind"><td></td><td colspan="2" class="l b">' + e(m.label) + '</td><td colspan="' + (1 + nv) + '"></td></tr>';
        return '<tr><td></td><td colspan="2" class="l' + (m.sub ? ' st-sub' : '') + '">' + e(m.label) + '</td><td class="b">' + e(m.kkm) + '</td>' + m.v.map(function (v) { return '<td>' + e(v) + '</td>'; }).join('') + '</tr>';
      }).join('');
    }).join('');
    var adaK = !!o.kepalaEkskul, n = o.ekskul.length + (adaK ? 1 : 0), awalE = '<td rowspan="' + n + '" class="b">' + o.hurufEkskul + '</td><td rowspan="' + n + '" class="b">' + o.labelEkskul + '</td>';
    var barisE = o.ekskul.map(function (x) { return '<td colspan="2" class="l' + (adaK ? '' : ' b') + '">' + e(x[0]) + '</td><td colspan="' + nv + '">' + e(x[1]) + '</td>'; });
    if (adaK) barisE.unshift('<td colspan="' + (2 + nv) + '" class="l b">' + o.kepalaEkskul + '</td>');
    isi += barisE.map(function (r, i) { return '<tr>' + (i ? '' : awalE) + r + '</tr>'; }).join('');
    isi += o.absen.map(function (a, i) { return '<tr>' + (i ? '' : '<td rowspan="3" colspan="2" class="b">Ketidakhadiran</td>') + '<td colspan="2" class="l">' + a[0] + '</td><td colspan="' + o.ku + '"></td><td>' + e(a[1]) + '</td><td colspan="' + o.kt + '"></td></tr>'; }).join('');
    var lv = Math.min(6.5, 40 / nv).toFixed(2), cols = '<col style="width:5.1%"><col style="width:23.4%"><col><col style="width:6.6%">';
    for (var j = 0; j < nv; j++) cols += '<col style="width:' + lv + '%">';
    return '<div class="kertas sts"><div class="st">' +
      '<div class="st-kop"><div class="s">' + e(o.sekolah) + '</div><div class="p">' + e(o.program) + '</div><div class="a">' + e(o.alamat) + '</div></div>' +
      '<div class="st-jdl">' + o.judul.map(function (t) { return '<b>' + e(t) + '</b>'; }).join('') + '</div>' +
      '<table class="st-id"><tbody>' + o.id.map(function (r) { return '<tr><td>' + e(r[0]) + '</td><td>: <b>' + e(r[1]) + '</b></td></tr>'; }).join('') + '</tbody></table>' +
      '<table class="st-t"><colgroup>' + cols + '</colgroup>' + kep + '<tbody>' + isi + '</tbody></table>' +
      '<div class="st-ttd"><div class="st-kn"><div>' + e(o.kota) + ', ' + e(o.tgl) + '</div><div>Mengetahui,</div><b>Wali Kelas</b><b class="nm">' + e(o.wali || '..............................') + '</b></div>' +
      '<div class="st-kr"><b>Orang tua siswa</b><div class="nm">(..............................)</div></div>' +
      '<div class="st-ks"><b>Kepala Sekolah</b><div>' + e(o.sekolahTtd) + '</div><b class="nm">' + e(o.kepsek) + '</b></div></div></div></div>';
  }
  function stsPDF(d, daftar) {
    var uk = ukuranKertas(d.kop.kertas), W = uk[0], H = uk[1], L = 62, R = W - 62, LB = R - L, T = 36, B = H - 34, cx = W / 2;
    var K0 = stsTeks(d, daftar[0] || { nilai: {}, absen: {}, ekskul: [] }), ku = K0.ku, kt = K0.kt, nv = K0.nv, vw = Math.min(30.6, (LB - 55 - 170) / nv);
    var pdf = new PDF(W, H), y = 0, cw = [24, LB - 24 - 31 - vw * nv, 31], xs = [L];
    for (var q0 = 0; q0 < nv; q0++) cw.push(vw);
    cw.forEach(function (w, i) { xs.push(xs[i] + w); });
    var xBag = xs[1] + 110;                                     /* batas kolom "Ekstrakurikuler" / "Ketidakhadiran" */
    var sel = function (x, yy, w, h, t, o) {
      o = o || {}; pdf.kotak(x, yy, w, h, o.isi ? { isi: o.isi } : {});
      if (t === undefined || t === null || t === '') return;
      var sz = o.sz || 8.5, f = o.tipis ? 'h' : 'hb', kiri = o.al === 'l', teks = String(t);
      while (pdf.lebar(teks, sz, f) > w - 5 && sz > 6) sz -= 0.25;
      pdf.teks(kiri ? x + 3 : x + w / 2, yy + h / 2 + sz * 0.35, teks, { sz: sz, b: f, al: kiri ? 'l' : 'c', w: !!o.putih });
    };
    var pas = function (t, sz, maks) { while (pdf.lebar(t, sz, 'hb') > maks && sz > 7) sz -= 0.25; return sz; };
    daftar.forEach(function (s) {
      var o = stsTeks(d, s), mulai = pdf.halaman(); y = T;
      var pastikan = function (h) { if (y + h > B) { pdf.halaman(); y = T; return true; } return false; };
      pdf.teks(cx, y + 16, o.sekolah, { sz: pas(o.sekolah, 20, LB), b: 'hb', al: 'c' });
      pdf.teks(cx, y + 30, o.program, { sz: pas(o.program, 11, LB), b: 'hb', al: 'c' });
      pdf.teks(cx, y + 41.5, o.alamat, { sz: pas(o.alamat, 9, LB), b: 'hb', al: 'c' });
      y += 47; pdf.garis(L, y, R, y, 1.4); pdf.garis(L, y + 2.4, R, y + 2.4, 0.5);
      y += 22; o.judul.forEach(function (t, i) { pdf.teks(cx, y + i * 14, t, { sz: pas(t, 11.5, LB), b: 'hb', al: 'c' }); });
      y += 28 + 26;
      o.id.forEach(function (r) { pdf.teks(L + 2, y, r[0], { sz: 9, b: 'h' }); pdf.teks(L + 137, y, ': ' + r[1], { sz: pas(': ' + r[1], 9, R - L - 140), b: 'hb' }); y += 13.5; });
      y += 9;
      var kepala = function () {
        var h1 = 13, h2 = 12, hn = 12, b = { isi: BIRU_STS, putih: true, sz: 8 };
        sel(xs[0], y, cw[0], h1 + h2, 'NO', b); sel(xs[1], y, cw[1], h1 + h2, 'KELOMPOK DAN MATA PELAJARAN', b); sel(xs[2], y, cw[2], h1 + h2, 'KKTP', b);
        sel(xs[3], y, vw * nv, h1, 'REKAPITULASI NILAI', b); sel(xs[3], y + h1, vw * ku, h2, K0.lblU, b); sel(xs[3 + ku], y + h1, vw * kt, h2, K0.lblT, b); sel(xs[3 + ku + kt], y + h1, vw, h2, 'STS', b);
        y += h1 + h2; cw.forEach(function (w, i) { sel(xs[i], y, w, hn, String(i + 1), { sz: 8 }); }); y += hn;
      };
      kepala(); var y0 = y - 37, rh = 14.4;
      o.kel.forEach(function (g) {
        if (pastikan(rh * 2)) { kepala(); y0 = y - 37; }
        sel(xs[0], y, cw[0], rh, g.huruf); sel(xs[1], y, LB - cw[0], rh, g.judul, { al: 'l' }); y += rh;
        g.mapel.forEach(function (m) {
          var ind = m.sub ? 16 : 0, f = m.judul ? 'hb' : 'h', lm = pdf.bungkus(m.label, 8.5, f, cw[1] - 6 - ind), h = Math.max(rh, lm.length * 10 + 4.4);
          if (pastikan(h)) { kepala(); y0 = y - 37; }
          pdf.kotak(xs[0], y, cw[0], h); pdf.kotak(xs[1], y, cw[1], h);
          lm.forEach(function (t, q) { pdf.teks(xs[1] + 3 + ind, y + (h - lm.length * 10) / 2 + 7.6 + q * 10, t, { sz: 8.5, b: f }); });
          if (m.judul) pdf.kotak(xs[2], y, R - xs[2], h);                 /* judul kelompok: tanpa KKTP dan nilai */
          else { sel(xs[2], y, cw[2], h, m.kkm); m.v.forEach(function (v, i) { sel(xs[3 + i], y, cw[3 + i], h, v, { tipis: true }); }); }
          y += h;
        });
      });
      var re = 13, adaK = !!o.kepalaEkskul, ne = o.ekskul.length + (adaK ? 1 : 0); pastikan(re * ne + 12.5 * 3);
      sel(xs[0], y, cw[0], re * ne, o.hurufEkskul); sel(xs[1], y, xBag - xs[1], re * ne, o.labelEkskul, { sz: 8 }); if (adaK) sel(xBag, y, R - xBag, re, o.kepalaEkskul, { al: 'l', sz: 8 });
      o.ekskul.forEach(function (x, i) { var yy = y + re * (i + (adaK ? 1 : 0)); sel(xBag, yy, xs[3] - xBag, re, x[0], { al: 'l', tipis: adaK, sz: 8 }); sel(xs[3], yy, R - xs[3], re, x[1], { tipis: true, sz: 8 }); });
      y += re * ne;
      var ra = 12.5; sel(L, y, xBag - L, ra * 3, 'Ketidakhadiran', { sz: 8.5 });
      o.absen.forEach(function (a, i) { var yy = y + ra * i; sel(xBag, yy, xs[3] - xBag, ra, a[0], { al: 'l', tipis: true, sz: 8 }); sel(xs[3], yy, vw * ku, ra, ''); sel(xs[3 + ku], yy, vw, ra, a[1], { tipis: true, sz: 8 }); sel(xs[4 + ku], yy, R - xs[4 + ku], ra, ''); });
      y += ra * 3; pdf.kotak(L, y0, LB, y - y0, { lw: 1.2 });
      /* tanda tangan */
      pastikan(196); y += 26;
      var xr = L + LB * 0.67, xl = L + 78;
      pdf.teks(xr, y, o.kota + ', ' + o.tgl, { sz: 9, b: 'h' }); pdf.teks(xr, y + 12, 'Mengetahui,', { sz: 9, b: 'h' }); pdf.teks(xr, y + 24, 'Wali Kelas', { sz: 9, b: 'hb' });
      pdf.teks(xl, y + 24, 'Orang tua siswa', { sz: 9, b: 'hb', al: 'c' });
      y += 92; pdf.teks(xl, y, '(..............................)', { sz: 9, b: 'h', al: 'c' }); pdf.teks(xr, y, o.wali || '..............................', { sz: pas(o.wali || '-', 9, R - xr), b: 'hb' });
      y += 34; pdf.teks(cx, y, 'Kepala Sekolah', { sz: 9, b: 'hb', al: 'c' }); pdf.teks(cx, y + 12, o.sekolahTtd, { sz: 8.5, b: 'h', al: 'c' });
      pdf.teks(cx, y + 64, o.kepsek, { sz: 9, b: 'hb', al: 'c' });
      var total = pdf.hal.length - mulai;
      if (total > 1) for (var h = mulai; h < pdf.hal.length; h++) { pdf.cur = pdf.hal[h]; pdf.teks(R, H - 18, 'Halaman ' + (h - mulai + 1) + ' dari ' + total, { sz: 7.5, b: 'h', al: 'r' }); }
      pdf.cur = pdf.hal[pdf.hal.length - 1];
    });
    return pdf.selesai();
  }
  /* Excel raport STS: 1 sheet per siswa. Kolom: A No · B:C Mapel · D KKTP · E.. UH, Tugas, STS (jumlah UH/Tugas mengikuti kelas) */
  function stsXLSX(d, daftar) {
    var lembar = daftar.map(function (s) {
      var o = stsTeks(d, s), ws = new Lembar(s.nama), r = 0, putih = { garis: true, b: true, al: 'c', isi: BIRU_STS, warna: 'FFFFFF', sz: 9, wrap: true };
      var c = { garis: true, al: 'c', sz: 9 }, cb = { garis: true, al: 'c', b: true, sz: 9 }, l = { garis: true, sz: 9 }, lb = { garis: true, b: true, sz: 9 };
      var Z = 3 + o.nv, ku = o.ku, kt = o.kt, kk = function (r1, c1, r2, c2, v, st) { if (r1 === r2 && c1 === c2) ws.set(r1, c1, v, st); else ws.kotak(r1, c1, r2, c2, v, st); };
      ws.lebar = [5, 17, Math.max(16, 30 - Math.max(0, o.nv - 5) * 4), 7]; for (var q = 0; q < o.nv; q++) ws.lebar.push(7);
      ws.tanpaGrid = true; ws.cetak.kertas = kertasXlsx(d.kop.kertas);
      ws.kotak(0, 0, 0, Z, o.sekolah, { b: true, al: 'c', sz: 20 }); ws.tinggi[0] = 27;
      ws.kotak(1, 0, 1, Z, o.program, { b: true, al: 'c', sz: 11 }); ws.kotak(2, 0, 2, Z, o.alamat, { b: true, al: 'c', sz: 9, garis: 'bawahGanda' });
      r = 4; o.judul.forEach(function (t) { ws.kotak(r, 0, r, Z, t, { b: true, al: 'c', sz: 12 }); r++; }); r++;
      o.id.forEach(function (x) { ws.kotak(r, 0, r, 1, x[0], { sz: 10 }); ws.kotak(r, 2, r, Z, ': ' + x[1], { b: true, sz: 10 }); r++; }); r++;
      ws.kotak(r, 0, r + 1, 0, 'NO', putih); ws.kotak(r, 1, r + 1, 2, 'KELOMPOK DAN MATA PELAJARAN', putih); ws.kotak(r, 3, r + 1, 3, 'KKTP', putih); ws.kotak(r, 4, r, Z, 'REKAPITULASI NILAI', putih);
      kk(r + 1, 4, r + 1, 3 + ku, o.lblU, putih); kk(r + 1, 4 + ku, r + 1, 3 + ku + kt, o.lblT, putih); ws.set(r + 1, Z, 'STS', putih); r += 2;
      ws.set(r, 0, 1, cb); ws.kotak(r, 1, r, 2, 2, cb); for (var i = 3; i <= Z; i++) ws.set(r, i, i, cb); r++;
      o.kel.forEach(function (g) {
        ws.set(r, 0, g.huruf, cb); ws.kotak(r, 1, r, Z, g.judul, lb); r++;
        g.mapel.forEach(function (m) {
          ws.set(r, 0, '', c);
          if (m.judul) { ws.kotak(r, 1, r, 2, m.label, { garis: true, sz: 9, b: true, wrap: true }); ws.kotak(r, 3, r, Z, '', c); if (m.label.length > 46) ws.tinggi[r] = 26; r++; return; }
          ws.kotak(r, 1, r, 2, (m.sub ? '      ' : '') + m.label, { garis: true, sz: 9, wrap: true }); ws.set(r, 3, m.kkm, cb); m.v.forEach(function (v, i) { ws.set(r, 4 + i, v === '-' ? '-' : Number(v), c); }); if (m.label.length > (m.sub ? 40 : 46)) ws.tinggi[r] = 26; r++;
        });
      });
      var adaK = !!o.kepalaEkskul, ne = o.ekskul.length + (adaK ? 1 : 0);
      ws.kotak(r, 0, r + ne - 1, 0, o.hurufEkskul, cb); ws.kotak(r, 1, r + ne - 1, 1, o.labelEkskul, cb); if (adaK) { ws.kotak(r, 2, r, Z, o.kepalaEkskul, lb); r++; }
      o.ekskul.forEach(function (x) { ws.kotak(r, 2, r, 3, x[0], adaK ? l : lb); ws.kotak(r, 4, r, Z, x[1], c); r++; });
      ws.kotak(r, 0, r + 2, 1, 'Ketidakhadiran', cb);
      o.absen.forEach(function (a) { ws.kotak(r, 2, r, 3, a[0], l); kk(r, 4, r, 3 + ku, '', c); ws.set(r, 4 + ku, a[1] === '-' ? '-' : Number(a[1]), c); kk(r, 5 + ku, r, Z, '', c); r++; });
      r++; var kn = { sz: 10 }, kb = { sz: 10, b: true };
      ws.kotak(r, 4, r, Z, o.kota + ', ' + o.tgl, kn); r++; ws.kotak(r, 4, r, Z, 'Mengetahui,', kn); r++;
      ws.kotak(r, 0, r, 2, 'Orang tua siswa', { sz: 10, b: true, al: 'c' }); ws.kotak(r, 4, r, Z, 'Wali Kelas', kb); r += 4;
      ws.kotak(r, 0, r, 2, '(..............................)', { sz: 10, al: 'c' }); ws.kotak(r, 4, r, Z, o.wali || '..............................', kb); r += 2;
      ws.kotak(r, 0, r, Z, 'Kepala Sekolah', { sz: 10, b: true, al: 'c' }); r++; ws.kotak(r, 0, r, Z, o.sekolahTtd, { sz: 10, al: 'c' }); r += 4;
      ws.kotak(r, 0, r, Z, o.kepsek, { sz: 10, b: true, al: 'c' });
      return ws;
    });
    return buatXLSX(lembar, 'Arial');
  }
  /* Leger nilai STS: per mapel UH 1..n, Tugas 1..n, STS (jumlah kolom mengikuti mapel); lalu absensi S/I/A (mengikuti sheet LEGER KELAS sekolah) */
  function stsLegerLembar(d, set) {
    var ws = new Lembar('Leger STS ' + d.kelas), umum = d.mapel.filter(function (m) { return m.kelompok === 'Umum'; }), kej = d.mapel.filter(function (m) { return m.kelompok !== 'Umum'; }), mp = umum.concat(kej);
    var nU = function (m) { return m.nUh || 2; }, nT = function (m) { return m.nTugas || 2; }, lb = function (m) { return nU(m) + nT(m) + 1; }, x0 = [], x = 3;
    mp.forEach(function (m) { x0.push(x); x += lb(m); });
    var xa = x, nk = xa + 3, xUmum = umum.length ? x0[umum.length - 1] + lb(umum[umum.length - 1]) - 1 : 2;
    var kh = d.keahlian || {}, kons = String(kh.konsentrasi || '').replace(/\s*\([^)]*\)\s*$/, '').trim() || kh.nama || d.jurusan;
    ws.cetak.orientasi = 'landscape'; ws.cetak.kertas = 5; ws.lebar = [5, 12, 28]; mp.forEach(function (m) { for (var i = 0; i < nU(m) + nT(m); i++) ws.lebar.push(4.6); ws.lebar.push(5.2); }); ws.lebar.push(4.6, 4.6, 4.6);
    ws.kotak(0, 0, 0, nk - 1, 'LEGER NILAI STS · ' + d.kelas, { b: true, sz: 13 });
    ws.kotak(1, 0, 1, nk - 1, (d.tingkat === 'X' ? 'PROGRAM KEAHLIAN : ' + kapital(kh.program || kons) : 'KONSENTRASI KEAHLIAN : ' + kapital(kons)) + ' ( STS SEMESTER ' + kapital(d.periode.semester) + ' ' + d.periode.tahun + ' )', { b: true, sz: 10 });
    ws.kotak(2, 0, 2, nk - 1, set.NAMA_SEKOLAH + ' · Wali Kelas: ' + (d.wali.nama || '-') + ' · KKTP sekolah ' + d.stat.kkm, { sz: 9, warna: '475569' });
    var r = 4, kp = { garis: true, b: true, al: 'c', isi: 'EAF1FF', wrap: true, sz: 9 }, kj = { garis: true, b: true, al: 'c', isi: 'D1FAE5', wrap: true, sz: 9 }, ka = { garis: true, b: true, al: 'c', isi: 'FEF3C7', wrap: true, sz: 9 };
    ws.kotak(r, 0, r + 2, 0, 'NO', kp); ws.kotak(r, 1, r + 2, 1, 'NIS', kp); ws.kotak(r, 2, r + 2, 2, 'NAMA SISWA', kp);
    if (umum.length) ws.kotak(r, 3, r, xUmum, 'MATA PELAJARAN UMUM', kp);
    if (kej.length) ws.kotak(r, xUmum + 1, r, xa - 1, 'KELOMPOK MATA PELAJARAN KEJURUAN', kj);
    ws.kotak(r, xa, r, xa + 2, 'ABSENSI', ka); ws.kotak(r + 1, xa, r + 1, xa + 2, 'KEHADIRAN', ka);
    mp.forEach(function (m, i) {
      var g = i < umum.length ? kp : kj, a = x0[i], lab = [], j;
      ws.kotak(r + 1, a, r + 1, a + lb(m) - 1, kapital(m.singkat || m.nama), g);
      for (j = 0; j < nU(m); j++) lab.push('UH ' + (j + 1)); for (j = 0; j < nT(m); j++) lab.push('Tgs ' + (j + 1)); lab.push('STS');
      lab.forEach(function (t, k) { ws.set(r + 2, a + k, t, g); });
    });
    ['S', 'I', 'A'].forEach(function (t, j) { ws.set(r + 2, xa + j, t, ka); });
    ws.tinggi[r + 1] = 34; r += 3; ws.beku = [r, 3];
    var c = { garis: true, al: 'c', sz: 9 }, kkmG = { garis: true, al: 'c', warna: 'C2410C', b: true, sz: 9 }, st = { garis: true, al: 'c', b: true, sz: 9, isi: 'F8FAFC' };
    d.siswa.forEach(function (b) {
      ws.set(r, 0, b.no, c); ws.set(r, 1, String(b.nis), { garis: true, sz: 9 }); ws.set(r, 2, b.nama, { garis: true, sz: 9 });
      mp.forEach(function (m, i) {
        var v = b.nilai[m.kode] || { uh: [], tugas: [] }, a = x0[i], isi = padSts(v.uh, nU(m)).concat(padSts(v.tugas, nT(m)));
        isi.forEach(function (n, k) { ws.set(r, a + k, n === null || n === undefined ? '' : n, c); });
        var s2 = v.sts; ws.set(r, a + isi.length, s2 === null || s2 === undefined ? '' : s2, s2 !== null && s2 !== undefined && s2 < m.kkm ? kkmG : st);
      });
      ws.set(r, xa, b.absen.sakit || 0, c); ws.set(r, xa + 1, b.absen.izin || 0, c); ws.set(r, xa + 2, b.absen.alpa || 0, c); r++;
    });
    r++; ws.kotak(r, 0, r, nk - 1, 'Keterangan: UH = Ulangan Harian, Tgs = Tugas, STS = Sumatif Tengah Semester (UTS). Nilai STS merah = di bawah KKTP.', { sz: 9, b: true }); r++;
    mp.forEach(function (m) { ws.kotak(r, 0, r, nk - 1, kapital(m.singkat || m.nama) + ' = ' + (m.induk ? m.induk + ' › ' : '') + m.nama + ' (KKTP ' + m.kkm + ')', { sz: 9 }); r++; });
    return ws;
  }
  function stsLegerXLSX(d, set) { return buatXLSX((d.gabungan ? d.daftar : [d]).map(function (x) { return stsLegerLembar(x, set); }), 'Arial'); }

  /* ---------------- XLSX tabel umum */
  function kepalaLaporan(ws, judul, sub, lebarKol) {
    ws.kotak(0, 0, 0, lebarKol - 1, judul, { b: true, sz: 13 }); sub.forEach(function (t, i) { ws.kotak(1 + i, 0, 1 + i, lebarKol - 1, t, { sz: 10, warna: '475569' }); }); return sub.length + 2;
  }
  function legerLembar(d, set) {
    var ws = new Lembar('Leger ' + d.kelas), umum = d.mapel.filter(function (m) { return m.kelompok === 'Umum'; }), kej = d.mapel.filter(function (m) { return m.kelompok !== 'Umum'; }), mp = umum.concat(kej), nk = 3 + mp.length + 3;
    ws.cetak.orientasi = 'landscape'; ws.lebar = [5, 14, 30].concat(mp.map(function () { return 8; })).concat([9, 10, 8]);
    var r = kepalaLaporan(ws, 'LEGER NILAI AKHIR · ' + d.kelas, [set.NAMA_SEKOLAH, 'Tahun Pelajaran ' + d.periode.tahun + ' · Semester ' + d.semester + ' (' + d.periode.semester + ') · Wali Kelas: ' + (d.wali || '-') + ' · KKM ' + d.stat.kkm], nk);
    var kp = { garis: true, b: true, al: 'c', isi: 'EAF1FF', wrap: true }, kj = { garis: true, b: true, al: 'c', isi: 'D1FAE5', wrap: true };
    ws.kotak(r, 0, r + 1, 0, 'No', kp); ws.kotak(r, 1, r + 1, 1, 'NISN', kp); ws.kotak(r, 2, r + 1, 2, 'Nama Siswa', kp);
    if (umum.length) ws.kotak(r, 3, r, 2 + umum.length, 'UMUM', kp); if (kej.length) ws.kotak(r, 3 + umum.length, r, 2 + mp.length, 'KEJURUAN', kj);
    mp.forEach(function (m, i) { ws.set(r + 1, 3 + i, m.singkat, i < umum.length ? kp : kj); });
    ws.kotak(r, 3 + mp.length, r + 1, 3 + mp.length, 'Jumlah', kp); ws.kotak(r, 4 + mp.length, r + 1, 4 + mp.length, 'Rata-rata', kp); ws.kotak(r, 5 + mp.length, r + 1, 5 + mp.length, 'Rank', kp);
    ws.tinggi[r + 1] = 30; r += 2; ws.beku = [r, 3];
    var c = { garis: true, al: 'c' }, kkmG = { garis: true, al: 'c', warna: 'C2410C', b: true };
    d.baris.forEach(function (b) { ws.set(r, 0, b.no, c); ws.set(r, 1, String(b.nisn), { garis: true }); ws.set(r, 2, b.nama, { garis: true }); mp.forEach(function (m, i) { var v = b.nilai[m.kode]; ws.set(r, 3 + i, v === null ? '' : v, v !== null && v < m.kkm ? kkmG : c); }); ws.set(r, 3 + mp.length, b.jumlah === null ? '' : b.jumlah, c); ws.set(r, 4 + mp.length, b.rata === null ? '' : b.rata, { garis: true, al: 'c', num: '0.00', b: true }); ws.set(r, 5 + mp.length, b.peringkat || '', c); r++; });
    ws.kotak(r, 0, r, 2, 'Rata-rata mata pelajaran', { garis: true, b: true, al: 'c', isi: 'F2F2F2' }); mp.forEach(function (m, i) { ws.set(r, 3 + i, d.rataMapel[m.kode] === null ? '' : d.rataMapel[m.kode], { garis: true, al: 'c', num: '0.00', isi: 'F2F2F2', b: true }); }); ws.set(r, 3 + mp.length, '', { garis: true, isi: 'F2F2F2' }); ws.set(r, 4 + mp.length, d.stat.rataKelas === null ? '' : d.stat.rataKelas, { garis: true, al: 'c', num: '0.00', isi: 'F2F2F2', b: true }); ws.set(r, 5 + mp.length, '', { garis: true, isi: 'F2F2F2' }); r += 2;
    ws.kotak(r, 0, r, nk - 1, 'Keterangan singkatan:', { b: true, sz: 9 }); r++;
    mp.forEach(function (m) { ws.kotak(r, 0, r, nk - 1, m.singkat + ' = ' + m.nama + ' (KKM ' + m.kkm + ')', { sz: 9 }); r++; });
    return ws;
  }
  function legerXLSX(d, set) { return buatXLSX((d.gabungan ? d.daftar : [d]).map(function (x) { return legerLembar(x, set); })); }
  function peringkatXLSX(d, set) {
    var ws = new Lembar('Peringkat ' + d.kelas); ws.lebar = [10, 16, 34, 12, 12, 22];
    var jd = d.sts ? 'PERINGKAT STS ' : 'PERINGKAT ';
    var r = kepalaLaporan(ws, (d.gabungan ? jd + d.kelas.toUpperCase() : jd + 'KELAS ' + d.kelas), [set.NAMA_SEKOLAH, 'Tahun Pelajaran ' + d.periode.tahun + ' · Semester ' + d.semester + ' (' + d.periode.semester + ') · ' + (d.sts ? 'Dasar: rata-rata UH, Tugas, dan STS per mapel · ' : '') + 'Peringkat sama = rata-rata seri'], 6);
    var kp = { garis: true, b: true, al: 'c', isi: 'EAF1FF' }; ['Peringkat', 'NISN', 'Nama Siswa', 'Jumlah', 'Rata-rata', d.gabungan ? 'Kelas / Keterangan' : 'Keterangan'].forEach(function (t, i) { ws.set(r, i, t, kp); }); r++; ws.beku = [r, 0];
    d.baris.filter(function (b) { return b.peringkat; }).sort(function (a, b) { return a.peringkat - b.peringkat || a.nama.localeCompare(b.nama); }).forEach(function (b) { ws.set(r, 0, b.peringkat, { garis: true, al: 'c', b: b.peringkat <= 3 }); ws.set(r, 1, String(b.nisn), { garis: true }); ws.set(r, 2, b.nama, { garis: true }); ws.set(r, 3, b.jumlah, { garis: true, al: 'c' }); ws.set(r, 4, b.rata, { garis: true, al: 'c', num: '0.00', b: true }); ws.set(r, 5, (d.gabungan ? b.kelas + (b.lengkap ? '' : ' · ') : '') + (b.lengkap ? '' : d.sts ? 'STS belum lengkap' : 'Nilai belum lengkap'), { garis: true, sz: 9, warna: b.lengkap ? '000000' : 'B45309' }); r++; });
    return buatXLSX([ws]);
  }
  function absensiXLSX(d, set) {
    var ek = !!d.sts, ws = new Lembar('Absensi ' + d.kelas); ws.lebar = [6, 14, 16, 34, 9, 9, 13, 9].concat(ek ? [40] : []);
    var r = kepalaLaporan(ws, (d.sts ? 'REKAP KEHADIRAN & EKSKUL STS · ' : 'REKAP KETIDAKHADIRAN · ') + d.kelas, [set.NAMA_SEKOLAH, 'Tahun Pelajaran ' + d.periode.tahun + ' · Semester ' + d.periode.semester + ' · Hari efektif ' + ((d.sts ? set.HARI_EFEKTIF_STS : set.HARI_EFEKTIF) || '-')], ek ? 9 : 8);
    var kp = { garis: true, b: true, al: 'c', isi: 'EAF1FF', wrap: true }; ['No', 'NIS', 'NISN', 'Nama Siswa', 'Sakit', 'Izin', 'Tanpa Ket.', 'Total'].concat(ek ? ['Ekstrakurikuler'] : []).forEach(function (t, i) { ws.set(r, i, t, kp); }); r++;
    var c = { garis: true, al: 'c' }; d.baris.forEach(function (b) { var s = b.sakit || 0, i = b.izin || 0, a = b.alpa || 0; ws.set(r, 0, b.no, c); ws.set(r, 1, String(b.nis), { garis: true }); ws.set(r, 2, String(b.nisn), { garis: true }); ws.set(r, 3, b.nama, { garis: true }); ws.set(r, 4, s, c); ws.set(r, 5, i, c); ws.set(r, 6, a, a >= 3 ? { garis: true, al: 'c', warna: 'DC2626', b: true } : c); ws.set(r, 7, s + i + a, { garis: true, al: 'c', b: true });
      if (ek) ws.set(r, 8, (b.ekskul || []).map(function (x) { return x.nama + (x.ket ? ' (' + x.ket + ')' : ''); }).join(', ') || '-', { garis: true, wrap: true }); r++; });
    return buatXLSX([ws]);
  }
  /* Daftar hadir per mapel: lembar 1 = siswa × pertemuan, lembar 2 = daftar pertemuan (tanggal & materi). */
  function absenMapelXLSX(d, set) {
    /* d.gabungan (Kelas X/XI/XII): kolom Kelas ditambahkan setelah nama, siswa urut per rombel */
    var P = d.pertemuan, nP = P.length, g = d.gabungan ? 1 : 0, c0 = 3 + g, nk = c0 + nP + 5, ws = new Lembar('Daftar Hadir'), KODE = ['H', 'S', 'I', 'A'];
    var hariTgl = function (iso, panjang) { var t = new Date(String(iso).slice(0, 10) + 'T00:00:00'); return isNaN(t) ? String(iso || '') : t.toLocaleDateString('id-ID', panjang ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' } : { day: '2-digit', month: '2-digit' }); };
    var rombel = (d.kelasDaftar || []).map(function (k) { return k.nama; }), labelK = d.kelas + (g && rombel.length ? ' (' + rombel.join(', ') + ')' : '');
    ws.cetak.orientasi = 'landscape'; ws.lebar = [5, 12, 30].concat(g ? [10] : []).concat(P.map(function () { return 6.5; })).concat([5.5, 5.5, 5.5, 5.5, 9]);
    var r = kepalaLaporan(ws, 'DAFTAR HADIR SISWA · ' + String(d.mapel.nama).toUpperCase(), [set.NAMA_SEKOLAH, (g ? '' : 'Kelas ') + labelK + ' · Tahun Pelajaran ' + d.periode.tahun + ' · Semester ' + d.periode.semester, 'Guru pengampu: ' + ((d.pengajar || []).join(', ') || '-')], nk);
    var kp = { garis: true, b: true, al: 'c', isi: 'EAF1FF', wrap: true }, kpH = { garis: true, b: true, al: 'c', isi: 'D1FAE5', wrap: true };
    ws.kotak(r, 0, r + 1, 0, 'No', kp); ws.kotak(r, 1, r + 1, 1, 'NIS', kp); ws.kotak(r, 2, r + 1, 2, 'Nama Siswa', kp);
    if (g) ws.kotak(r, 3, r + 1, 3, 'Kelas', kp);
    if (nP) ws.kotak(r, c0, r, c0 - 1 + nP, 'Pertemuan ke- (tanggal)', kp);
    ws.kotak(r, c0 + nP, r, c0 + 3 + nP, 'Jumlah', kpH); ws.kotak(r, c0 + 4 + nP, r + 1, c0 + 4 + nP, '% Hadir', kpH);
    P.forEach(function (p, i) { ws.set(r + 1, c0 + i, p.ke + '\n' + hariTgl(p.tanggal), kp); });
    KODE.forEach(function (k, i) { ws.set(r + 1, c0 + nP + i, k, kpH); });
    ws.tinggi[r + 1] = 30; r += 2; ws.beku = [r, c0];
    var c = { garis: true, al: 'c' }, WARNA = { S: '1D4ED8', I: 'B45309', A: 'DC2626' }, luar = { garis: true, al: 'c', isi: 'F1F5F9' };
    d.siswa.forEach(function (s) {
      ws.set(r, 0, s.keluar ? '-' : s.no, c); ws.set(r, 1, String(s.nis || ''), { garis: true }); ws.set(r, 2, s.nama + (s.keluar ? ' (pindah)' : ''), { garis: true });
      if (g) ws.set(r, 3, s.kelas || '', c);
      P.forEach(function (p, j) {
        var v = p.hadir[s.nisn] || '', tdk = !v && g && p.kelas && p.kelas.indexOf(s.kelas) < 0;   /* kelas tidak ikut pertemuan itu */
        ws.set(r, c0 + j, v, v && v !== 'H' ? { garis: true, al: 'c', b: true, warna: WARNA[v] } : tdk ? luar : c);
      });
      KODE.forEach(function (k, j) { ws.set(r, c0 + nP + j, s.rekap[k], c); });
      ws.set(r, c0 + 4 + nP, s.persen === null ? '-' : s.persen, s.persen !== null && s.persen < d.batas ? { garis: true, al: 'c', b: true, warna: 'DC2626' } : { garis: true, al: 'c', b: true });
      r++;
    });
    var kaki = { garis: true, b: true, al: 'c', isi: 'F1F5F9' };
    ws.kotak(r, 0, r, c0 - 1, 'Jumlah hadir per pertemuan', { garis: true, b: true, al: 'r', isi: 'F1F5F9' });
    P.forEach(function (p, j) { ws.set(r, c0 + j, p.jumlah.H, kaki); });
    for (var j = 0; j < 5; j++) ws.set(r, c0 + nP + j, j === 4 ? (d.ringkas.persen === null ? '-' : d.ringkas.persen) : '', kaki);
    r += 2;
    ws.kotak(r, 0, r, nk - 1, 'Keterangan: H = Hadir, S = Sakit, I = Izin, A = Alpa (tanpa keterangan). % Hadir = jumlah H dibagi pertemuan yang tercatat. Batas perhatian ' + d.batas + '%.' + (g ? ' Sel abu-abu kosong: kelas itu tidak ikut pertemuan tersebut.' : ''), { sz: 9, warna: '475569' });
    var w2 = new Lembar('Daftar Pertemuan'), j2 = ['Ke', 'Hari, Tanggal'].concat(g ? ['Kelas'] : []).concat(['Materi / Kegiatan', 'Hadir', 'Sakit', 'Izin', 'Alpa', 'Dicatat oleh']);
    w2.lebar = [6, 30].concat(g ? [22] : []).concat([44, 8, 8, 8, 8, 26]);
    var r2 = kepalaLaporan(w2, 'DAFTAR PERTEMUAN · ' + String(d.mapel.nama).toUpperCase() + ' · ' + d.kelas, [set.NAMA_SEKOLAH, (g && rombel.length ? 'Rombel ' + rombel.join(', ') + ' · ' : '') + 'Tahun Pelajaran ' + d.periode.tahun + ' · Semester ' + d.periode.semester], j2.length);
    j2.forEach(function (t, i) { w2.set(r2, i, t, kp); }); r2++; w2.beku = [r2, 0];
    P.forEach(function (p) {
      w2.set(r2, 0, p.ke, c); w2.set(r2, 1, hariTgl(p.tanggal, true), { garis: true });
      if (g) w2.set(r2, 2, (p.kelas || rombel).join(', '), { garis: true, wrap: true });
      w2.set(r2, 2 + g, p.materi || '-', { garis: true, wrap: true });
      KODE.forEach(function (k, j) { w2.set(r2, 3 + g + j, p.jumlah[k], c); }); w2.set(r2, 7 + g, p.guru || '-', { garis: true }); r2++;
    });
    return buatXLSX([ws, w2]);
  }
  function siswaXLSX(list) {
    var ws = new Lembar('Data Siswa'); ws.lebar = [6, 12, 15, 34, 6, 10, 14, 13, 11];
    var kp = { garis: true, b: true, al: 'c', isi: 'EAF1FF' }; ['NO', 'NIS', 'NISN', 'Nama Siswa', 'L/P', 'Jurusan', 'Kelas', 'Tahun Pelajaran', 'Status'].forEach(function (t, i) { ws.set(0, i, t, kp); }); ws.beku = [1, 0];
    list.forEach(function (s, i) { var r = i + 1, g = { garis: true }; ws.set(r, 0, s.no === '' ? i + 1 : Number(s.no) || s.no, { garis: true, al: 'c' }); ws.set(r, 1, String(s.nis), g); ws.set(r, 2, s.nisn && s.nisn !== s.nis ? String(s.nisn) : "", g); ws.set(r, 3, s.nama, g); ws.set(r, 4, s.jk, { garis: true, al: 'c' }); ws.set(r, 5, s.jurusan, g); ws.set(r, 6, s.kelas, g); ws.set(r, 7, s.tahun, g); ws.set(r, 8, s.aktif || 'Aktif', g); });
    return buatXLSX([ws]);
  }
  /* ---------------- TRANSKRIP NILAI kelas XII (F4 215 x 330 mm, 1 halaman per siswa, meniru contoh sekolah) */
  var BULAN_ID = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  function tglIndo(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || '')); return m && +m[2] >= 1 && +m[2] <= 12 ? Number(m[3]) + ' ' + BULAN_ID[Number(m[2]) - 1] + ' ' + m[1] : ''; }
  function isoHariIni() { var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function bulat2(n) { return Math.round((n + 1e-9) * 100) / 100; }
  function koma2(n) { return n === null || n === undefined || isNaN(n) ? '-' : bulat2(n).toFixed(2).replace('.', ','); }
  /* NILAI tiap mapel = Σ(bobot × nilai) ÷ Σ bobot, hanya semester yang terisi & berbobot > 0. Rata rata = rata-rata NILAI yang ada. */
  function hitungTranskrip(d, s, bobot) {
    bobot = bobot || d.bobot; var nilai = {}, smt = {}, isi = [];
    d.mapel.forEach(function (m) {
      var t = 0, w = 0, n = 0;
      for (var j = 0; j < 6; j++) {
        var v = s.nilai[j] ? s.nilai[j][m.kode] : undefined, b = Number(bobot[j]) || 0;
        if (v === undefined || v === null || v === '' || isNaN(v)) continue;
        n++; if (b > 0) { t += b * Number(v); w += b; }
      }
      nilai[m.kode] = w ? bulat2(t / w) : null; smt[m.kode] = n;
      if (nilai[m.kode] !== null) isi.push(nilai[m.kode]);
    });
    return { nilai: nilai, smt: smt, terisi: isi.length, rata: isi.length ? bulat2(isi.reduce(function (a, b) { return a + b; }, 0) / isi.length) : null };
  }
  function kurangTranskrip(d, s) {
    var k = [], h = hitungTranskrip(d, s), kosong = d.mapel.filter(function (m) { return h.nilai[m.kode] === null; }).map(function (m) { return m.nama; });
    if (s.nisnAsli === '') k.push('NISN belum diinput (diisi admin di menu Data Siswa). Baris NISN di transkrip dibiarkan kosong.');
    if (!s.tempatLahir || !s.tanggalLahir) k.push('Tempat dan tanggal lahir belum diisi (tab Data Siswa).');
    if (!s.noIjazah) k.push('Nomor ijazah belum diisi (tab Data Siswa).');
    if (!d.atur.tglLulus) k.push('Tanggal kelulusan belum diatur admin.');
    if (kosong.length) k.push('Belum ada nilai: ' + kosong.join(', ') + '.');
    return k;
  }
  function tataTranskrip(doc, d, daftar) {
    var a = d.atur || {}, W = doc.w, L = 42, R = W - 38, cx = W / 2, rapi = function (t) { return String(t).trim(); };
    var kop = String(a.kop || '').split('\n').map(rapi).filter(Boolean).slice(0, 4), alm = String(a.alamat || '').split('\n').map(rapi).filter(Boolean).slice(0, 3);
    var pas = function (t, sz, b, maks, min) { while (sz > (min || 7) && doc.lebar(t, sz, b) > maks) sz -= 0.25; return sz; };
    daftar.forEach(function (s) {
      doc.halaman();
      var h = hitungTranskrip(d, s), y = 41, lg = 74, x0 = a.logo ? L + lg + 12 : L, tcx = (x0 + R) / 2, maks = R - x0 - 2;
      /* kop: logo kiri, baris tebal (yayasan, sekolah), alamat & kontak, garis ganda */
      if (a.logo) doc.gambar(a.logo, L + 2, 31, lg, lg);
      kop.forEach(function (t, i) { doc.teks(tcx, y + i * 18.6, t, { sz: pas(t, 14, 'hb', maks), b: 'hb', al: 'c' }); });
      var yA = kop.length ? y + (kop.length - 1) * 18.6 + 17.5 : y;
      alm.forEach(function (t, i) { doc.teks(tcx, yA + i * 11.6, t, { sz: pas(t, 8.8, 'h', maks), b: 'h', al: 'c' }); });
      y = Math.max(alm.length ? yA + (alm.length - 1) * 11.6 + 11 : yA - 6, 31 + lg + 8);
      doc.garis(L, y, R, y, 0.7); doc.garis(L, y + 3, R, y + 3, 2);
      /* judul & nomor */
      y += 30; doc.teks(cx, y, 'TRANSKRIP NILAI', { sz: 13.5, b: true, al: 'c', u: true });
      var nomor = 'Nomor : ' + (a.nomorCetak || s.nomorOtomatis || ''), khS = s.keahlian || d.keahlian || {};
      y += 18; doc.teks(cx, y, nomor, { sz: pas(nomor, 11, true, R - L), b: true, al: 'c' });
      /* identitas */
      var ttl = [s.tempatLahir, tglIndo(s.tanggalLahir)].filter(Boolean).join(', ');
      var id = [['Satuan Pendidikan', a.satuan], ['Nomor Pokok Sekolah Nasional', a.npsn], ['Nama Siswa/I', s.nama], ['Tempat dan tanggal lahir', ttl], ['Nomor Induk Siswa Nasional', s.nisnAsli !== undefined ? s.nisnAsli : s.nisn],
        ['Nomor Ijazah', s.noIjazah], ['Tanggal Kelulusan', tglIndo(a.tglLulus)], ['Program Keahlian', khS.program], ['Konsentrasi Keahlian', khS.konsentrasi]];
      var xK = L + 187, xV = xK + 7;
      y += 41;
      id.forEach(function (r) { var v = String(r[1] || ''); doc.teks(L + 1, y, r[0], { sz: 11.5 }); doc.teks(xK, y, ':', { sz: 11.5 }); if (v) doc.teks(xV, y, v, { sz: pas(v, 11.5, false, R - xV) }); y += 18.3; });
      /* tabel nilai */
      var c0 = L, c1 = L + 31, c2 = R - 101, c3 = R, rh = 18.6, yT = y + 5.7, yy = yT, sz = 11.5, dy = 13.2;
      var hl = function (yv, lw) { doc.garis(c0, yv, c3, yv, lw || 0.7); }, vl = function (x, y1, y2, lw) { doc.garis(x, y1, x, y2, lw || 0.7); };
      hl(yy, 1);
      doc.teks((c0 + c1) / 2, yy + 15, 'No', { sz: sz, b: true, al: 'c' }); doc.teks((c1 + c2) / 2, yy + 15, 'MATA PELAJARAN', { sz: sz, b: true, al: 'c' }); doc.teks((c2 + c3) / 2, yy + 15, 'NILAI', { sz: sz, b: true, al: 'c' });
      vl(c1, yy, yy + 22); vl(c2, yy, yy + 22); yy += 22; hl(yy, 1.2);
      ['A', 'B'].forEach(function (g) {
        var judul = (d.kelompok || {})[g] || g;
        doc.teks(c0 + 6, yy + dy, judul, { sz: pas(judul, sz, true, c2 - c0 - 10), b: true }); vl(c2, yy, yy + rh); yy += rh; hl(yy);
        d.mapel.filter(function (m) { return m.kel === g; }).forEach(function (m, i) {
          doc.teks((c0 + c1) / 2, yy + dy, String(i + 1), { sz: sz, al: 'c' }); doc.teks(c1 + 8, yy + dy, m.nama, { sz: pas(m.nama, sz, false, c2 - c1 - 14) });
          doc.teks((c2 + c3) / 2, yy + dy, koma2(h.nilai[m.kode]), { sz: sz, al: 'c' });
          vl(c1, yy, yy + rh); vl(c2, yy, yy + rh); yy += rh; hl(yy);
        });
      });
      doc.teks((c0 + c2) / 2, yy + 14, 'Rata rata', { sz: sz, b: true, al: 'c' }); doc.teks((c2 + c3) / 2, yy + 14, koma2(h.rata), { sz: sz, b: true, al: 'c' });
      vl(c2, yy, yy + 20); yy += 20; hl(yy, 1); vl(c0, yT, yy, 1); vl(c3, yT, yy, 1);
      /* tanda tangan kepala sekolah + bingkai pas foto 3 x 4 cm (85 x 113 pt) */
      var xs = L + 362, fw = 85.04, fh = 113.39, fx = L + 220, fy = yy + 18, tgl = (a.kota ? a.kota + ', ' : '') + tglIndo(a.tglCetak || isoHariIni());
      doc.teks(xs, yy + 27, tgl, { sz: pas(tgl, 11.5, false, R - xs) }); doc.teks(xs, yy + 43, 'Kepala Sekolah,', { sz: 11.5 });
      doc.kotak(fx, fy, fw, fh, { lw: 0.7 });
      doc.teks(fx + fw / 2, fy + fh / 2 - 2, 'Pas Foto', { sz: 8, b: 'h', al: 'c', warna: '9CA3AF' }); doc.teks(fx + fw / 2, fy + fh / 2 + 9, '3 x 4', { sz: 8, b: 'h', al: 'c', warna: '9CA3AF' });
      if (a.kepsek) doc.teks(xs, fy + fh - 1, a.kepsek, { sz: pas(a.kepsek, 11.5, true, R - xs), b: true });
    });
    return doc;
  }
  var UK_TR = [609.45, 935.43];
  function transkripPDF(d, daftar) { return tataTranskrip(new PDF(UK_TR[0], UK_TR[1]), d, daftar).selesai(); }
  function transkripSVG(d, s) { return { w: UK_TR[0], h: UK_TR[1], kertas: 'F4', hal: tataTranskrip(new SVGDok(UK_TR[0], UK_TR[1]), d, [s]).selesai() }; }
  function rekapTranskripXLSX(d, bobot) {
    bobot = bobot || d.bobot;
    var lbl = d.label || d.kelas, ws = new Lembar('Rekap NILAI ' + lbl), nm = d.mapel.length, nk = 5 + nm, kp = { garis: true, b: true, al: 'c', isi: 'EAF1FF', wrap: true };
    ws.lebar = [5, 13, 30, 10].concat(d.mapel.map(function () { return 8.5; })).concat([10]); ws.cetak.orientasi = 'landscape'; ws.cetak.kertas = 14; ws.beku = [4, 3];
    ws.kotak(0, 0, 0, nk - 1, 'REKAP NILAI TRANSKRIP ' + (d.semua ? '' : 'KELAS ') + String(lbl).toUpperCase() + ' TAHUN PELAJARAN ' + d.tahun, { b: true, sz: 12, al: 'c' });
    ws.kotak(1, 0, 1, nk - 1, 'Bobot semester 1 sampai 6 = ' + bobot.join(' : ') + '. NILAI = jumlah (bobot x nilai semester) dibagi jumlah bobot semester yang terisi.', { sz: 9, al: 'c' });
    ['No', 'NISN', 'Nama Siswa', 'Kelas'].forEach(function (t, i) { ws.set(3, i, t, kp); });
    d.mapel.forEach(function (m, i) { ws.set(3, 4 + i, m.singkat, kp); }); ws.set(3, nk - 1, 'Rata-rata', kp); ws.tinggi[3] = 30;
    d.siswa.forEach(function (s, i) {
      var r = 4 + i, h = hitungTranskrip(d, s, bobot), n = { garis: true, al: 'c', num: '0.00' };
      ws.set(r, 0, i + 1, { garis: true, al: 'c' }); ws.set(r, 1, String(s.nisnAsli !== undefined ? s.nisnAsli : s.nisn), { garis: true, num: '@' }); ws.set(r, 2, s.nama, { garis: true }); ws.set(r, 3, s.kelas || d.kelas, { garis: true, al: 'c' });
      d.mapel.forEach(function (m, j) { var v = h.nilai[m.kode]; ws.set(r, 4 + j, v === null ? '' : v, n); });
      ws.set(r, nk - 1, h.rata === null ? '' : h.rata, { garis: true, al: 'c', num: '0.00', b: true });
    });
    var r0 = 5 + d.siswa.length; ws.set(r0, 0, 'Keterangan:', { b: true, sz: 9 });
    d.mapel.forEach(function (m, j) { ws.set(r0 + 1 + Math.floor(j / 2), j % 2 ? 9 : 1, m.singkat + ' = ' + m.nama, { sz: 9 }); });
    return buatXLSX([ws]);
  }

  /* ===================== v1.18.2 · Baca berkas .xlsx (impor template transkrip) =====================
     Pembaca ZIP + inflate (RFC 1951) murni JS, jadi jalan di semua peramban tanpa pustaka luar. */
  var INF_LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258],
    INF_LE = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0],
    INF_DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577],
    INF_DE = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
  function inflateRaw(src) {
    var out = new Uint8Array(Math.max(4096, src.length * 5)), op = 0, pos = 0, buf = 0, cnt = 0;
    var muat = function (n) { if (op + n <= out.length) return; var nb = new Uint8Array(Math.max(out.length * 2, op + n + 4096)); nb.set(out.subarray(0, op)); out = nb; };
    var bit = function (n) { while (cnt < n) { if (pos >= src.length) throw new Error('Berkas Excel rusak (data terpotong).'); buf |= src[pos++] << cnt; cnt += 8; } var v = buf & ((1 << n) - 1); buf >>>= n; cnt -= n; return v; };
    var buat = function (len, n) { var c = new Uint16Array(16), sy = new Uint16Array(n), of = new Uint16Array(16), i; for (i = 0; i < n; i++) c[len[i]]++; c[0] = 0; for (i = 1; i < 16; i++) of[i] = of[i - 1] + c[i - 1]; for (i = 0; i < n; i++) if (len[i]) sy[of[len[i]]++] = i; return { c: c, s: sy }; };
    var kode = function (h) { var code = 0, first = 0, idx = 0; for (var l = 1; l < 16; l++) { code |= bit(1); var c = h.c[l]; if (code - c < first) return h.s[idx + (code - first)]; idx += c; first = (first + c) << 1; code <<= 1; } throw new Error('Berkas Excel rusak (kode tidak valid).'); };
    var tetapL = null, tetapD = null, akhir;
    do {
      akhir = bit(1); var jenis = bit(2);
      if (jenis === 0) {
        buf = 0; cnt = 0; if (pos + 4 > src.length) throw new Error('Berkas Excel rusak.');
        var n = src[pos] | (src[pos + 1] << 8); pos += 4; muat(n); out.set(src.subarray(pos, pos + n), op); op += n; pos += n; continue;
      }
      var lit, dis;
      if (jenis === 1) {
        if (!tetapL) { var a = new Uint8Array(288), i; for (i = 0; i < 288; i++) a[i] = i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8; tetapL = buat(a, 288); var b5 = new Uint8Array(30); for (i = 0; i < 30; i++) b5[i] = 5; tetapD = buat(b5, 30); }
        lit = tetapL; dis = tetapD;
      } else if (jenis === 2) {
        var nl = bit(5) + 257, nd = bit(5) + 1, nc = bit(4) + 4, urut = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15], pj = new Uint8Array(19), j;
        for (j = 0; j < nc; j++) pj[urut[j]] = bit(3);
        var hk = buat(pj, 19), ln = new Uint8Array(nl + nd), k = 0;
        while (k < nl + nd) {
          var sy = kode(hk);
          if (sy < 16) ln[k++] = sy;
          else { var ul = 0, rep; if (sy === 16) { if (!k) throw new Error('Berkas Excel rusak.'); ul = ln[k - 1]; rep = 3 + bit(2); } else if (sy === 17) rep = 3 + bit(3); else rep = 11 + bit(7); if (k + rep > nl + nd) throw new Error('Berkas Excel rusak.'); while (rep--) ln[k++] = ul; }
        }
        lit = buat(ln.subarray(0, nl), nl); dis = buat(ln.subarray(nl), nd);
      } else throw new Error('Berkas Excel rusak (blok tidak dikenal).');
      for (;;) {
        var s = kode(lit);
        if (s < 256) { muat(1); out[op++] = s; }
        else if (s === 256) break;
        else {
          s -= 257; if (s >= 29) throw new Error('Berkas Excel rusak.');
          var len = INF_LB[s] + bit(INF_LE[s]), ds = kode(dis); if (ds >= 30) throw new Error('Berkas Excel rusak.');
          var dist = INF_DB[ds] + bit(INF_DE[ds]); if (dist > op) throw new Error('Berkas Excel rusak.');
          muat(len); for (var q = 0; q < len; q++) { out[op] = out[op - dist]; op++; }
        }
      }
    } while (!akhir);
    return out.subarray(0, op);
  }
  function utf8Baca(u8) { if (typeof TextDecoder !== 'undefined') return new TextDecoder('utf-8').decode(u8); var s = ''; for (var i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); try { return decodeURIComponent(escape(s)); } catch (e) { return s; } }
  function bukaZip(u8) {
    if (u8.length < 22) throw new Error('Berkas terlalu kecil, bukan berkas Excel .xlsx.');
    if (u8[0] === 0xD0 && u8[1] === 0xCF) throw new Error('Ini berkas Excel lama (.xls). Buka di Excel lalu simpan ulang sebagai .xlsx (Excel Workbook).');
    var dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), e = -1, i;
    for (i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
    if (e < 0) throw new Error('Berkas bukan Excel .xlsx. Simpan dari Excel dengan format Excel Workbook (.xlsx).');
    var n = dv.getUint16(e + 10, true), off = dv.getUint32(e + 16, true), isi = {};
    for (i = 0; i < n; i++) {
      if (off + 46 > u8.length || dv.getUint32(off, true) !== 0x02014b50) throw new Error('Berkas Excel rusak (daftar isi tidak terbaca).');
      var fl = dv.getUint16(off + 8, true), met = dv.getUint16(off + 10, true), cs = dv.getUint32(off + 20, true), nl = dv.getUint16(off + 28, true), xl = dv.getUint16(off + 30, true), cl = dv.getUint16(off + 32, true), lo = dv.getUint32(off + 42, true);
      isi[utf8Baca(u8.subarray(off + 46, off + 46 + nl)).replace(/\\/g, '/')] = { met: met, cs: cs, lo: lo, kunci: fl & 1 };
      off += 46 + nl + xl + cl;
    }
    return {
      ada: function (nm) { return !!isi[nm]; },
      teks: function (nm) {
        var f = isi[nm]; if (!f) return null;
        if (f.kunci) throw new Error('Berkas Excel dikunci dengan kata sandi. Hapus kata sandinya lalu simpan ulang.');
        var d0 = f.lo + 30 + dv.getUint16(f.lo + 26, true) + dv.getUint16(f.lo + 28, true), raw = u8.subarray(d0, d0 + f.cs);
        if (f.met === 0) return utf8Baca(raw); if (f.met === 8) return utf8Baca(inflateRaw(raw));
        throw new Error('Kompresi berkas Excel tidak didukung. Simpan ulang dari Excel sebagai .xlsx.');
      }
    };
  }
  function xmlTeks(s) { return String(s).replace(/&(#x[0-9a-fA-F]+|#\d+|lt|gt|amp|quot|apos);/g, function (m, k) { return k === 'lt' ? '<' : k === 'gt' ? '>' : k === 'amp' ? '&' : k === 'quot' ? '"' : k === 'apos' ? "'" : String.fromCharCode(k[1] === 'x' ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10)); }); }
  function xmlAtr(tag, nama) { var m = new RegExp('\\s' + nama.replace(':', '\\:') + '="([^"]*)"').exec(tag); return m ? xmlTeks(m[1]) : null; }
  function gabungT(xml) { var s = '', re = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>|<t(?:\s[^>]*)?\/>/g, m; xml = xml.replace(/<rPh\b[\s\S]*?<\/rPh>/g, ''); while ((m = re.exec(xml))) s += m[1] ? xmlTeks(m[1]) : ''; return s; }
  /* hasil: [{ nama, baris: [[nilai sel...], ...] }]  (angka tetap Number, teks String, kosong '') */
  function bacaXLSX(data) {
    var u8 = data instanceof Uint8Array ? data : new Uint8Array(data), z = bukaZip(u8);
    var wb = z.teks('xl/workbook.xml'); if (!wb) throw new Error('Berkas bukan Excel .xlsx (workbook tidak ditemukan).');
    var rels = z.teks('xl/_rels/workbook.xml.rels') || '', target = {}, ssPath = 'xl/sharedStrings.xml', m, re = /<Relationship\b[^>]*>/g;
    while ((m = re.exec(rels))) { var id = xmlAtr(m[0], 'Id'), tg = xmlAtr(m[0], 'Target') || '', tp = xmlAtr(m[0], 'Type') || ''; tg = tg.charAt(0) === '/' ? tg.slice(1) : 'xl/' + tg.replace(/^\.\//, ''); target[id] = tg; if (/sharedStrings$/.test(tp)) ssPath = tg; }
    var ss = [], sx = z.ada(ssPath) ? z.teks(ssPath) : '', re2 = /<si>([\s\S]*?)<\/si>|<si\/>/g;
    while ((m = re2.exec(sx))) ss.push(m[1] ? gabungT(m[1]) : '');
    var out = [], re3 = /<sheet\b[^>]*>/g;
    while ((m = re3.exec(wb))) {
      var nm = xmlAtr(m[0], 'name') || 'Sheet', rid = xmlAtr(m[0], 'r:id'), p = target[rid] || ('xl/worksheets/sheet' + (out.length + 1) + '.xml');
      var xs = z.ada(p) ? z.teks(p) : null; if (xs === null) continue;
      var baris = [], rr = 0, mr, reR = /<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g;
      var sd = /<sheetData\s*\/>/.test(xs) ? '' : ((/<sheetData>([\s\S]*?)<\/sheetData>/.exec(xs) || [])[1] || '');
      while ((mr = reR.exec(sd))) {
        var nr = +(xmlAtr('<r ' + mr[1], 'r') || (rr + 1)); rr = nr; var row = [], cc = 0, mc, reC = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g, isiR = mr[2] || '';
        while ((mc = reC.exec(isiR))) {
          var at = '<c ' + mc[1], ref = xmlAtr(at, 'r'), t = xmlAtr(at, 't') || 'n', badan = mc[2] || '', ci = cc;
          if (ref) { var hs = /^([A-Z]+)/.exec(ref); if (hs) { ci = 0; for (var q = 0; q < hs[1].length; q++) ci = ci * 26 + hs[1].charCodeAt(q) - 64; ci--; } }
          cc = ci + 1;
          var vm = /<v(?:\s[^>]*)?>([\s\S]*?)<\/v>/.exec(badan), v = vm ? xmlTeks(vm[1]) : '';
          var nilai = t === 's' ? (ss[+v] === undefined ? '' : ss[+v]) : t === 'inlineStr' ? gabungT(badan) : t === 'str' || t === 'e' ? v : t === 'b' ? (v === '1' ? 'TRUE' : v ? 'FALSE' : '') : v === '' ? '' : (isFinite(+v) ? +v : v);
          row[ci] = nilai;
        }
        for (var w = 0; w < row.length; w++) if (row[w] === undefined) row[w] = '';
        baris[nr - 1] = row;
      }
      for (var y = 0; y < baris.length; y++) if (!baris[y]) baris[y] = [];
      out.push({ nama: nm, baris: baris });
    }
    if (!out.length) throw new Error('Tidak ada sheet yang terbaca di berkas Excel ini.');
    return out;
  }

  /* ---------- tanggal bebas → ISO (dipakai input & impor). 06-06-2008, 6/6/2008, 2008-06-06, 6 Juni 2008; null = tidak valid */
  function tglIso(t) {
    t = String(t === null || t === undefined ? '' : t).trim(); if (!t) return '';
    var p2 = function (n) { return (n < 10 ? '0' : '') + n; }, jadi = function (y, mo, d) { y = +y; mo = +mo; d = +d; var dt = new Date(y, mo - 1, d); return dt.getFullYear() === y && dt.getMonth() === mo - 1 && dt.getDate() === d && y >= 1950 && y <= 2100 ? y + '-' + p2(mo) + '-' + p2(d) : null; };
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T].*)?$/.exec(t); if (m) return jadi(m[1], m[2], m[3]);
    m = /^(\d{1,2})[\/\-. ](\d{1,2})[\/\-. ](\d{4})$/.exec(t); if (m) return jadi(m[3], m[2], m[1]);
    m = /^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/.exec(t);
    if (m) { var b = ['jan', 'feb', 'mar', 'apr', 'mei', 'jun', 'jul', 'agu', 'sep', 'okt', 'nov', 'des'], k = m[2].toLowerCase().slice(0, 3).replace('may', 'mei').replace('aug', 'agu').replace('oct', 'okt').replace('dec', 'des'), i = b.indexOf(k); return i < 0 ? null : jadi(m[3], i + 1, m[1]); }
    return null;
  }
  function tglSerial(n) { var dt = new Date(Date.UTC(1899, 11, 30) + Math.round(n) * 86400000); return dt.getUTCFullYear() + '-' + ('0' + (dt.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + dt.getUTCDate()).slice(-2); }
  function tglTampil(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? m[3] + '-' + m[2] + '-' + m[1] : ''; }

  /* ---------- Template Excel transkrip: Petunjuk + Semester 1–6 + Data Siswa (terisi nilai yang sudah ada) */
  var TR_ANGKA_X = { X: '10', XI: '11', XII: '12' };
  function nisnTr(s) { return s.nisnAsli !== undefined ? s.nisnAsli : s.nisn; }
  function templateTranskripXLSX(d) {
    var M = d.mapel, n = d.siswa.length, kp = { garis: true, b: true, al: 'c', isi: 'EAF1FF', wrap: true }, kunciG = { garis: true, isi: 'F2F4F7', num: '@' }, lembar = [];
    var pt = new Lembar('Petunjuk'); pt.lebar = [4, 16, 26, 26, 12]; pt.tanpaGrid = true;
    var r = 0;
    var lbl = String(d.label || d.kelas).toUpperCase();
    pt.kotak(r, 0, r, 4, 'TEMPLATE TRANSKRIP NILAI · ' + (d.semua ? '' : 'KELAS ') + lbl + ' · TAHUN PELAJARAN ' + d.tahun, { b: true, sz: 13 }); pt.tinggi[r] = 22; r += 2;
    pt.set(r++, 0, 'Cara mengisi', { b: true, sz: 11 });
    ['Isi nilai di sheet Semester 1 sampai Semester 6. Nilai 0 sampai 100, boleh desimal (mis. 83,16).',
      'Kosongkan mapel yang tidak diajarkan pada semester itu. Semester yang kosong tidak ikut dihitung.',
      'Jangan mengubah nama sheet, baris judul kolom, NIS, NISN, nama, dan kelas siswa. Siswa dicocokkan dari NISN, NIS, atau nama.',
      'Sheet Data Siswa untuk tempat lahir, tanggal lahir (tulis seperti 12 Desember 2000), dan nomor ijazah. Nomor transkrip sama untuk semua siswa dan diatur admin di Pengaturan Cetak.',
      'Simpan berkas, lalu buka menu Transkrip Nilai, klik Impor Excel, dan pilih berkas ini. Aplikasi menampilkan ringkasan sebelum menyimpan.',
      'Kotak yang dibiarkan kosong di Excel tidak menghapus nilai atau data yang sudah ada di aplikasi.'].forEach(function (t, i) { pt.set(r, 0, (i + 1) + '.', { al: 'r', va: 't' }); pt.kotak(r, 1, r, 4, t, { wrap: true, va: 't' }); pt.tinggi[r] = 30; r++; });
    r++; ['Semester', 'Kelas', 'Periode', 'Bobot'].forEach(function (t, i) { pt.set(r, i + 1, t, kp); }); r++;
    d.periodeSmt.forEach(function (p, i) { var g = { garis: true, al: 'c' }; pt.set(r, 1, 'Semester ' + p.smt, g); pt.set(r, 2, 'Kelas ' + TR_ANGKA_X[p.tingkat] + ' (' + p.tingkat + ')', g); pt.set(r, 3, p.semester + ' ' + p.tahun, g); pt.set(r, 4, Number(d.bobot[i]) || 0, g); r++; });
    r++; ['Singkatan', 'Mata Pelajaran', '', 'Kelompok'].forEach(function (t, i) { if (i === 1) pt.kotak(r, 2, r, 3, t, kp); else if (i !== 2) pt.set(r, i + 1, t, kp); }); r++;
    M.forEach(function (m) { pt.set(r, 1, m.singkat, { garis: true, al: 'c', b: true }); pt.kotak(r, 2, r, 3, m.nama, { garis: true }); pt.set(r, 4, m.kel, { garis: true, al: 'c' }); r++; });
    lembar.push(pt);
    d.periodeSmt.forEach(function (p, j) {
      var ws = new Lembar('Semester ' + p.smt), K0 = 5, nk = K0 + M.length;
      ws.lebar = [5, 13, 14, 30, 10].concat(M.map(function () { return 8; })); ws.cetak.orientasi = 'landscape'; ws.cetak.kertas = 14; ws.beku = [4, K0];
      ws.kotak(0, 0, 0, nk - 1, 'NILAI SEMESTER ' + p.smt + ' · KELAS ' + TR_ANGKA_X[p.tingkat] + ' (' + p.tingkat + ') ' + p.semester.toUpperCase() + ' ' + p.tahun + ' · ' + lbl, { b: true, sz: 12, al: 'c' });
      ws.kotak(1, 0, 1, nk - 1, 'Isi nilai 0–100 (boleh desimal). Kosongkan mapel yang tidak diajarkan di semester ini. Kolom abu-abu jangan diubah.', { sz: 9, al: 'c', i: true });
      ws.kotak(2, 0, 2, K0 - 1, '', { garis: true });
      ['A', 'B'].forEach(function (g) { var idx = M.map(function (m, i) { return m.kel === g ? i : -1; }).filter(function (i) { return i >= 0; }); if (idx.length) ws.kotak(2, K0 + idx[0], 2, K0 + idx[idx.length - 1], d.kelompok[g], { garis: true, b: true, al: 'c', isi: g === 'A' ? 'DBEAFE' : 'FEF3C7', sz: 9 }); });
      ['No', 'NIS', 'NISN', 'Nama Siswa', 'Kelas'].forEach(function (t, i) { ws.set(3, i, t, kp); });
      M.forEach(function (m, i) { ws.set(3, K0 + i, m.singkat, kp); }); ws.tinggi[3] = 24;
      d.siswa.forEach(function (s, i) {
        var rr = 4 + i, nl = s.nilai[j] || {};
        ws.set(rr, 0, i + 1, { garis: true, al: 'c', isi: 'F2F4F7' }); ws.set(rr, 1, String(s.nis || ''), kunciG); ws.set(rr, 2, String(nisnTr(s) || ''), kunciG); ws.set(rr, 3, s.nama, { garis: true, isi: 'F2F4F7' }); ws.set(rr, 4, s.kelas || d.kelas, { garis: true, al: 'c', isi: 'F2F4F7' });
        M.forEach(function (m, c) { var v = nl[m.kode]; ws.set(rr, K0 + c, v === undefined || v === null || v === '' ? '' : Number(v), { garis: true, al: 'c' }); });
      });
      if (n) ws.validasi = [{ ref: kol(K0) + '5:' + kol(nk - 1) + (4 + n), min: 0, maks: 100, judul: 'Nilai tidak valid', pesan: 'Isi angka 0 sampai 100 (boleh desimal), atau kosongkan.' }];
      lembar.push(ws);
    });
    var F = [['Tempat Lahir', 'tempatLahir', 22], ['Tanggal Lahir (mis. 12 Desember 2000)', 'tanggalLahir', 24], ['Nomor Ijazah', 'noIjazah', 24]];
    var dt = new Lembar('Data Siswa'); dt.lebar = [5, 13, 14, 30, 10].concat(F.map(function (f) { return f[2]; })); dt.cetak.orientasi = 'landscape'; dt.cetak.kertas = 14; dt.beku = [3, 5];
    dt.kotak(0, 0, 0, 4 + F.length, 'DATA SISWA TRANSKRIP · ' + lbl + ' · ' + d.tahun, { b: true, sz: 12, al: 'c' });
    dt.kotak(1, 0, 1, 4 + F.length, 'Tanggal lahir ditulis seperti 12 Desember 2000. Nomor transkrip sama untuk semua siswa dan diatur di Pengaturan Cetak.', { sz: 9, al: 'c', i: true });
    ['No', 'NIS', 'NISN', 'Nama Siswa', 'Kelas'].concat(F.map(function (f) { return f[0]; })).forEach(function (t, i) { dt.set(2, i, t, kp); }); dt.tinggi[2] = 30;
    d.siswa.forEach(function (s, i) {
      var rr = 3 + i; dt.set(rr, 0, i + 1, { garis: true, al: 'c', isi: 'F2F4F7' }); dt.set(rr, 1, String(s.nis || ''), kunciG); dt.set(rr, 2, String(nisnTr(s) || ''), kunciG); dt.set(rr, 3, s.nama, { garis: true, isi: 'F2F4F7' }); dt.set(rr, 4, s.kelas || d.kelas, { garis: true, al: 'c', isi: 'F2F4F7' });
      F.forEach(function (f, c) { var v = f[1] === 'tanggalLahir' ? tglIndo(s.tanggalLahir) : s[f[1]] || ''; dt.set(rr, 5 + c, v, { garis: true, num: '@' }); });
    });
    lembar.push(dt);
    return buatXLSX(lembar);
  }

  /* ---------- Cocokkan isi berkas Excel dengan kelas transkrip. Tidak menulis apa pun.
     Kotak kosong di Excel tidak menghapus nilai lama. Hasil: { nilaiSmt, identitas, ringkas, data, peringatan, dikenali } */
  function imporTranskrip(d, buku) {
    var M = d.mapel, normH = function (t) { return String(t === null || t === undefined ? '' : t).toUpperCase().replace(/[^A-Z0-9]/g, ''); };
    var normN = function (t) { return String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); };
    var petaM = {}; M.forEach(function (m) { [m.kode, m.singkat, m.nama].forEach(function (t) { petaM[normH(t)] = m.kode; }); });
    var keS = { nisn: {}, nis: {}, kunci: {}, nama: {} }, ganda = {};
    d.siswa.forEach(function (s) { var a = normH(nisnTr(s)); if (a) keS.nisn[a] = s; if (s.nis) keS.nis[normH(s.nis)] = s; keS.kunci[normH(s.nisn)] = s; var nn = normN(s.nama); if (keS.nama[nn]) ganda[nn] = 1; keS.nama[nn] = s; });
    var cariS = function (nisn, nis, nama) {
      var a = normH(nisn), b = normH(nis), c = normN(nama);
      return (a && (keS.nisn[a] || keS.kunci[a])) || (b && (keS.nis[b] || keS.kunci[b])) || (c && !ganda[c] && keS.nama[c]) || null;
    };
    var teks = function (v) { return v === null || v === undefined ? '' : typeof v === 'number' ? (Math.abs(v) >= 1e15 ? v.toFixed(0) : String(v)) : String(v).trim(); };
    var per = [], peringatan = [], dikenali = 0, dataP = { siswa: 0, isian: 0, sama: 0 }, ident = {}, tambah = function (t) { if (peringatan.length < 60) peringatan.push(t); };
    var nilaiBaru = {};   /* smt → kunci → { kode: v } */
    buku.forEach(function (sh) {
      var nm = String(sh.nama || '').trim(), ms = /semester\s*([1-6])\b/i.exec(nm) || /^s(?:mt|em)?\.?\s*([1-6])$/i.exec(nm), adalahData = !ms && /data/i.test(nm);
      if (!ms && !adalahData) return;
      var B = sh.baris || [], hr = -1, i, c;
      for (i = 0; i < Math.min(B.length, 20); i++) if ((B[i] || []).some(function (v) { var h = normH(v); return h === 'NAMASISWA' || h === 'NAMA' || h === 'NAMAPESERTADIDIK' || h === 'NAMASISWAI'; })) { hr = i; break; }
      if (hr < 0) { tambah('Sheet "' + nm + '" dilewati: baris judul kolom (Nama Siswa) tidak ditemukan.'); return; }
      var H = B[hr].map(normH), kNama = -1, kNis = -1, kNisn = -1, kol = {};
      H.forEach(function (h, j) {
        if (kNama < 0 && /^NAMA/.test(h)) kNama = j;
        else if (h === 'NISN' || h === 'NOMORINDUKSISWANASIONAL') kNisn = j;
        else if (h === 'NIS' || h === 'NOMORINDUKSISWA' || h === 'NOINDUK' || h === 'NOMORINDUK') kNis = j;
        else if (ms && petaM[h] && !kol[petaM[h]]) kol[petaM[h]] = j;
        else if (adalahData) { if (/^TEMPAT/.test(h) && !/TANGGAL/.test(h)) kol.tempatLahir = j; else if (/^(TANGGAL|TGL)LAHIR/.test(h)) kol.tanggalLahir = j; else if (/IJAZAH/.test(h)) kol.noIjazah = j; }
      });
      if (!Object.keys(kol).length) { tambah('Sheet "' + nm + '" dilewati: tidak ada kolom ' + (ms ? 'mapel transkrip' : 'data siswa') + ' yang dikenali.'); return; }
      dikenali++;
      var smt = ms ? +ms[1] : 0, tak = 0, jml = 0;
      for (i = hr + 1; i < B.length; i++) {
        var row = B[i] || [], nama = teks(row[kNama]), nisn = kNisn >= 0 ? teks(row[kNisn]) : '', nis = kNis >= 0 ? teks(row[kNis]) : '';
        var adaIsi = Object.keys(kol).some(function (k) { return teks(row[kol[k]]) !== ''; });
        if (!nama && !nisn && !nis) { if (adaIsi) { tak++; tambah('Sheet "' + nm + '" baris ' + (i + 1) + ': ada isian tanpa nama/NIS/NISN, dilewati.'); } continue; }
        var s = cariS(nisn, nis, nama);
        if (!s) { if (adaIsi) { tak++; tambah('Sheet "' + nm + '" baris ' + (i + 1) + ': siswa "' + (nama || nisn || nis) + '" tidak ada di ' + (d.semua ? 'kelas XII' : 'kelas ' + d.kelas) + ', dilewati.'); } continue; }
        if (ms) {
          var o = null;
          M.forEach(function (m) {
            if (kol[m.kode] === undefined) return; var v = row[kol[m.kode]], t = teks(v); if (t === '') return;
            var x = typeof v === 'number' ? v : Number(t.replace(/\s/g, '').replace(',', '.'));
            if (!isFinite(x) || x < 0 || x > 100 || !/^-?\d+([.,]\d+)?$/.test(typeof v === 'number' ? '0' : t.replace(/\s/g, ''))) { tambah(s.nama + ' · ' + m.singkat + ' semester ' + smt + ': "' + t + '" bukan nilai 0–100, dilewati.'); return; }
            o = o || ((nilaiBaru[smt] = nilaiBaru[smt] || {})[s.nisn] = (nilaiBaru[smt][s.nisn] || {})); o[m.kode] = bulat2(x); jml++;
          });
        } else {
          var cur = { tempatLahir: s.tempatLahir || '', tanggalLahir: s.tanggalLahir || '', noIjazah: s.noIjazah || '' }, ub = {}, adaB = false;
          ['tempatLahir', 'tanggalLahir', 'noIjazah'].forEach(function (f) {
            if (kol[f] === undefined) return; var v = row[kol[f]], t = teks(v); if (t === '') return;
            if (f === 'tanggalLahir') { var iso = typeof v === 'number' ? (v > 5000 && v < 80000 ? tglSerial(v) : null) : tglIso(t); if (!iso) { tambah(s.nama + ': tanggal lahir "' + t + '" tidak dikenali (tulis seperti 12 Desember 2000), dilewati.'); return; } t = iso; }
            if (f === 'tempatLahir') t = t.slice(0, 60); if (f === 'noIjazah') t = t.slice(0, 40); if (f === 'noTranskrip') t = t.slice(0, 80);
            dataP.isian++; if (t === cur[f]) { dataP.sama++; return; } ub[f] = t; adaB = true;
          });
          if (adaB) { ident[s.nisn] = Object.assign(ident[s.nisn] || {}, ub); }
        }
      }
      if (ms) per.push({ smt: smt, lembar: nm, jml: jml, tak: tak });
    });
    dataP.siswa = Object.keys(ident).length;
    /* bandingkan dengan nilai yang sudah ada → kirim objek semester lengkap (lama + baru) hanya untuk siswa yang berubah */
    var nilaiSmt = {}, ringkas = [];
    d.periodeSmt.forEach(function (p, j) {
      var nb = nilaiBaru[p.smt]; if (!nb) { if (per.some(function (x) { return x.smt === p.smt; })) ringkas.push({ smt: p.smt, p: p, siswa: 0, baru: 0, ubah: 0, sama: 0 }); return; }
      var rk = { smt: p.smt, p: p, siswa: 0, baru: 0, ubah: 0, sama: 0 };
      Object.keys(nb).forEach(function (k) {
        var s = keS.kunci[normH(k)], lama = (s && s.nilai[j]) || {}, gab = Object.assign({}, lama), beda = false;
        Object.keys(nb[k]).forEach(function (kd) { var v = nb[k][kd], l = lama[kd]; if (l === undefined || l === null || l === '') { rk.baru++; beda = true; } else if (Number(l) !== v) { rk.ubah++; beda = true; } else rk.sama++; gab[kd] = v; });
        if (beda) { (nilaiSmt[p.smt] = nilaiSmt[p.smt] || {})[k] = gab; rk.siswa++; }
      });
      ringkas.push(rk);
    });
    return { nilaiSmt: nilaiSmt, identitas: ident, ringkas: ringkas, data: dataP, peringatan: peringatan, dikenali: dikenali, ada: Object.keys(nilaiSmt).length > 0 || Object.keys(ident).length > 0 };
  }

  return { zip: zip, b64: b64, crc32: crc32, PDF: PDF, buatXLSX: buatXLSX, Lembar: Lembar, raportHTML: raportHTML, raportPDF: raportPDF, raportSVG: raportSVG, sampulHTML: sampulHTML, sampulPDF: sampulPDF, raportXLSX: raportXLSX, stsHTML: stsHTML, stsPDF: stsPDF, stsXLSX: stsXLSX, stsLegerXLSX: stsLegerXLSX, legerXLSX: legerXLSX, peringkatXLSX: peringkatXLSX, absensiXLSX: absensiXLSX, absenMapelXLSX: absenMapelXLSX, siswaXLSX: siswaXLSX,
    hitungTranskrip: hitungTranskrip, kurangTranskrip: kurangTranskrip, transkripPDF: transkripPDF, transkripSVG: transkripSVG, rekapTranskripXLSX: rekapTranskripXLSX, tglIndo: tglIndo, koma2: koma2,
    bacaXLSX: bacaXLSX, inflateRaw: inflateRaw, tglIso: tglIso, tglTampil: tglTampil, templateTranskripXLSX: templateTranskripXLSX, imporTranskrip: imporTranskrip };
})();
