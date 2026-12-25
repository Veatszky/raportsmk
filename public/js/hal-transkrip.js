/* =====================================================================
   hal-transkrip.js · Transkrip Nilai kelas XII (hanya admin & wali kelas XII)
   Menu: Input Nilai (Semester 1–6) · Bobot & Rekap NILAI · Data Siswa · Cetak Transkrip (F4 215 x 330 mm)
   Excel: Template (Petunjuk + Semester 1–6 + Data Siswa) diunduh, diisi, lalu diimpor; ringkasan tampil sebelum disimpan.
   NILAI = rata-rata berbobot semester yang terisi (Ekspor.hitungTranskrip), jadi pratinjau, PDF, dan rekap selalu sama.
   ===================================================================== */
var TR_TAB = [['nilai', 'Input Nilai', 'Nilai', 'edit_note'], ['bobot', 'Bobot & Rekap', 'Bobot', 'percent'], ['data', 'Data Siswa', 'Data', 'badge'], ['cetak', 'Cetak Transkrip', 'Cetak', 'print']];
var TR_ANGKA = { X: '10', XI: '11', XII: '12' };
function trTahunOpsi() {
  var t = {}, out = [];
  [App.boot.periode.tahun].concat((App.boot.periode.daftar || []).map(function (p) { return p.tahun; })).forEach(function (x) { if (x && !t[x]) { t[x] = 1; out.push(x); } });
  return out;
}
function trKelas(tahun) {
  return Pilih.kelasWali(tahun).filter(function (n) { var k = tahun === App.boot.periode.tahun ? Pilih.kelasInfo(n) : null; return ((k && k.tingkat) || tingkatDariNama(n)) === 'XII'; });
}
function trTglIso(t) { return Ekspor.tglIso(t); }
function trTglTampil(iso) { return Ekspor.tglTampil(iso); }
function trAngka(v) { return v === undefined || v === null || v === '' ? '' : String(v).replace('.', ','); }
function trNisn(s) { return s.nisnAsli !== undefined ? s.nisnAsli : s.nisn; }
/* baris kecil di bawah nama siswa: NISN, atau NIS + tanda NISN belum diinput */
function trId(s) { var n = trNisn(s); return n ? 'NISN ' + esc(n) : (s.nis ? 'NIS ' + esc(s.nis) + ' · ' : '') + '<span class="tr-nisn0">NISN belum diinput</span>'; }
/* baris judul kelompok kelas saat memilih "Semua kelas XII" (kolom = jumlah kolom tabel; 0 = kartu HP / daftar) */
function trGrup(d, daftar, r, kolom) {
  if (!d.semua) return '';
  var s = daftar[r], prev = daftar[r - 1]; if (prev && prev.kelas === s.kelas) return '';
  var n = d.siswa.filter(function (z) { return z.kelas === s.kelas; }).length, t = esc(s.kelas) + ' <small>' + n + ' siswa</small>';
  return kolom ? '<tr class="tr-grup"><td colspan="' + kolom + '"><span>' + t + '</span></td></tr>' : '<div class="tr-grup-hp">' + t + '</div>';
}
function trTerisi(d, j) { return d.siswa.filter(function (s) { return Object.keys(s.nilai[j] || {}).length; }).length; }

