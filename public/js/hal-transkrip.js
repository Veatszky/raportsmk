/* =====================================================================
   hal-transkrip.js · Transkrip Nilai kelas XII (hanya admin & wali kelas XII)
   Tab: Semester 1–6 (input nilai) · Bobot & Rekap NILAI · Data Siswa · Cetak Transkrip (F4 215 x 330 mm)
   NILAI = rata-rata berbobot semester yang terisi (Ekspor.hitungTranskrip), jadi pratinjau, PDF, dan rekap selalu sama.
   ===================================================================== */
var TR_TAB = [['s1', 'Semester 1'], ['s2', 'Semester 2'], ['s3', 'Semester 3'], ['s4', 'Semester 4'], ['s5', 'Semester 5'], ['s6', 'Semester 6'], ['bobot', 'Bobot & Rekap'], ['data', 'Data Siswa'], ['cetak', 'Cetak Transkrip']];
var TR_IKON = { bobot: 'percent', data: 'badge', cetak: 'print' }, TR_ANGKA = { X: '10', XI: '11', XII: '12' };
function trTahunOpsi() {
  var t = {}, out = [];
  [App.boot.periode.tahun].concat((App.boot.periode.daftar || []).map(function (p) { return p.tahun; })).forEach(function (x) { if (x && !t[x]) { t[x] = 1; out.push(x); } });
  return out;
}
function trKelas(tahun) {
  return Pilih.kelasWali(tahun).filter(function (n) { var k = tahun === App.boot.periode.tahun ? Pilih.kelasInfo(n) : null; return ((k && k.tingkat) || tingkatDariNama(n)) === 'XII'; });
}
/* teks tanggal bebas (06-06-2008, 6/6/2008, 2008-06-06, 6 Juni 2008) → ISO; null = tidak valid */
function trTglIso(t) {
  t = String(t || '').trim(); if (!t) return '';
  var p2 = function (n) { return (n < 10 ? '0' : '') + n; }, jadi = function (y, mo, d) { y = +y; mo = +mo; d = +d; var dt = new Date(y, mo - 1, d); return dt.getFullYear() === y && dt.getMonth() === mo - 1 && dt.getDate() === d && y >= 1950 && y <= 2100 ? y + '-' + p2(mo) + '-' + p2(d) : null; };
  var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t); if (m) return jadi(m[1], m[2], m[3]);
  m = /^(\d{1,2})[\/\-. ](\d{1,2})[\/\-. ](\d{4})$/.exec(t); if (m) return jadi(m[3], m[2], m[1]);
  m = /^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/.exec(t);
  if (m) { var b = ['jan', 'feb', 'mar', 'apr', 'mei', 'jun', 'jul', 'agu', 'sep', 'okt', 'nov', 'des'], k = m[2].toLowerCase().slice(0, 3).replace('may', 'mei').replace('aug', 'agu').replace('oct', 'okt').replace('dec', 'des'), i = b.indexOf(k); return i < 0 ? null : jadi(m[3], i + 1, m[1]); }
  return null;
}
function trTglTampil(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? m[3] + '-' + m[2] + '-' + m[1] : ''; }
function trAngka(v) { return v === undefined || v === null || v === '' ? '' : String(v).replace('.', ','); }

Router.daftar('transkrip', {
  judul: 'Transkrip Nilai', kerangka: 'tabel',
  param: function (q) {
    var st = HST.transkrip || {}, admin = Sesi.punya('admin'), tahun = admin ? (q.tahun || st.tahun || App.boot.periode.tahun) : App.boot.periode.tahun, kl = trKelas(tahun);
    var ada = function (t) { return TR_TAB.some(function (x) { return x[0] === t; }); };
    var kelas = kl.indexOf(q.kelas) >= 0 ? q.kelas : kl.indexOf(st.kelas) >= 0 ? st.kelas : kl[0] || '';
    return { tahun: tahun, kelas: kelas, kelasL: kl, tab: ada(q.tab) ? q.tab : ada(st.tab) ? st.tab : 's1', admin: admin, payload: { kelas: kelas, tahun: tahun } };
  },
  muat: function (q) { var x = this.param(q); return x.kelas ? [['transkrip.kelas', x.payload]] : []; },
  render: function (ctx) {
    var x = this.param(ctx.q), st = ctx.st; st.tahun = x.tahun; st.kelas = x.kelas; st.tab = x.tab;
    var filter = '<div class="kartu" style="margin-bottom:20px"><div class="filter">' + (x.admin ? bidang({ nama: 'tahun', label: 'Tahun Pelajaran', jenis: 'select', opsi: Pilih.opsi(trTahunOpsi(), x.tahun, function (t) { return t + (t === App.boot.periode.tahun ? ' (aktif)' : ''); }) }) : '') +
      bidang({ nama: 'kelas', label: 'Kelas XII', jenis: 'select', opsi: x.kelasL.length ? Pilih.opsi(x.kelasL, x.kelas) : '<option>Tidak ada kelas XII</option>' }) + '</div></div>';
    ctx.on('change', '.filter select', function (e, t) { Router.cekPenjaga().then(function (ok) { if (!ok) { Router.tampilkan({ diam: true }); return; } var q = { tahun: x.tahun, kelas: x.kelas, tab: x.tab }; q[t.name] = t.value; if (t.name === 'tahun') q.kelas = ''; Router.ke('transkrip', q); }); });
    if (!x.kelas) {
      ctx.el.innerHTML = judulHal('Transkrip Nilai') + filter + '<div class="kartu">' + kosong('Belum ada kelas XII', x.admin ? 'Buat kelas tingkat XII di menu Mapel, Kelas & Pengguna.' : 'Menu ini hanya untuk wali kelas XII.', 'school') + '</div>';
      return;
    }
    return Q('transkrip.kelas', x.payload).then(function (d) {
      if (ctx.basi()) return;
      var tabs = '<div class="tab-garis tab-gulir" role="tablist">' + TR_TAB.map(function (t) { return '<button role="tab" data-aksi="trTab" data-t="' + t[0] + '" class="' + (t[0] === x.tab ? 'aktif' : '') + '" aria-selected="' + (t[0] === x.tab) + '">' + (TR_IKON[t[0]] ? ikon(TR_IKON[t[0]], 'k') + ' ' : '') + t[1] + '</button>'; }).join('') + '</div>';
      var kepala = function (kanan) { return judulHal('Transkrip Nilai <span class="lencana">' + esc(d.kelas) + '</span>', 'Nilai semester 1–6, bobot, dan cetak transkrip kelas XII · ' + esc(d.tahun) + ' · kertas F4 (215 × 330 mm)', kanan) + filter + tabs; };
      ctx.aksi('trTab', function (e, t) { Router.cekPenjaga().then(function (ok) { if (ok) { st.tab = t.dataset.t; Router.ke('transkrip', { tahun: x.tahun, kelas: x.kelas, tab: t.dataset.t }); } }); });
      if (/^s[1-6]$/.test(x.tab)) TrHal.semester(ctx, d, x, +x.tab.slice(1), kepala);
      else if (x.tab === 'bobot') TrHal.bobot(ctx, d, x, kepala);
      else if (x.tab === 'data') TrHal.data(ctx, d, x, kepala);
      else TrHal.cetak(ctx, d, x, kepala);
      ctx.nanti(function () {                                       /* tab aktif digeser ke tengah bilah tab (HP) */
        var bar = $('.tab-gulir', ctx.el), akt = bar && $('.aktif', bar); if (!akt || bar.scrollWidth <= bar.clientWidth) return;
        var rb = bar.getBoundingClientRect(), ra = akt.getBoundingClientRect(); bar.scrollLeft += (ra.left + ra.width / 2) - (rb.left + rb.width / 2);
      });
    });
  }
});