Router.daftar('transkrip', {
  judul: 'Transkrip Nilai', kerangka: 'tabel',
  param: function (q) {
    var st = HST.transkrip || {}, admin = Sesi.punya('admin'), tahun = admin ? (q.tahun || st.tahun || App.boot.periode.tahun) : App.boot.periode.tahun, kl = trKelas(tahun);
    var ada = function (t) { return /^s[1-6]$/.test(t) || ['bobot', 'data', 'cetak'].indexOf(t) >= 0; };
    var semuaOk = kl.length >= 2, sah = function (k) { return (k === '*' && semuaOk) || kl.indexOf(k) >= 0; };
    var kelas = sah(q.kelas) ? q.kelas : sah(st.kelas) ? st.kelas : kl[0] || '';
    var tab = q.tab === 'nilai' ? (st.smt || 's1') : ada(q.tab) ? q.tab : ada(st.tab) ? st.tab : 's1';
    return { tahun: tahun, kelas: kelas, kelasL: kl, semuaOk: semuaOk, tab: tab, admin: admin, payload: { kelas: kelas, tahun: tahun } };
  },
  muat: function (q) { var x = this.param(q); return x.kelas ? [['transkrip.kelas', x.payload]] : []; },
  render: function (ctx) {
    var x = this.param(ctx.q), st = ctx.st; st.tahun = x.tahun; st.kelas = x.kelas; st.tab = x.tab; if (/^s/.test(x.tab)) st.smt = x.tab;
    var utama = /^s/.test(x.tab) ? 'nilai' : x.tab;
    var filter = '<div class="kartu tr-filter"><div class="filter">' + (x.admin ? bidang({ nama: 'tahun', label: 'Tahun Pelajaran', jenis: 'select', opsi: Pilih.opsi(trTahunOpsi(), x.tahun, function (t) { return t + (t === App.boot.periode.tahun ? ' (aktif)' : ''); }) }) : '') +
      bidang({ nama: 'kelas', label: 'Kelas XII', jenis: 'select', opsi: x.kelasL.length ? (x.semuaOk ? '<option value="*"' + (x.kelas === '*' ? ' selected' : '') + '>Semua kelas XII (' + x.kelasL.length + ' kelas)</option>' : '') + Pilih.opsi(x.kelasL, x.kelas) : '<option>Tidak ada kelas XII</option>' }) + '</div></div>';
    ctx.on('change', '.filter select', function (e, t) { Router.cekPenjaga().then(function (ok) { if (!ok) { Router.tampilkan({ diam: true }); return; } var q = { tahun: x.tahun, kelas: x.kelas, tab: x.tab }; q[t.name] = t.value; if (t.name === 'tahun') q.kelas = ''; Router.ke('transkrip', q); }); });
    if (!x.kelas) {
      ctx.el.innerHTML = judulHal('Transkrip Nilai') + filter + '<div class="kartu">' + kosong('Belum ada kelas XII', x.admin ? 'Buat kelas tingkat XII di menu Mapel, Kelas & Pengguna.' : 'Menu ini hanya untuk wali kelas XII.', 'school') + '</div>';
      return;
    }
    return Q('transkrip.kelas', x.payload).then(function (d) {
      if (ctx.basi()) return;
      var nav = '<div class="tab-garis tr-nav" role="tablist">' + TR_TAB.map(function (t) { return '<button role="tab" data-aksi="trTab" data-t="' + t[0] + '" class="' + (t[0] === utama ? 'aktif' : '') + '" aria-selected="' + (t[0] === utama) + '">' + ikon(t[3], 'k') + '<span class="pjg">' + t[1] + '</span><span class="pdk">' + t[2] + '</span></button>'; }).join('') + '</div>';
      d.label = d.label || d.kelas;
      var kepala = function (kanan) { return judulHal('Transkrip Nilai <span class="lencana">' + esc(d.label) + '</span>', esc(d.tahun) + ' · nilai semester 1–6, bobot, data siswa, cetak F4 (215 × 330 mm)', kanan) + filter + nav; };
      ctx.aksi('trTab', function (e, t) {
        var tujuan = t.dataset.t === 'nilai' ? (st.smt || 's1') : t.dataset.t; if (tujuan === x.tab) return;
        Router.cekPenjaga().then(function (ok) { if (ok) { st.tab = tujuan; Router.ke('transkrip', { tahun: x.tahun, kelas: x.kelas, tab: tujuan }); } });
      });
      ctx.aksi('trSmt', function (e, t) { if (t.dataset.t === x.tab) return; Router.cekPenjaga().then(function (ok) { if (ok) { st.tab = st.smt = t.dataset.t; Router.ke('transkrip', { tahun: x.tahun, kelas: x.kelas, tab: t.dataset.t }); } }); });
      trExcel(ctx, d, x);
      if (/^s[1-6]$/.test(x.tab)) TrHal.semester(ctx, d, x, +x.tab.slice(1), kepala);
      else if (x.tab === 'bobot') TrHal.bobot(ctx, d, x, kepala);
      else if (x.tab === 'data') TrHal.data(ctx, d, x, kepala);
      else TrHal.cetak(ctx, d, x, kepala);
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

/* ---------- Template & impor Excel (dipakai tab Input Nilai dan Data Siswa) */
function trTombolExcel() {
  return '<button class="btn kecil" data-aksi="trTemplate" title="Unduh berkas Excel berisi sheet Semester 1–6 dan Data Siswa, sudah terisi nama siswa dan nilai yang ada">' + ikon('download', 'k') + ' Template Excel</button>' +
    '<button class="btn kecil" data-aksi="trImpor" title="Pilih berkas template yang sudah diisi">' + ikon('upload_file', 'k') + ' Impor Excel</button>';
}
function trExcel(ctx, d, x) {
  ctx.aksi('trTemplate', function (e, b) {
    if (!d.siswa.length) { toast('Belum ada siswa di kelas ini.', 'galat'); return; }
    b.classList.add('memuat');
    setTimeout(function () { unduhBerkas(namaBerkas('Template Transkrip ' + d.label + ' ' + d.tahun.replace('/', '-')) + '.xlsx', Ekspor.templateTranskripXLSX(d), MIME_XLSX); b.classList.remove('memuat'); toast('Template diunduh. Isi di Excel, simpan, lalu klik Impor Excel.'); }, 20);
  });
  ctx.aksi('trImpor', function () {
    var pilih = function () {
      var inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
      inp.onchange = function () {
        var f = inp.files && inp.files[0]; if (!f) return;
        if (f.size > 8 * 1024 * 1024) { toast('Berkas terlalu besar (maks 8 MB).', 'galat'); return; }
        var fr = new FileReader();
        fr.onerror = function () { toast('Berkas tidak bisa dibaca.', 'galat'); };
        fr.onload = function () {
          var h; try { h = Ekspor.imporTranskrip(d, Ekspor.bacaXLSX(new Uint8Array(fr.result))); } catch (er) { toast(er.message || 'Berkas tidak bisa dibaca.', 'galat'); return; }
          if (!h.dikenali) { toast('Tidak ada sheet Semester 1–6 atau Data Siswa yang dikenali. Pakai berkas dari tombol Template Excel.', 'galat'); return; }
          trPratinjauImpor(d, x, h, f.name);
        };
        fr.readAsArrayBuffer(f);
      };
      inp.click();
    };
    if (!(Router.penjaga && Router.penjaga())) pilih();
    else Router.cekPenjaga().then(function (ok) { if (ok) pilih(); });
  });
}
function trPratinjauImpor(d, x, h, nama) {
  var angka = function (n, l, k) { return '<span class="' + (k || '') + '"><b>' + n + '</b> ' + l + '</span>'; };
  var urut = h.ringkas.filter(function (r) { return r.baru || r.ubah; }).concat(h.ringkas.filter(function (r) { return !(r.baru || r.ubah); }));   /* yang berubah tampil di atas */
  var baris = urut.map(function (r) {
    var ada = r.baru || r.ubah;
    return '<div class="tr-rk' + (ada ? '' : ' sama') + '"><div><b>Semester ' + r.smt + '</b><small>Kelas ' + TR_ANGKA[r.p.tingkat] + ' · ' + esc(r.p.semester + ' ' + r.p.tahun) + '</small></div><div class="angka">' +
      (ada ? angka(r.baru, 'nilai baru', r.baru ? 'plus' : '') + angka(r.ubah, 'diganti', r.ubah ? 'ganti' : '') + angka(r.siswa, 'siswa') : '<span>Tidak ada perubahan' + (r.sama ? ' (' + r.sama + ' nilai sama)' : '') + '</span>') + '</div></div>';
  }).join('');
  if (h.data.isian) { var ub = h.data.isian - h.data.sama; baris += '<div class="tr-rk' + (ub ? '' : ' sama') + '"><div><b>Data Siswa</b><small>Tempat &amp; tanggal lahir, nomor ijazah</small></div><div class="angka">' + (ub ? angka(ub, 'isian baru/berubah', 'plus') + angka(h.data.siswa, 'siswa') : '<span>Tidak ada perubahan</span>') + '</div></div>'; }
  var isi = '<div class="catatan">' + ikon('upload_file') + '<span><b>' + esc(nama) + '</b> · dicocokkan dengan ' + d.siswa.length + ' siswa ' + esc(d.label) + '. Kotak kosong di Excel tidak menghapus nilai yang sudah ada. Belum ada yang disimpan.</span></div>' +
    '<div class="tr-ringkas">' + (baris || '<div class="tr-rk sama"><span>Tidak ada isian yang terbaca.</span></div>') + '</div>' +
    (h.peringatan.length ? '<div class="catatan oranye" style="display:block;margin-top:14px"><b>' + h.peringatan.length + (h.peringatan.length >= 60 ? '+' : '') + ' isian dilewati</b><ul class="tr-ul">' + h.peringatan.slice(0, 15).map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + (h.peringatan.length > 15 ? '<li>dan ' + (h.peringatan.length - 15) + ' lainnya.</li>' : '') + '</ul></div>' : '') +
    (h.ada ? '' : '<div class="catatan hijau" style="margin-top:14px">' + ikon('check_circle') + '<span>Isi berkas sama dengan data di aplikasi. Tidak ada yang perlu disimpan.</span></div>');
  modal({ judul: 'Impor Excel · ' + d.label, lebar: true, tanpaFokus: true, isi: '<div class="tr-impor-isi">' + isi + '</div>',
    aksi: h.ada ? [{ label: 'Batal', kelas: 'hantu' }, { label: ikon('save', 'k') + ' Simpan hasil impor', kelas: 'utama', klik: function (m) {
      var p = { kelas: d.kelas, tahun: d.tahun, impor: true }; if (Object.keys(h.nilaiSmt).length) p.nilaiSmt = h.nilaiSmt; if (Object.keys(h.identitas).length) p.identitas = h.identitas;
      return T('transkrip.simpan', p, { sesudah: [['transkrip.kelas', x.payload]] }).then(function (r) { m.tutup(); Router.penjaga = null; toast(r.pesan); Router.muatUlang(); });
    } }] : [{ label: 'Tutup', kelas: 'utama' }] });
}

var TrHal = {
  /* ---------- Input Nilai: pilih semester (1–6) lalu isi nilai per mapel transkrip */
  semester: function (ctx, d, x, smt, kepala) {
    var j = smt - 1, ps = d.periodeSmt[j], M = d.mapel, draf = {}, asli = {}, ubah = {}, salah = {}, mq = window.matchMedia('(max-width: 767px)'), hp = mq.matches, n = d.siswa.length;
    var sig = function (o) { return M.map(function (m) { var v = o[m.kode]; return v === undefined || v === null ? '' : String(v); }).join('|'); };
    d.siswa.forEach(function (s) { draf[s.nisn] = Object.assign({}, s.nilai[j]); asli[s.nisn] = sig(draf[s.nisn]); });
    var rataSmt = function (o) { var a = M.map(function (m) { return o[m.kode]; }).filter(function (v) { return v !== undefined && v !== null && v !== ''; }); return a.length ? Ekspor.koma2(a.reduce(function (t, v) { return t + Number(v); }, 0) / a.length) : '–'; };
    var terisi = trTerisi(d, j);
    var pil = '<div class="tr-smt" role="tablist" aria-label="Pilih semester">' + d.periodeSmt.map(function (p, i) {
      var t = trTerisi(d, i), pr = n ? Math.round(t / n * 100) : 0;
      return '<button role="tab" data-aksi="trSmt" data-t="s' + p.smt + '" class="' + (p.smt === smt ? 'aktif' : '') + (n && t === n ? ' penuh' : '') + '" aria-selected="' + (p.smt === smt) + '"><span class="n"><span class="pjg">Semester ' + p.smt + '</span><span class="pdk">Smt ' + p.smt + '</span>' + (n && t === n ? ikon('check_circle', 'k') : '') + '</span>' +
        '<small><span class="pjg">Kelas ' + TR_ANGKA[p.tingkat] + ' · ' + esc(p.semester) + '</span><span class="pdk">Kls ' + TR_ANGKA[p.tingkat] + ' · ' + esc(p.semester) + '</span></small><small class="thn">' + esc(p.tahun) + '</small><span class="bar"><i style="width:' + pr + '%"></i></span><small class="jml">' + t + '/' + n + ' siswa</small></button>';
    }).join('') + '</div>';
    var sel = function (s, m, c, r) { return '<input class="sel-nilai" inputmode="decimal" enterkeyhint="next" autocomplete="off" aria-label="' + esc(m.nama + ' ' + s.nama) + '" data-r="' + r + '" data-c="' + c + '" value="' + esc(trAngka(draf[s.nisn][m.kode])) + '">'; };
    var tabel = function () {
      return '<div class="tabel-wadah tr-gulir"><table class="data tabel-nilai tabel-tr"><thead><tr><th class="lekat" style="width:40px">No</th><th class="lekat-2 kol-nama">Nama Siswa</th>' +
        M.map(function (m) { return '<th class="tengah kel-' + m.kel + '" title="' + esc(m.nama) + '">' + esc(m.singkat) + '</th>'; }).join('') + '<th class="na">Rata²</th></tr></thead><tbody>' +
        d.siswa.map(function (s, r) { return trGrup(d, d.siswa, r, M.length + 3) + '<tr data-nisn="' + esc(s.nisn) + '"><td class="lekat redup">' + (r + 1) + '</td><td class="lekat-2 nama kol-nama"><b>' + esc(s.nama) + '</b><small>' + trId(s) + '</small></td>' + M.map(function (m, c) { return '<td class="tengah sel">' + sel(s, m, c, r) + '</td>'; }).join('') + '<td class="na" data-na>' + rataSmt(draf[s.nisn]) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    };
    var kartu = function () {
      return '<div class="nilai-hp">' + d.siswa.map(function (s, r) {
        return trGrup(d, d.siswa, r, 0) + '<div class="kartu-siswa" data-nisn="' + esc(s.nisn) + '"><div class="ks-kepala"><span class="ks-no">' + (r + 1) + '</span><span class="ks-nama"><b>' + esc(s.nama) + '</b><small>' + trId(s) + '</small></span><span class="ks-na"><small>Rata-rata</small><b data-na>' + rataSmt(draf[s.nisn]) + '</b></span></div>' +
          '<div class="ks-isi">' + M.map(function (m, c) { return '<label class="ks-sel" title="' + esc(m.nama) + '"><span>' + esc(m.singkat) + '</span>' + sel(s, m, c, r) + '</label>'; }).join('') + '</div></div>';
      }).join('') + '</div>';
    };
    var legenda = '<div class="tr-legenda">' + ['A', 'B'].map(function (g) { return '<div><b>' + esc(d.kelompok[g]) + ':</b> ' + M.filter(function (m) { return m.kel === g; }).map(function (m) { return esc(m.singkat) + ' = ' + esc(m.nama); }).join(' · ') + '</div>'; }).join('') + '</div>';
    ctx.el.innerHTML = kepala() + pil + '<div class="kartu rapat"><div class="kartu-kepala tr-kk"><div><h3>Nilai Semester ' + smt + ' · ' + esc(d.label) + '</h3><p>Kelas ' + TR_ANGKA[ps.tingkat] + ' (' + ps.tingkat + ') · ' + esc(ps.semester + ' ' + ps.tahun) + ' · ' + terisi + ' dari ' + n + ' siswa sudah terisi</p></div>' +
      '<div class="tr-alat"><button class="btn kecil" data-aksi="dariRaport" title="Ambil Nilai Akhir raport SAS ' + esc(ps.semester + ' ' + ps.tahun) + ' yang tersimpan di aplikasi">' + ikon('sync', 'k') + ' Isi dari raport SAS</button>' + trTombolExcel() + '</div></div>' +
      '<div class="catatan">' + ikon('info') + '<span>Isi nilai 0–100, boleh 2 desimal (mis. 83,16). Kosongkan mapel yang tidak diajarkan di semester ini, karena semester kosong tidak ikut dihitung. Cara cepat: tempel blok nilai dari Excel (Ctrl+V di kotak pertama), atau unduh <b>Template Excel</b> lalu <b>Impor Excel</b> untuk mengisi semester 1–6 sekaligus.</span></div>' +
      '<div id="tanpaPeta"></div><div id="wTr"></div>' + legenda + '</div>' +
      '<div class="bilah-aksi"><div class="info" id="infoTr">' + ikon('check_circle', 'k') + ' Semua nilai tersimpan</div><button class="btn hantu" data-aksi="batal">Batal</button><button class="btn utama" data-aksi="simpan">' + ikon('save', 'k') + ' Simpan Nilai</button></div>';
    var w = $('#wTr', ctx.el), gambar = function () { hp = mq.matches; w.innerHTML = n ? (hp ? kartu() : tabel()) : '<div style="padding:16px 24px 24px">' + kosong('Belum ada siswa di kelas ini', '', 'group') + '</div>'; };
    var ganti = function () { if (ctx.basi()) { mq.removeEventListener('change', ganti); return; } if (mq.matches !== hp) gambar(); };
    if (mq.addEventListener) mq.addEventListener('change', ganti);
    gambar();
    ctx.nanti(function () { var b = $('.tr-smt', ctx.el), a = b && $('.aktif', b); if (a && b.scrollWidth > b.clientWidth) b.scrollLeft = a.offsetLeft - b.clientWidth / 2 + a.offsetWidth / 2; });
    var info = function () {
      var el = $('#infoTr', ctx.el), nu = Object.keys(ubah).length, ns = Object.keys(salah).length; if (!el) return;
      el.className = 'info' + (nu || ns ? ' ubah' : '');
      el.innerHTML = ns ? ikon('error', 'k') + ' <span style="color:var(--merah)">' + ns + ' nilai di luar rentang 0–100</span>' : nu ? ikon('edit_note', 'k') + ' ' + nu + ' siswa diubah · belum disimpan' : ikon('check_circle', 'k') + ' Semua nilai tersimpan';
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
      var nilai = {}; daftar.forEach(function (k) { nilai[k] = draf[k]; });
      btn.classList.add('memuat');
      T('transkrip.simpan', { kelas: d.kelas, tahun: d.tahun, smt: smt, nilai: nilai }, { sesudah: [['transkrip.kelas', x.payload]] }).then(function (r) { Router.penjaga = null; toast(r.pesan); Router.muatUlang(); }, function (er) { btn.classList.remove('memuat'); galatToast(er); });
    });
    ctx.aksi('batal', function () {
      if (!Object.keys(ubah).length && !Object.keys(salah).length) { toast('Tidak ada perubahan.', 'info'); return; }
      konfirmasi('Buang perubahan?', 'Nilai semester ' + smt + ' yang belum disimpan dikembalikan seperti semula.', 'Buang', 'Lanjut mengisi', true).then(function (ok) { if (ok) { Router.penjaga = null; Router.tampilkan({ diam: true }); } });
    });
    ctx.aksi('dariRaport', function (e, btn) {
      var tp = $('#tanpaPeta', ctx.el), ket = 'Semester ' + smt + ' (kelas ' + TR_ANGKA[ps.tingkat] + ', ' + ps.semester + ' ' + ps.tahun + ')';
      btn.classList.add('memuat');
      Q('transkrip.dariRaport', { kelas: d.kelas, tahun: d.tahun, smt: smt }, { paksa: true }).then(function (h) {
        btn.classList.remove('memuat'); if (ctx.basi()) return;
        if (!h.jumlah) {
          toast('Belum ada nilai raport SAS untuk ' + ket + '.', 'info');
          if (tp) tp.innerHTML = '<div class="catatan oranye tr-cat">' + ikon('info') + '<span><b>Belum ada nilai raport SAS untuk ' + esc(ket) + '.</b> Nilai semester ini belum pernah diinput di aplikasi. Isi manual, tempel dari Excel, atau pakai Template Excel lalu Impor Excel.</span></div>';
          return;
        }
        var nn = 0, lewat = 0;
        d.siswa.forEach(function (s, r) {
          var src = h.nilai[s.nisn]; if (!src) return;
          M.forEach(function (m, c) {
            if (src[m.kode] === undefined) return;
            var cur = draf[s.nisn][m.kode]; if (cur !== undefined && cur !== null) { lewat++; return; }
            var el = $('.sel-nilai[data-r="' + r + '"][data-c="' + c + '"]', ctx.el); if (el) { setel(el, trAngka(src[m.kode])); nn++; }
          });
        });
        toast(nn ? nn + ' nilai diisi dari raport SAS ' + h.sumber + (lewat ? '. ' + lewat + ' kotak yang sudah terisi tidak diubah' : '') + '. Periksa lalu tekan Simpan Nilai.' : 'Semua kotak sudah terisi, tidak ada nilai yang diubah.', nn ? '' : 'info');
        if (tp) tp.innerHTML = h.tanpaPeta.length ? '<div class="catatan oranye tr-cat">' + ikon('info') + '<span>Mapel raport berikut tidak ada di daftar transkrip, jadi tidak diambil: ' + esc(h.tanpaPeta.join(', ')) + '.</span></div>' : '';
      }, function (er) { btn.classList.remove('memuat'); galatToast(er); });
    });
  },

  /* ---------- Bobot semester (admin) & rekap NILAI yang langsung dihitung ulang */
  bobot: function (ctx, d, x, kepala) {
    var b = d.bobot.slice(), admin = d.bisaAtur, M = d.mapel, salahB = {};
    var porsi = function () { var t = b.reduce(function (a, v) { return a + (Number(v) || 0); }, 0); return b.map(function (v) { return t ? (Number(v) || 0) / t * 100 : 0; }); };
    var berubah = function () { return b.join('|') !== d.bobot.join('|'); };
    var rekap = function () {
      return '<div class="tabel-wadah tr-gulir"><table class="data tabel-tr rekap-tr"><thead><tr><th class="lekat" style="width:40px">No</th><th class="lekat-2 kol-nama">Nama Siswa</th>' +
        M.map(function (m) { return '<th class="tengah kel-' + m.kel + '" title="' + esc(m.nama) + '">' + esc(m.singkat) + '</th>'; }).join('') + '<th class="na">Rata rata</th></tr></thead><tbody>' +
        d.siswa.map(function (s, r) {
          var h = Ekspor.hitungTranskrip(d, s, b);
          return trGrup(d, d.siswa, r, M.length + 3) + '<tr><td class="lekat redup">' + (r + 1) + '</td><td class="lekat-2 nama kol-nama"><b>' + esc(s.nama) + '</b><small>' + trId(s) + '</small></td>' +
            M.map(function (m) { var v = h.nilai[m.kode]; return '<td class="tengah' + (v === null ? ' tr-kosong' : '') + '" title="' + esc(m.nama) + ': ' + h.smt[m.kode] + ' semester terisi">' + (v === null ? '–' : Ekspor.koma2(v)) + '</td>'; }).join('') +
            '<td class="na"><b>' + (h.rata === null ? '–' : Ekspor.koma2(h.rata)) + '</b></td></tr>';
        }).join('') + '</tbody></table></div>';
    };
    var p0 = porsi();
    ctx.el.innerHTML = kepala() + '<div class="kartu"><div class="kartu-kepala"><div><h3>Bobot Nilai Semester</h3><p>NILAI tiap mapel = jumlah (bobot × nilai semester) ÷ jumlah bobot semester yang terisi</p></div>' + (admin ? '' : '<span class="lencana abu">' + ikon('lock', 'k') + 'Diatur admin</span>') + '</div>' +
      '<div class="tr-bobot">' + d.periodeSmt.map(function (p, i) { return '<label class="tr-b"><span class="lbl">Semester ' + p.smt + '</span><small>Kelas ' + TR_ANGKA[p.tingkat] + ' · ' + esc(p.semester + ' ' + p.tahun) + '</small><input class="input" inputmode="decimal" autocomplete="off" data-b="' + i + '" value="' + esc(trAngka(b[i])) + '" aria-label="Bobot semester ' + p.smt + '"' + (admin ? '' : ' disabled') + '><small class="porsi" data-p="' + i + '">' + fmt.angka(p0[i], 1) + '%</small></label>'; }).join('') + '</div>' +
      '<div class="catatan" style="margin-top:16px">' + ikon('info') + '<span>Bobot boleh persen (mis. 10, 10, 15, 15, 25, 25) atau angka biasa (semua 1 = rata-rata biasa). Semester yang kosong untuk suatu mapel tidak ikut dihitung, jadi bobotnya otomatis terbagi ke semester yang terisi. Contoh: PKL hanya dinilai di semester 6, maka NILAI PKL = nilai semester 6.</span></div>' +
      (admin ? '<div class="baris tr-simpan-b"><span class="redup" id="infoBobot"></span><button class="btn utama" data-aksi="simpanBobot">' + ikon('save', 'k') + ' Simpan Bobot</button></div>' : '') + '</div>' +
      '<div class="kartu rapat" style="margin-top:20px"><div class="kartu-kepala tr-kk"><div><h3>Rekap NILAI Transkrip · ' + esc(d.label) + '</h3><p id="ketRekap">' + d.siswa.length + ' siswa · NILAI yang tampil di transkrip</p></div><div class="tr-alat"><button class="btn kecil" data-aksi="xlsRekap">' + ikon('grid_on', 'k') + ' Unduh Rekap Excel</button></div></div><div id="wRekap" style="margin-top:6px">' + (d.siswa.length ? rekap() : '<div style="padding:0 24px 24px">' + kosong('Belum ada siswa di kelas ini', '', 'group') + '</div>') + '</div></div>';
    var segar = function () {
      var p = porsi(); $$('[data-p]', ctx.el).forEach(function (el) { el.textContent = fmt.angka(p[+el.dataset.p], 1) + '%'; });
      if (d.siswa.length) $('#wRekap', ctx.el).innerHTML = rekap();
      var ib = $('#infoBobot', ctx.el), ns = Object.keys(salahB).length;
      if (ib) { ib.style.color = ns ? 'var(--merah)' : berubah() ? 'var(--biru)' : ''; ib.textContent = ns ? 'Bobot harus angka 0–100.' : berubah() ? 'Belum disimpan. Rekap di bawah sudah memakai bobot baru.' : ''; }
      $('#ketRekap', ctx.el).textContent = d.siswa.length + ' siswa · ' + (berubah() ? 'pratinjau dengan bobot yang belum disimpan' : 'NILAI yang tampil di transkrip');
    };
    var tunda = debounce(segar, 160);
    ctx.on('input', '[data-b]', function (e, t) {
      var i = +t.dataset.b, s = String(t.value).trim().replace(',', '.'), nn = Number(s), ok = s !== '' && !isNaN(nn) && nn >= 0 && nn <= 100;
      t.classList.toggle('salah', !ok); if (ok) { delete salahB[i]; b[i] = nn; } else salahB[i] = 1;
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
    ctx.aksi('xlsRekap', function (e, btn) { btn.classList.add('memuat'); setTimeout(function () { unduhBerkas(namaBerkas('Rekap NILAI Transkrip ' + d.label + ' ' + d.tahun.replace('/', '-')) + '.xlsx', Ekspor.rekapTranskripXLSX(d, b), MIME_XLSX); btn.classList.remove('memuat'); toast('Rekap NILAI diunduh.'); }, 20); });
  },

  /* ---------- Data siswa transkrip: tempat & tanggal lahir, nomor ijazah */
  data: function (ctx, d, x, kepala) {
    var F = [['tempatLahir', 'Tempat Lahir', 'mis. Tangerang'], ['tanggalLahir', 'Tanggal Lahir', 'mis. 12 Desember 2000'], ['noIjazah', 'Nomor Ijazah', 'mis. 141202613607090']];
    var draf = {}, asli = {}, ubah = {}, salah = {}, mq = window.matchMedia('(max-width: 767px)'), hp = mq.matches, a = d.atur;
    var nilaiAwal = function (s, f) { return f === 'tanggalLahir' ? Ekspor.tglIndo(s.tanggalLahir) : s[f] || ''; };
    d.siswa.forEach(function (s) { draf[s.nisn] = {}; F.forEach(function (f) { draf[s.nisn][f[0]] = nilaiAwal(s, f[0]); }); asli[s.nisn] = JSON.stringify(draf[s.nisn]); });
    var lengkap = function (s) { return s.tempatLahir && s.tanggalLahir && s.noIjazah; };
    var nLengkap = d.siswa.filter(lengkap).length, tanpaNisn = d.siswa.filter(function (s) { return !trNisn(s); }).length;
    var inp = function (s, f, c, r) { return '<input class="input in-tr" autocomplete="off" data-r="' + r + '" data-c="' + c + '" data-f="' + f[0] + '" value="' + esc(draf[s.nisn][f[0]]) + '" placeholder="' + esc(f[2]) + '" aria-label="' + esc(f[1] + ' ' + s.nama) + '"' + (f[0] === 'noIjazah' ? ' inputmode="numeric"' : '') + '>'; };
    var tabel = function () {
      return '<div class="tabel-wadah tr-gulir"><table class="data tabel-tr data-tr"><thead><tr><th class="lekat" style="width:40px">No</th><th class="lekat-2 kol-nama">Nama Siswa</th>' + F.map(function (f) { return '<th>' + f[1] + '</th>'; }).join('') + '</tr></thead><tbody>' +
        d.siswa.map(function (s, r) { return trGrup(d, d.siswa, r, F.length + 2) + '<tr data-nisn="' + esc(s.nisn) + '"><td class="lekat redup">' + (r + 1) + '</td><td class="lekat-2 nama kol-nama"><b>' + esc(s.nama) + '</b><small>' + trId(s) + '</small></td>' + F.map(function (f, c) { return '<td>' + inp(s, f, c, r) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
    };
    var kartu = function () {
      return '<div class="nilai-hp">' + d.siswa.map(function (s, r) {
        return trGrup(d, d.siswa, r, 0) + '<div class="kartu-siswa" data-nisn="' + esc(s.nisn) + '"><div class="ks-kepala"><span class="ks-no">' + (r + 1) + '</span><span class="ks-nama"><b>' + esc(s.nama) + '</b><small>' + trId(s) + '</small></span><span></span></div>' +
          '<div class="ks-isi tr-data">' + F.map(function (f, c) { return '<label class="ks-sel"><span>' + f[1] + '</span>' + inp(s, f, c, r) + '</label>'; }).join('') + '</div></div>';
      }).join('') + '</div>';
    };
    ctx.el.innerHTML = kepala() + '<div class="kartu rapat"><div class="kartu-kepala tr-kk"><div><h3>Data Siswa Transkrip · ' + esc(d.label) + '</h3><p>' + nLengkap + ' dari ' + d.siswa.length + ' siswa lengkap (tempat & tanggal lahir, nomor ijazah)' + (tanpaNisn ? ' · <span class="tr-nisn0">' + tanpaNisn + ' siswa belum punya NISN</span>' : '') + '</p></div><div class="tr-alat">' + trTombolExcel() + '</div></div>' +
      '<div class="catatan">' + ikon('info') + '<span>Tanggal kelulusan: <b>' + (a.tglLulus ? esc(Ekspor.tglIndo(a.tglLulus)) : 'belum diatur') + '</b>' + (d.bisaAtur ? ' (ubah di Cetak Transkrip › Pengaturan Cetak)' : ' (diatur admin)') + '. Tanggal lahir ditulis seperti <b>12 Desember 2000</b> (boleh juga 12-12-2000 atau 12/12/2000, otomatis dirapikan). Nomor transkrip sama untuk semua siswa: <b>' + esc(a.nomorCetak || '') + '</b>' + (d.bisaAtur ? ' (ubah di Pengaturan Cetak).' : ' (diatur admin).') + (tanpaNisn ? ' NISN diisi admin di menu Data Siswa; selama kosong, baris NISN di transkrip dibiarkan kosong.' : '') + '</span></div>' +
      '<div id="wTrD"></div></div>' +
      '<div class="bilah-aksi"><div class="info" id="infoTrD">' + ikon('check_circle', 'k') + ' Semua data tersimpan</div><button class="btn hantu" data-aksi="batal">Batal</button><button class="btn utama" data-aksi="simpan">' + ikon('save', 'k') + ' Simpan Data</button></div>';
    var w = $('#wTrD', ctx.el), gambar = function () { hp = mq.matches; w.innerHTML = d.siswa.length ? (hp ? kartu() : tabel()) : '<div style="padding:16px 24px 24px">' + kosong('Belum ada siswa di kelas ini', '', 'group') + '</div>'; };
    var ganti = function () { if (ctx.basi()) { mq.removeEventListener('change', ganti); return; } if (mq.matches !== hp) gambar(); };
    if (mq.addEventListener) mq.addEventListener('change', ganti);
    gambar();
    var info = function () {
      var el = $('#infoTrD', ctx.el), nu = Object.keys(ubah).length, ns = Object.keys(salah).length; if (!el) return;
      el.className = 'info' + (nu || ns ? ' ubah' : '');
      el.innerHTML = ns ? ikon('error', 'k') + ' <span style="color:var(--merah)">' + ns + ' tanggal lahir tidak valid</span>' : nu ? ikon('edit_note', 'k') + ' ' + nu + ' siswa diubah · belum disimpan' : ikon('check_circle', 'k') + ' Semua data tersimpan';
    };
    var setel = function (el, teks) {
      var s = d.siswa[+el.dataset.r], f = el.dataset.f, kk = s.nisn + '|' + f; el.value = teks; draf[s.nisn][f] = teks;
      if (f === 'tanggalLahir') { var iso = trTglIso(teks); if (iso === null) salah[kk] = 1; else delete salah[kk]; el.classList.toggle('salah', iso === null); }
      if (JSON.stringify(draf[s.nisn]) !== asli[s.nisn]) ubah[s.nisn] = 1; else delete ubah[s.nisn];
      el.classList.toggle('ubah', String(teks).trim() !== String(nilaiAwal(s, f)));
      info();
    };
    ctx.on('input', '.in-tr', function (e, t) { setel(t, t.value); });
    ctx.on('change', '.in-tr[data-f="tanggalLahir"]', function (e, t) { var iso = trTglIso(t.value); if (iso) setel(t, Ekspor.tglIndo(iso)); });
    trKisi(ctx, '.in-tr', setel, function () { return hp; });
    Router.penjaga = function () { return Object.keys(ubah).length ? 'Data siswa transkrip belum disimpan. Tinggalkan halaman ini?' : null; };
    ctx.aksi('simpan', function (e, btn) {
      if (Object.keys(salah).length) { toast('Perbaiki tanggal lahir yang tidak valid.', 'galat'); return; }
      var daftar = Object.keys(ubah); if (!daftar.length) { toast('Tidak ada perubahan.', 'info'); return; }
      var identitas = {}; daftar.forEach(function (k) { var o = draf[k]; identitas[k] = { tempatLahir: o.tempatLahir.trim(), tanggalLahir: trTglIso(o.tanggalLahir) || '', noIjazah: o.noIjazah.trim() }; });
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
      var f = d.siswa.filter(function (z) { return !cari || z.nama.toLowerCase().indexOf(cari) >= 0 || String(trNisn(z)).indexOf(cari) >= 0 || String(z.nis).indexOf(cari) >= 0; });
      return f.map(function (z, i) { var h = Ekspor.hitungTranskrip(d, z); return trGrup(d, f, i, 0) + '<button data-aksi="pilih" data-n="' + esc(z.nisn) + '" class="' + (s && z.nisn === s.nisn ? 'aktif' : '') + '"><b>' + esc(z.nama) + '</b>' + (siap(z) ? '<span class="lencana hijau">Lengkap</span>' : '<span class="lencana oranye">Belum lengkap</span>') + '<small>' + trId(z) + '</small><small>Rata rata ' + (h.rata === null ? '–' : Ekspor.koma2(h.rata)) + '</small></button>'; }).join('') || '<div class="redup" style="padding:16px">Tidak ada siswa.</div>';
    };
    var rp = s ? Ekspor.transkripSVG(d, s) : null, kurang = s ? Ekspor.kurangTranskrip(d, s) : [];
    var tombol = '<button class="btn" data-aksi="kelasPdf">' + ikon('picture_as_pdf', 'k') + (d.semua ? ' PDF semua kelas XII' : ' PDF 1 kelas') + '</button>' + (d.bisaAtur ? '<button class="btn" data-aksi="atur">' + ikon('settings', 'k') + ' Pengaturan Cetak</button>' : '');
    var catatanTgl = d.bisaAtur && (!a.tglCetak || !a.tglLulus || !a.logoSendiri) ? '<div class="catatan oranye" style="margin-bottom:16px">' + ikon('info') + '<span>' + [!a.tglLulus ? 'Tanggal kelulusan belum diatur.' : '', !a.tglCetak ? 'Tanggal transkrip belum diatur, sementara memakai tanggal hari ini.' : '', !a.logoSendiri ? (a.logo ? 'Logo kop masih memakai logo raport.' : 'Logo kop belum diunggah.') : ''].filter(Boolean).join(' ') + ' Atur lewat tombol <b>Pengaturan Cetak</b>.</span></div>' : '';
    ctx.el.innerHTML = kepala(tombol) + catatanTgl +
      (s ? '<div class="raport-tata tr-cetak"><div class="kiri"><div class="kep"><div class="baris renggang"><h3 style="font-size:17px;font-weight:600">Daftar Siswa</h3><span class="lencana">' + esc(d.label) + '</span></div><div class="input-ikon">' + ikon('search') + '<input class="input" id="cariTr" placeholder="Cari nama, NIS, atau NISN…"></div><small class="redup">' + nSiap + ' lengkap · ' + (d.siswa.length - nSiap) + ' belum lengkap</small></div><div class="daftar-pilih daftar-siswa daftar-tr" id="lsTr" style="max-height:none;flex:1">' + daftar() + '</div></div>' +
        '<div class="kanan"><div class="bilah"><h3>' + esc(s.nama) + '</h3><button class="btn pdf" data-aksi="pdf">' + ikon('picture_as_pdf', 'k') + ' Unduh PDF</button>' + (DALAM_BINGKAI ? '' : '<button class="btn" data-aksi="cetak">' + ikon('print', 'k') + ' Cetak</button>') + '</div>' +
        '<div class="lembar-wadah">' + (kurang.length ? '<div class="kurang"><b>' + ikon('warning', 'k') + ' Transkrip belum lengkap</b><ul>' + kurang.map(function (k) { return '<li>' + esc(k) + '</li>'; }).join('') + '</ul></div>' : '') + halRaport(rp) + '</div></div></div>'
        : '<div class="kartu">' + kosong('Belum ada siswa di kelas ini', '', 'group') + '</div>');
    var nm = function (z) { return namaBerkas('Transkrip Nilai ' + z.nama + ' ' + (z.kelas || d.label)) + '.pdf'; };
    ctx.on('input', '#cariTr', function (e, t) { cari = t.value.toLowerCase(); $('#lsTr', ctx.el).innerHTML = daftar(); });
    ctx.aksi('pilih', function (e, t) { st.nisnTr = t.dataset.n; Router.ke('transkrip', { tahun: x.tahun, kelas: x.kelas, tab: 'cetak', nisn: t.dataset.n }, true); });
    ctx.aksi('pdf', function (e, b) { b.classList.add('memuat'); setTimeout(function () { unduhBerkas(nm(s), Ekspor.transkripPDF(d, [s]), 'application/pdf'); b.classList.remove('memuat'); toast('Transkrip PDF diunduh.'); }, 20); });
    ctx.aksi('cetak', function () { if (rp) CetakF4.cetak(rp.hal.map(function (g) { return '<div class="hal-svg">' + g + '</div>'; }).join(''), { kertas: 'F4', judul: 'Transkrip Nilai ' + s.nama }); });
    ctx.aksi('kelasPdf', function (e, b) { if (!d.siswa.length) { toast('Belum ada siswa di kelas ini.', 'galat'); return; } b.classList.add('memuat'); setTimeout(function () { unduhBerkas(namaBerkas('Transkrip Nilai ' + (d.semua ? '' : 'Kelas ') + d.label + ' ' + d.tahun.replace('/', '-')) + '.pdf', Ekspor.transkripPDF(d, d.siswa), 'application/pdf'); b.classList.remove('memuat'); toast(d.siswa.length + ' transkrip dalam 1 PDF diunduh.'); }, 20); });
    ctx.aksi('atur', function () {
      var logoBaru, gbr = function (u) { return u ? '<img src="' + esc(u) + '" alt="Logo transkrip">' : '<span>Tanpa logo</span>'; };
      var ketLogo = function () { return logoBaru ? 'Logo baru dipilih. Tekan Simpan untuk memakainya.' : logoBaru === '' ? (a.logoRaport ? 'Kembali memakai Logo kiri raport setelah disimpan.' : 'Kop dicetak tanpa logo setelah disimpan.') : a.logoSendiri ? 'Logo khusus transkrip sudah dipakai.' : a.logoRaport ? 'Belum ada logo khusus. Sementara memakai Logo kiri raport.' : 'Belum ada logo. Kop dicetak tanpa logo.'; };
      var m = modal({ judul: 'Pengaturan Cetak Transkrip', lebar: true, tanpaFokus: true, isi: '<div class="tr-logo"><div class="tr-logo-gbr" id="trLogoGbr">' + gbr(a.logo) + '</div><div class="tr-logo-ket"><b>Logo kop transkrip</b><small id="trLogoKet">' + ketLogo() + '</small><div class="baris"><label class="btn kecil">' + ikon('upload', 'k') + ' Unggah logo<input type="file" accept="image/*" id="trLogoIn" hidden></label>' +
        '<button type="button" class="btn kecil hantu" id="trLogoHapus"' + (a.logoSendiri ? '' : ' hidden') + '>' + ikon('delete', 'k') + ' Hapus logo khusus</button></div><small class="redup">PNG atau JPG. Latar transparan diganti putih. Logo ini hanya untuk transkrip; logo raport tidak berubah.</small></div></div>' +
        '<div class="grid g2">' +
        bidang({ nama: 'tglLulus', label: 'Tanggal kelulusan', jenis: 'date', nilai: a.tglLulus, bantu: 'Tercetak: <b id="trTlPrev"></b>' }) +
        bidang({ nama: 'tglCetak', label: 'Tanggal transkrip (di atas tanda tangan)', jenis: 'date', nilai: a.tglCetak, bantu: 'Tercetak: <b id="trTcPrev"></b>' }) +
        bidang({ nama: 'kota', label: 'Kota tanda tangan', nilai: a.kota, atribut: 'maxlength="60"' }) +
        bidang({ nama: 'satuan', label: 'Satuan pendidikan', nilai: a.satuan, atribut: 'maxlength="120"' }) +
        bidang({ nama: 'nomor', label: 'Nomor transkrip (sama untuk semua siswa)', nilai: a.nomor, lebar: '1 / -1', atribut: 'maxlength="120"', bantu: 'Tercetak: <b id="trNoPrev"></b>. Tulis <b>{tahun}</b> bila ingin tahun kelulusan terisi otomatis.' }) +
        bidang({ nama: 'kop', label: 'Kop, baris tebal', jenis: 'textarea', nilai: a.kop, lebar: '1 / -1', atribut: 'rows="3" maxlength="400"', bantu: 'Satu baris kop per baris (maksimal 4).' }) +
        bidang({ nama: 'alamat', label: 'Alamat & kontak, baris kecil', jenis: 'textarea', nilai: a.alamat, lebar: '1 / -1', atribut: 'rows="2" maxlength="400"' }) +
        '</div><p class="redup" style="font-size:13px;margin:12px 0 0">Nama kepala sekolah dan NPSN diambil dari menu Pengaturan.</p>',
        aksi: [{ label: 'Batal', kelas: 'hantu' }, { label: ikon('save', 'k') + ' Simpan', kelas: 'utama', klik: function (mm) {
          var el = $('.mi', mm.el), f = bacaForm(el); if (logoBaru !== undefined) f.logo = logoBaru;
          return simpanForm(el, function () { return T('transkrip.atur', f, { sesudah: [['transkrip.kelas', x.payload]] }).then(function (r) { mm.tutup(); toast(r.pesan); Router.muatUlang(); }); });
        } }] });
      var segarLogo = function (u) { $('#trLogoGbr', m.el).innerHTML = gbr(u); $('#trLogoKet', m.el).textContent = ketLogo(); $('#trLogoHapus', m.el).hidden = !(logoBaru || (logoBaru === undefined && a.logoSendiri)); };
      $('#trLogoIn', m.el).addEventListener('change', function (e) {
        var f = e.target.files[0]; if (!f) return;
        if (!/^image\//.test(f.type)) { toast('Pilih berkas gambar (PNG atau JPG).', 'galat'); return; }
        logoKeJpeg(f, false, 360).then(function (u) { logoBaru = u; segarLogo(u); }, function (er) { toast(er.message || 'Gambar tidak bisa dibaca.', 'galat'); });
        e.target.value = '';
      });
      $('#trLogoHapus', m.el).addEventListener('click', function () { logoBaru = ''; segarLogo(a.logoRaport || ''); });
      var pratinjau = function () {
        var tl = $('[name=tglLulus]', m.el).value, tc = $('[name=tglCetak]', m.el).value, thn = /^\d{4}/.test(tl) ? tl.slice(0, 4) : d.tahun.slice(5);
        $('#trTlPrev', m.el).textContent = Ekspor.tglIndo(tl) || 'belum diatur (baris dibiarkan kosong)';
        $('#trTcPrev', m.el).textContent = tc ? Ekspor.tglIndo(tc) : Ekspor.tglIndo(Ekspor.tglIso(new Date().getDate() + '-' + (new Date().getMonth() + 1) + '-' + new Date().getFullYear())) + ' (kosong = tanggal hari ini)';
        $('#trNoPrev', m.el).textContent = String($('[name=nomor]', m.el).value || '').replace(/\{tahun\}/gi, thn).replace(/\{urut\}/gi, '01') || '(kosong)';
      };
      m.el.addEventListener('input', function (e) { if (e.target.matches('[name=tglLulus],[name=tglCetak],[name=nomor]')) pratinjau(); });
      m.el.addEventListener('change', function (e) { if (e.target.matches('[name=tglLulus],[name=tglCetak]')) pratinjau(); });
      pratinjau();
    });
  }
};