/* navigasi & tempel blok dari Excel untuk kotak isian berbentuk kisi (data-r = baris siswa, data-c = kolom) */
function trKisi(ctx, pilih, setel, hp) {
  ctx.on('focus', pilih, function (e, t) { setTimeout(function () { if (t.select) t.select(); }, 0); });
  ctx.on('keydown', pilih, function (e, t) {
    var r = +t.dataset.r, c = +t.dataset.c, ke = null;
    if (e.key === 'Enter' && hp()) { var semua = $$(pilih + ':not(:disabled)', ctx.el), i = semua.indexOf(t); if (semua[i + 1]) { e.preventDefault(); semua[i + 1].focus(); } else t.blur(); return; }
    if (e.key === 'Enter' || e.key === 'ArrowDown') ke = [r + 1, c]; else if (e.key === 'ArrowUp') ke = [r - 1, c];
    else if (e.key === 'ArrowRight' && t.selectionStart === t.value.length) ke = [r, c + 1]; else if (e.key === 'ArrowLeft' && t.selectionStart === 0) ke = [r, c - 1];
    if (!ke) return; var n = $(pilih + '[data-r="' + ke[0] + '"][data-c="' + ke[1] + '"]', ctx.el); if (n) { e.preventDefault(); n.focus(); }
  });
  ctx.on('paste', pilih, function (e, t) {
    var teks = (e.clipboardData || window.clipboardData).getData('text'); if (!/[\t\n]/.test(teks.replace(/\s+$/, ''))) return;
    e.preventDefault(); var r0 = +t.dataset.r, c0 = +t.dataset.c, n = 0;
    teks.replace(/\r/g, '').replace(/\n+$/, '').split('\n').forEach(function (baris, i) { baris.split('\t').forEach(function (v, j) { var el = $(pilih + '[data-r="' + (r0 + i) + '"][data-c="' + (c0 + j) + '"]', ctx.el); if (el && !el.disabled) { setel(el, v.trim()); n++; } }); });
    toast(n + ' kotak ditempel dari clipboard.', 'info');
  });
}

var TrHal = {
  /* ---------- Semester 1–6: input nilai per mapel transkrip */
  semester: function (ctx, d, x, smt, kepala) {
    var j = smt - 1, ps = d.periodeSmt[j], M = d.mapel, draf = {}, asli = {}, ubah = {}, salah = {}, mq = window.matchMedia('(max-width: 767px)'), hp = mq.matches;
    var sig = function (o) { return M.map(function (m) { var v = o[m.kode]; return v === undefined || v === null ? '' : String(v); }).join('|'); };
    d.siswa.forEach(function (s) { draf[s.nisn] = Object.assign({}, s.nilai[j]); asli[s.nisn] = sig(draf[s.nisn]); });
    var rataSmt = function (o) { var a = M.map(function (m) { return o[m.kode]; }).filter(function (v) { return v !== undefined && v !== null && v !== ''; }); return a.length ? Ekspor.koma2(a.reduce(function (t, v) { return t + Number(v); }, 0) / a.length) : '–'; };
    var terisi = d.siswa.filter(function (s) { return Object.keys(s.nilai[j]).length; }).length;
    var sel = function (s, m, c, r) { return '<input class="sel-nilai" inputmode="decimal" enterkeyhint="next" autocomplete="off" aria-label="' + esc(m.nama + ' ' + s.nama) + '" data-r="' + r + '" data-c="' + c + '" value="' + esc(trAngka(draf[s.nisn][m.kode])) + '">'; };
    var tabel = function () {
      return '<div class="tabel-wadah" style="margin-top:14px;max-height:calc(100vh - 230px)"><table class="data tabel-nilai tabel-tr"><thead><tr><th class="lekat" style="width:44px">No</th><th class="lekat-2 kol-nama">Nama Siswa</th>' +
        M.map(function (m) { return '<th class="tengah kel-' + m.kel + '" title="' + esc(m.nama) + '">' + esc(m.singkat) + '</th>'; }).join('') + '<th class="na">Rata-rata</th></tr></thead><tbody>' +
        d.siswa.map(function (s, r) { return '<tr data-nisn="' + esc(s.nisn) + '"><td class="lekat redup">' + (r + 1) + '</td><td class="lekat-2 nama kol-nama"><b>' + esc(s.nama) + '</b><small>NISN ' + esc(s.nisn) + '</small></td>' + M.map(function (m, c) { return '<td class="tengah sel">' + sel(s, m, c, r) + '</td>'; }).join('') + '<td class="na" data-na>' + rataSmt(draf[s.nisn]) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    };
    var kartu = function () {
      return '<div class="nilai-hp">' + d.siswa.map(function (s, r) {
        return '<div class="kartu-siswa" data-nisn="' + esc(s.nisn) + '"><div class="ks-kepala"><span class="ks-no">' + (r + 1) + '</span><span class="ks-nama"><b>' + esc(s.nama) + '</b><small>NISN ' + esc(s.nisn) + '</small></span><span class="ks-na"><small>Rata-rata</small><b data-na>' + rataSmt(draf[s.nisn]) + '</b></span></div>' +
          '<div class="ks-isi">' + M.map(function (m, c) { return '<label class="ks-sel" title="' + esc(m.nama) + '"><span>' + esc(m.singkat) + '</span>' + sel(s, m, c, r) + '</label>'; }).join('') + '</div></div>';
      }).join('') + '</div>';
    };
    var legenda = '<div class="tr-legenda">' + ['A', 'B'].map(function (g) { return '<div><b>' + esc(d.kelompok[g]) + ':</b> ' + M.filter(function (m) { return m.kel === g; }).map(function (m) { return esc(m.singkat) + ' = ' + esc(m.nama); }).join(' · ') + '</div>'; }).join('') + '</div>';
    ctx.el.innerHTML = kepala() + '<div class="kartu rapat"><div class="kartu-kepala"><div><h3>Nilai Semester ' + smt + ' · ' + esc(d.kelas) + '</h3><p>Kelas ' + TR_ANGKA[ps.tingkat] + ' (' + ps.tingkat + '), semester ' + esc(ps.semester + ' ' + ps.tahun) + ' · ' + terisi + ' dari ' + d.siswa.length + ' siswa sudah terisi</p></div>' +
      (ps.adaRaport ? '<button class="btn kecil" data-aksi="dariRaport" title="Ambil Nilai Akhir raport SAS ' + esc(ps.semester + ' ' + ps.tahun) + ' yang ada di aplikasi">' + ikon('download', 'k') + ' Isi dari nilai raport</button>' : '') + '</div>' +
      '<div class="catatan">' + ikon('info') + '<span>Isi nilai 0–100, boleh 2 desimal (mis. 83,16). Kosongkan mapel yang tidak diajarkan di semester ini, karena semester kosong tidak ikut dihitung. Nilai bisa ditempel dari Excel: salin blok nilai lalu tekan Ctrl+V di kotak pertama.</span></div>' +
      '<div id="tanpaPeta"></div><div id="wTr"></div>' + legenda + '</div>' +
      '<div class="bilah-aksi"><div class="info" id="infoTr">' + ikon('check_circle', 'k') + ' Semua nilai tersimpan</div><button class="btn hantu" data-aksi="batal">Batal</button><button class="btn utama" data-aksi="simpan">' + ikon('save', 'k') + ' Simpan Nilai</button></div>';
    var w = $('#wTr', ctx.el), gambar = function () { hp = mq.matches; w.innerHTML = d.siswa.length ? (hp ? kartu() : tabel()) : '<div style="padding:16px 24px 24px">' + kosong('Belum ada siswa di kelas ini', '', 'group') + '</div>'; };
    var ganti = function () { if (ctx.basi()) { mq.removeEventListener('change', ganti); return; } if (mq.matches !== hp) gambar(); };
    if (mq.addEventListener) mq.addEventListener('change', ganti);
    gambar();
    var info = function () {
      var el = $('#infoTr', ctx.el), n = Object.keys(ubah).length, ns = Object.keys(salah).length; if (!el) return;
      el.className = 'info' + (n || ns ? ' ubah' : '');
      el.innerHTML = ns ? ikon('error', 'k') + ' <span style="color:var(--merah)">' + ns + ' nilai di luar rentang 0–100</span>' : n ? ikon('edit_note', 'k') + ' ' + n + ' siswa diubah · belum disimpan' : ikon('check_circle', 'k') + ' Semua nilai tersimpan';
    };
    var setel = function (inp, teks) {
      var r = +inp.dataset.r, m = M[+inp.dataset.c], s = d.siswa[r], o = draf[s.nisn], kk = s.nisn + '|' + m.kode, h = bacaNilai(teks), awal = s.nilai[j][m.kode];
      inp.value = teks;
      if (!h.ok) { salah[kk] = 1; inp.classList.add('salah'); }
      else { delete salah[kk]; inp.classList.remove('salah'); if (h.v === null) delete o[m.kode]; else o[m.kode] = h.v; }
      if (sig(o) !== asli[s.nisn]) ubah[s.nisn] = 1; else delete ubah[s.nisn];
      inp.classList.toggle('ubah', h.ok && String(h.v === null ? '' : h.v) !== String(awal === undefined ? '' : awal));
      var na = inp.closest('[data-nisn]').querySelector('[data-na]'); if (na) na.textContent = rataSmt(o);
      info();
    };
    Router.penjaga = function () { return Object.keys(ubah).length || Object.keys(salah).length ? 'Nilai semester ' + smt + ' belum disimpan. Tinggalkan halaman ini?' : null; };
    ctx.on('input', '.sel-nilai', function (e, t) { setel(t, t.value); });
    trKisi(ctx, '.sel-nilai', setel, function () { return hp; });
    ctx.aksi('simpan', function (e, btn) {
      if (Object.keys(salah).length) { toast('Perbaiki dulu nilai yang di luar rentang 0–100.', 'galat'); return; }
      var daftar = Object.keys(ubah); if (!daftar.length) { toast('Tidak ada perubahan.', 'info'); return; }
      var nilai = {}; daftar.forEach(function (n) { nilai[n] = draf[n]; });
      btn.classList.add('memuat');
      T('transkrip.simpan', { kelas: d.kelas, tahun: d.tahun, smt: smt, nilai: nilai }, { sesudah: [['transkrip.kelas', x.payload]] }).then(function (r) { Router.penjaga = null; toast(r.pesan); Router.muatUlang(); }, function (er) { btn.classList.remove('memuat'); galatToast(er); });
    });
    ctx.aksi('batal', function () {
      if (!Object.keys(ubah).length && !Object.keys(salah).length) { toast('Tidak ada perubahan.', 'info'); return; }
      konfirmasi('Buang perubahan?', 'Nilai semester ' + smt + ' yang belum disimpan dikembalikan seperti semula.', 'Buang', 'Lanjut mengisi', true).then(function (ok) { if (ok) { Router.penjaga = null; Router.tampilkan({ diam: true }); } });
    });
    ctx.aksi('dariRaport', function (e, btn) {
      btn.classList.add('memuat');
      Q('transkrip.dariRaport', { kelas: d.kelas, tahun: d.tahun, smt: smt }, { paksa: true }).then(function (h) {
        btn.classList.remove('memuat'); if (ctx.basi()) return;
        if (!h.jumlah) { toast('Belum ada nilai raport ' + h.sumber + ' untuk siswa kelas ini.', 'info'); return; }
        var n = 0, lewat = 0;
        d.siswa.forEach(function (s, r) {
          var src = h.nilai[s.nisn]; if (!src) return;
          M.forEach(function (m, c) {
            if (src[m.kode] === undefined) return;
            var cur = draf[s.nisn][m.kode]; if (cur !== undefined && cur !== null) { lewat++; return; }
            var el = $('.sel-nilai[data-r="' + r + '"][data-c="' + c + '"]', ctx.el); if (el) { setel(el, trAngka(src[m.kode])); n++; }
          });
        });
        toast(n ? n + ' nilai diisi dari raport ' + h.sumber + (lewat ? '. ' + lewat + ' kotak yang sudah terisi tidak diubah' : '') + '. Periksa lalu tekan Simpan Nilai.' : 'Semua kotak sudah terisi, tidak ada nilai yang diubah.', n ? '' : 'info');
        var tp = $('#tanpaPeta', ctx.el);
        if (tp) tp.innerHTML = h.tanpaPeta.length ? '<div class="catatan oranye" style="margin:12px 24px 0">' + ikon('info') + '<span>Mapel raport berikut tidak ada di daftar transkrip, jadi tidak diambil: ' + esc(h.tanpaPeta.join(', ')) + '.</span></div>' : '';
      }, function (er) { btn.classList.remove('memuat'); galatToast(er); });
    });
  },

  /* ---------- Bobot semester (admin) & rekap NILAI yang langsung dihitung ulang */
  bobot: function (ctx, d, x, kepala) {
    var b = d.bobot.slice(), admin = d.bisaAtur, M = d.mapel, salahB = {};
    var porsi = function () { var t = b.reduce(function (a, v) { return a + (Number(v) || 0); }, 0); return b.map(function (v) { return t ? (Number(v) || 0) / t * 100 : 0; }); };
    var berubah = function () { return b.join('|') !== d.bobot.join('|'); };
    var rekap = function () {
      return '<div class="tabel-wadah" style="max-height:calc(100vh - 220px)"><table class="data tabel-tr rekap-tr"><thead><tr><th class="lekat" style="width:44px">No</th><th class="lekat-2 kol-nama">Nama Siswa</th>' +
        M.map(function (m) { return '<th class="tengah kel-' + m.kel + '" title="' + esc(m.nama) + '">' + esc(m.singkat) + '</th>'; }).join('') + '<th class="na">Rata rata</th></tr></thead><tbody>' +
        d.siswa.map(function (s, r) {
          var h = Ekspor.hitungTranskrip(d, s, b);
          return '<tr><td class="lekat redup">' + (r + 1) + '</td><td class="lekat-2 nama kol-nama"><b>' + esc(s.nama) + '</b><small>NISN ' + esc(s.nisn) + '</small></td>' +
            M.map(function (m) { var v = h.nilai[m.kode]; return '<td class="tengah' + (v === null ? ' tr-kosong' : '') + '" title="' + esc(m.nama) + ': ' + h.smt[m.kode] + ' semester terisi">' + (v === null ? '–' : Ekspor.koma2(v)) + '</td>'; }).join('') +
            '<td class="na"><b>' + (h.rata === null ? '–' : Ekspor.koma2(h.rata)) + '</b></td></tr>';
        }).join('') + '</tbody></table></div>';
    };
    var p0 = porsi();
    ctx.el.innerHTML = kepala() + '<div class="kartu"><div class="kartu-kepala"><div><h3>Bobot Nilai Semester</h3><p>NILAI tiap mapel = jumlah (bobot × nilai semester) ÷ jumlah bobot semester yang terisi</p></div>' + (admin ? '' : '<span class="lencana abu">' + ikon('lock', 'k') + 'Diatur admin</span>') + '</div>' +
      '<div class="tr-bobot">' + d.periodeSmt.map(function (p, i) { return '<label class="tr-b"><span class="lbl">Semester ' + p.smt + '</span><small>Kelas ' + TR_ANGKA[p.tingkat] + ' · ' + esc(p.semester + ' ' + p.tahun) + '</small><input class="input" inputmode="decimal" autocomplete="off" data-b="' + i + '" value="' + esc(trAngka(b[i])) + '" aria-label="Bobot semester ' + p.smt + '"' + (admin ? '' : ' disabled') + '><small class="porsi" data-p="' + i + '">' + fmt.angka(p0[i], 1) + '%</small></label>'; }).join('') + '</div>' +
      '<div class="catatan" style="margin-top:16px">' + ikon('info') + '<span>Bobot boleh persen (mis. 10, 10, 15, 15, 25, 25) atau angka biasa (semua 1 = rata-rata biasa). Semester yang kosong untuk suatu mapel tidak ikut dihitung, jadi bobotnya otomatis terbagi ke semester yang terisi. Contoh: PKL hanya dinilai di semester 6, maka NILAI PKL = nilai semester 6.</span></div>' +
      (admin ? '<div class="baris" style="justify-content:flex-end;margin-top:16px;gap:12px"><span class="redup" id="infoBobot" style="margin-right:auto;font-size:13.5px"></span><button class="btn utama" data-aksi="simpanBobot">' + ikon('save', 'k') + ' Simpan Bobot</button></div>' : '') + '</div>' +
      '<div class="kartu rapat" style="margin-top:20px"><div class="kartu-kepala"><div><h3>Rekap NILAI Transkrip · ' + esc(d.kelas) + '</h3><p id="ketRekap">' + d.siswa.length + ' siswa · NILAI yang tampil di transkrip</p></div><button class="btn kecil" data-aksi="xlsRekap">' + ikon('grid_on', 'k') + ' Unduh Excel</button></div><div id="wRekap" style="margin-top:6px">' + (d.siswa.length ? rekap() : '<div style="padding:0 24px 24px">' + kosong('Belum ada siswa di kelas ini', '', 'group') + '</div>') + '</div></div>';
    var segar = function () {
      var p = porsi(); $$('[data-p]', ctx.el).forEach(function (el) { el.textContent = fmt.angka(p[+el.dataset.p], 1) + '%'; });
      if (d.siswa.length) $('#wRekap', ctx.el).innerHTML = rekap();
      var ib = $('#infoBobot', ctx.el), ns = Object.keys(salahB).length;
      if (ib) { ib.style.color = ns ? 'var(--merah)' : berubah() ? 'var(--biru)' : ''; ib.textContent = ns ? 'Bobot harus angka 0–100.' : berubah() ? 'Belum disimpan. Rekap di bawah sudah memakai bobot baru.' : ''; }
      $('#ketRekap', ctx.el).textContent = d.siswa.length + ' siswa · ' + (berubah() ? 'pratinjau dengan bobot yang belum disimpan' : 'NILAI yang tampil di transkrip');
    };
    var tunda = debounce(segar, 160);
    ctx.on('input', '[data-b]', function (e, t) {
      var i = +t.dataset.b, s = String(t.value).trim().replace(',', '.'), n = Number(s), ok = s !== '' && !isNaN(n) && n >= 0 && n <= 100;
      t.classList.toggle('salah', !ok); if (ok) { delete salahB[i]; b[i] = n; } else salahB[i] = 1;
      tunda();
    });
    Router.penjaga = function () { return admin && (berubah() || Object.keys(salahB).length) ? 'Bobot semester belum disimpan. Tinggalkan halaman ini?' : null; };
    ctx.aksi('simpanBobot', function (e, btn) {
      if (Object.keys(salahB).length) { toast('Bobot tiap semester harus angka 0–100.', 'galat'); return; }
      if (!b.some(function (v) { return v > 0; })) { toast('Minimal satu semester harus berbobot lebih dari 0.', 'galat'); return; }
      if (!berubah()) { toast('Tidak ada perubahan.', 'info'); return; }
      btn.classList.add('memuat');
      T('transkrip.atur', { bobot: b }, { sesudah: [['transkrip.kelas', x.payload]] }).then(function (r) { Router.penjaga = null; toast(r.pesan); Router.muatUlang(); }, function (er) { btn.classList.remove('memuat'); galatToast(er); });
    });
    ctx.aksi('xlsRekap', function (e, btn) { btn.classList.add('memuat'); setTimeout(function () { unduhBerkas(namaBerkas('Rekap NILAI Transkrip ' + d.kelas + ' ' + d.tahun.replace('/', '-')) + '.xlsx', Ekspor.rekapTranskripXLSX(d, b), MIME_XLSX); btn.classList.remove('memuat'); toast('Rekap NILAI diunduh.'); }, 20); });
  },

  /* ---------- Data siswa transkrip: tempat & tanggal lahir, nomor ijazah, nomor transkrip */
  data: function (ctx, d, x, kepala) {
    var F = [['tempatLahir', 'Tempat Lahir', 'mis. Tangerang'], ['tanggalLahir', 'Tanggal Lahir', 'hh-bb-tttt'], ['noIjazah', 'Nomor Ijazah', 'mis. 141202613607090'], ['noTranskrip', 'Nomor Transkrip', '']];
    var draf = {}, asli = {}, ubah = {}, salah = {}, mq = window.matchMedia('(max-width: 767px)'), hp = mq.matches, a = d.atur;
    var nilaiAwal = function (s, f) { return f === 'tanggalLahir' ? trTglTampil(s.tanggalLahir) : s[f] || ''; };
    d.siswa.forEach(function (s) { draf[s.nisn] = {}; F.forEach(function (f) { draf[s.nisn][f[0]] = nilaiAwal(s, f[0]); }); asli[s.nisn] = JSON.stringify(draf[s.nisn]); });
    var lengkap = function (s) { return s.tempatLahir && s.tanggalLahir && s.noIjazah; };
    var nLengkap = d.siswa.filter(lengkap).length;
    var inp = function (s, f, c, r) { return '<input class="input in-tr" autocomplete="off" data-r="' + r + '" data-c="' + c + '" data-f="' + f[0] + '" value="' + esc(draf[s.nisn][f[0]]) + '" placeholder="' + esc(f[0] === 'noTranskrip' ? s.nomorOtomatis : f[2]) + '" aria-label="' + esc(f[1] + ' ' + s.nama) + '"' + (f[0] === 'noIjazah' ? ' inputmode="numeric"' : '') + '>'; };
    var tabel = function () {
      return '<div class="tabel-wadah" style="margin-top:14px;max-height:calc(100vh - 230px)"><table class="data tabel-tr data-tr"><thead><tr><th class="lekat" style="width:44px">No</th><th class="lekat-2 kol-nama">Nama Siswa</th>' + F.map(function (f) { return '<th>' + f[1] + '</th>'; }).join('') + '</tr></thead><tbody>' +
        d.siswa.map(function (s, r) { return '<tr data-nisn="' + esc(s.nisn) + '"><td class="lekat redup">' + (r + 1) + '</td><td class="lekat-2 nama kol-nama"><b>' + esc(s.nama) + '</b><small>NISN ' + esc(s.nisn) + '</small></td>' + F.map(function (f, c) { return '<td>' + inp(s, f, c, r) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
    };
    var kartu = function () {
      return '<div class="nilai-hp">' + d.siswa.map(function (s, r) {
        return '<div class="kartu-siswa" data-nisn="' + esc(s.nisn) + '"><div class="ks-kepala"><span class="ks-no">' + (r + 1) + '</span><span class="ks-nama"><b>' + esc(s.nama) + '</b><small>NISN ' + esc(s.nisn) + '</small></span><span></span></div>' +
          '<div class="ks-isi tr-data">' + F.map(function (f, c) { return '<label class="ks-sel"><span>' + f[1] + '</span>' + inp(s, f, c, r) + '</label>'; }).join('') + '</div></div>';
      }).join('') + '</div>';
    };
    ctx.el.innerHTML = kepala() + '<div class="kartu rapat"><div class="kartu-kepala"><div><h3>Data Siswa Transkrip · ' + esc(d.kelas) + '</h3><p>' + nLengkap + ' dari ' + d.siswa.length + ' siswa lengkap (tempat & tanggal lahir, nomor ijazah)</p></div></div>' +
      '<div class="catatan">' + ikon('info') + '<span>Tanggal kelulusan: <b>' + (a.tglLulus ? esc(Ekspor.tglIndo(a.tglLulus)) : 'belum diatur') + '</b>' + (d.bisaAtur ? ' (ubah di tab Cetak Transkrip › Pengaturan Cetak)' : ' (diatur admin)') + '. Tanggal lahir boleh ditulis 06-06-2008, 6/6/2008, atau 6 Juni 2008. Kosongkan Nomor Transkrip untuk memakai nomor otomatis yang tampil samar. Data bisa ditempel dari Excel.</span></div>' +
      '<div id="wTrD"></div></div>' +
      '<div class="bilah-aksi"><div class="info" id="infoTrD">' + ikon('check_circle', 'k') + ' Semua data tersimpan</div><button class="btn hantu" data-aksi="batal">Batal</button><button class="btn utama" data-aksi="simpan">' + ikon('save', 'k') + ' Simpan Data</button></div>';
    var w = $('#wTrD', ctx.el), gambar = function () { hp = mq.matches; w.innerHTML = d.siswa.length ? (hp ? kartu() : tabel()) : '<div style="padding:16px 24px 24px">' + kosong('Belum ada siswa di kelas ini', '', 'group') + '</div>'; };
    var ganti = function () { if (ctx.basi()) { mq.removeEventListener('change', ganti); return; } if (mq.matches !== hp) gambar(); };
    if (mq.addEventListener) mq.addEventListener('change', ganti);
    gambar();
    var info = function () {
      var el = $('#infoTrD', ctx.el), n = Object.keys(ubah).length, ns = Object.keys(salah).length; if (!el) return;
      el.className = 'info' + (n || ns ? ' ubah' : '');
      el.innerHTML = ns ? ikon('error', 'k') + ' <span style="color:var(--merah)">' + ns + ' tanggal lahir tidak valid</span>' : n ? ikon('edit_note', 'k') + ' ' + n + ' siswa diubah · belum disimpan' : ikon('check_circle', 'k') + ' Semua data tersimpan';
    };
    var setel = function (el, teks) {
      var s = d.siswa[+el.dataset.r], f = el.dataset.f, kk = s.nisn + '|' + f; el.value = teks; draf[s.nisn][f] = teks;
      if (f === 'tanggalLahir') { var iso = trTglIso(teks); if (iso === null) salah[kk] = 1; else delete salah[kk]; el.classList.toggle('salah', iso === null); }
      if (JSON.stringify(draf[s.nisn]) !== asli[s.nisn]) ubah[s.nisn] = 1; else delete ubah[s.nisn];
      el.classList.toggle('ubah', String(teks).trim() !== String(nilaiAwal(s, f)));
      info();
    };
    ctx.on('input', '.in-tr', function (e, t) { setel(t, t.value); });
    ctx.on('change', '.in-tr[data-f="tanggalLahir"]', function (e, t) { var iso = trTglIso(t.value); if (iso) setel(t, trTglTampil(iso)); });
    trKisi(ctx, '.in-tr', setel, function () { return hp; });
    Router.penjaga = function () { return Object.keys(ubah).length ? 'Data siswa transkrip belum disimpan. Tinggalkan halaman ini?' : null; };
    ctx.aksi('simpan', function (e, btn) {
      if (Object.keys(salah).length) { toast('Perbaiki tanggal lahir yang tidak valid.', 'galat'); return; }
      var daftar = Object.keys(ubah); if (!daftar.length) { toast('Tidak ada perubahan.', 'info'); return; }
      var identitas = {}; daftar.forEach(function (n) { var o = draf[n]; identitas[n] = { tempatLahir: o.tempatLahir.trim(), tanggalLahir: trTglIso(o.tanggalLahir) || '', noIjazah: o.noIjazah.trim(), noTranskrip: o.noTranskrip.trim() }; });
      btn.classList.add('memuat');
      T('transkrip.simpan', { kelas: d.kelas, tahun: d.tahun, identitas: identitas }, { sesudah: [['transkrip.kelas', x.payload]] }).then(function (r) { Router.penjaga = null; toast(r.pesan); Router.muatUlang(); }, function (er) { btn.classList.remove('memuat'); galatToast(er); });
    });
    ctx.aksi('batal', function () {
      if (!Object.keys(ubah).length) { toast('Tidak ada perubahan.', 'info'); return; }
      konfirmasi('Buang perubahan?', 'Data siswa yang belum disimpan dikembalikan seperti semula.', 'Buang', 'Lanjut mengisi', true).then(function (ok) { if (ok) { Router.penjaga = null; Router.tampilkan({ diam: true }); } });
    });
  },

  /* ---------- Cetak transkrip: pratinjau = PDF = hasil cetak (SVG dari tata letak yang sama) */
  cetak: function (ctx, d, x, kepala) {
    var st = ctx.st, s = d.siswa.filter(function (z) { return z.nisn === (ctx.q.nisn || st.nisnTr); })[0] || d.siswa[0], cari = '', a = d.atur;
    if (s) st.nisnTr = s.nisn;
    var siap = function (z) { return !Ekspor.kurangTranskrip(d, z).length; };
    var nSiap = d.siswa.filter(siap).length;
    var daftar = function () {
      var f = d.siswa.filter(function (z) { return !cari || z.nama.toLowerCase().indexOf(cari) >= 0 || String(z.nisn).indexOf(cari) >= 0; });
      return f.map(function (z) { var h = Ekspor.hitungTranskrip(d, z); return '<button data-aksi="pilih" data-n="' + esc(z.nisn) + '" class="' + (s && z.nisn === s.nisn ? 'aktif' : '') + '"><b>' + esc(z.nama) + '</b>' + (siap(z) ? '<span class="lencana hijau">Lengkap</span>' : '<span class="lencana oranye">Belum lengkap</span>') + '<small>NISN ' + esc(z.nisn) + ' · rata rata ' + (h.rata === null ? '–' : Ekspor.koma2(h.rata)) + '</small></button>'; }).join('') || '<div class="redup" style="padding:16px">Tidak ada siswa.</div>';
    };
    var rp = s ? Ekspor.transkripSVG(d, s) : null, kurang = s ? Ekspor.kurangTranskrip(d, s) : [];
    var tombol = '<button class="btn" data-aksi="kelasPdf">' + ikon('picture_as_pdf', 'k') + ' PDF 1 kelas</button>' + (d.bisaAtur ? '<button class="btn" data-aksi="atur">' + ikon('settings', 'k') + ' Pengaturan Cetak</button>' : '');
    var catatanTgl = d.bisaAtur && (!a.tglCetak || !a.tglLulus) ? '<div class="catatan oranye" style="margin-bottom:16px">' + ikon('info') + '<span>' + [!a.tglLulus ? 'Tanggal kelulusan belum diatur.' : '', !a.tglCetak ? 'Tanggal transkrip belum diatur, sementara memakai tanggal hari ini.' : ''].filter(Boolean).join(' ') + ' Atur lewat tombol <b>Pengaturan Cetak</b>.</span></div>' : '';
    ctx.el.innerHTML = kepala(tombol) + catatanTgl +
      (s ? '<div class="raport-tata"><div class="kiri"><div class="kep"><div class="baris renggang"><h3 style="font-size:17px;font-weight:600">Daftar Siswa</h3><span class="lencana">' + esc(d.kelas) + '</span></div><div class="input-ikon">' + ikon('search') + '<input class="input" id="cariTr" placeholder="Cari nama atau NISN…"></div><small class="redup">' + nSiap + ' lengkap · ' + (d.siswa.length - nSiap) + ' belum lengkap</small></div><div class="daftar-pilih daftar-siswa" id="lsTr" style="max-height:none;flex:1">' + daftar() + '</div></div>' +
        '<div class="kanan"><div class="bilah"><h3>' + esc(s.nama) + '</h3><button class="btn pdf" data-aksi="pdf">' + ikon('picture_as_pdf', 'k') + ' Unduh PDF</button>' + (DALAM_BINGKAI ? '' : '<button class="btn" data-aksi="cetak">' + ikon('print', 'k') + ' Cetak</button>') + '</div>' +
        '<div class="lembar-wadah">' + (kurang.length ? '<div class="kurang"><b>' + ikon('warning', 'k') + ' Transkrip belum lengkap</b><ul>' + kurang.map(function (k) { return '<li>' + esc(k) + '</li>'; }).join('') + '</ul></div>' : '') + halRaport(rp) + '</div></div></div>'
        : '<div class="kartu">' + kosong('Belum ada siswa di kelas ini', '', 'group') + '</div>');
    var nm = function (z) { return namaBerkas('Transkrip Nilai ' + z.nama + ' ' + d.kelas) + '.pdf'; };
    ctx.on('input', '#cariTr', function (e, t) { cari = t.value.toLowerCase(); $('#lsTr', ctx.el).innerHTML = daftar(); });
    ctx.aksi('pilih', function (e, t) { st.nisnTr = t.dataset.n; Router.ke('transkrip', { tahun: x.tahun, kelas: x.kelas, tab: 'cetak', nisn: t.dataset.n }, true); });
    ctx.aksi('pdf', function (e, b) { b.classList.add('memuat'); setTimeout(function () { unduhBerkas(nm(s), Ekspor.transkripPDF(d, [s]), 'application/pdf'); b.classList.remove('memuat'); toast('Transkrip PDF diunduh.'); }, 20); });
    ctx.aksi('cetak', function () { if (rp) CetakF4.cetak(rp.hal.map(function (g) { return '<div class="hal-svg">' + g + '</div>'; }).join(''), { kertas: 'F4', judul: 'Transkrip Nilai ' + s.nama }); });
    ctx.aksi('kelasPdf', function (e, b) { if (!d.siswa.length) { toast('Belum ada siswa di kelas ini.', 'galat'); return; } b.classList.add('memuat'); setTimeout(function () { unduhBerkas(namaBerkas('Transkrip Nilai Kelas ' + d.kelas + ' ' + d.tahun.replace('/', '-')) + '.pdf', Ekspor.transkripPDF(d, d.siswa), 'application/pdf'); b.classList.remove('memuat'); toast(d.siswa.length + ' transkrip dalam 1 PDF diunduh.'); }, 20); });
    ctx.aksi('atur', function () {
      modal({ judul: 'Pengaturan Cetak Transkrip', lebar: true, isi: '<div class="grid g2">' +
        bidang({ nama: 'tglLulus', label: 'Tanggal kelulusan', jenis: 'date', nilai: a.tglLulus, bantu: 'Dicetak di baris Tanggal Kelulusan.' }) +
        bidang({ nama: 'tglCetak', label: 'Tanggal transkrip', jenis: 'date', nilai: a.tglCetak, bantu: 'Di atas tanda tangan. Kosong = tanggal hari ini.' }) +
        bidang({ nama: 'kota', label: 'Kota tanda tangan', nilai: a.kota, atribut: 'maxlength="60"' }) +
        bidang({ nama: 'satuan', label: 'Satuan pendidikan', nilai: a.satuan, atribut: 'maxlength="120"' }) +
        bidang({ nama: 'nomor', label: 'Format nomor transkrip', nilai: a.nomor, lebar: '1 / -1', atribut: 'maxlength="120"', bantu: '<b>{urut}</b> = nomor urut siswa di kelas (01, 02, …), <b>{tahun}</b> = tahun kelulusan. Nomor per siswa bisa diganti di tab Data Siswa.' }) +
        bidang({ nama: 'kop', label: 'Kop, baris tebal', jenis: 'textarea', nilai: a.kop, lebar: '1 / -1', atribut: 'rows="3" maxlength="400"', bantu: 'Satu baris kop per baris (maksimal 4). Logo memakai Logo kiri di menu Pengaturan.' }) +
        bidang({ nama: 'alamat', label: 'Alamat & kontak, baris kecil', jenis: 'textarea', nilai: a.alamat, lebar: '1 / -1', atribut: 'rows="2" maxlength="400"' }) +
        '</div><p class="redup" style="font-size:13px;margin:12px 0 0">Nama kepala sekolah dan NPSN diambil dari menu Pengaturan.</p>',
        aksi: [{ label: 'Batal', kelas: 'hantu' }, { label: ikon('save', 'k') + ' Simpan', kelas: 'utama', klik: function (m) {
          var el = $('.mi', m.el), f = bacaForm(el);
          return simpanForm(el, function () { return T('transkrip.atur', f, { sesudah: [['transkrip.kelas', x.payload]] }).then(function (r) { m.tutup(); toast(r.pesan); Router.muatUlang(); }); });
        } }] });
    });
  }
};
