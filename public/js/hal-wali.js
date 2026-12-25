/* =====================================================================
   hal-wali.js · Absensi & Catatan, Leger, Peringkat, Cetak Raport
   ===================================================================== */
function paramKelasWali(id, q) {
  var st = HST[id] || {}, per = Pilih.periodeDari(q.periode || st.periode), kl = Pilih.kelasWali(per.tahun);
  var kelas = kl.indexOf(q.kelas) >= 0 ? q.kelas : kl.indexOf(st.kelas) >= 0 ? st.kelas : kl[0] || '';
  return { per: per, kelas: kelas, kelasL: kl, payload: { kelas: kelas, tahun: per.tahun, semester: per.semester } };
}
/* pilihan kelas + "Seluruh kelas X/XI/XII" (semua jurusan). Nama kelas boleh berawalan angka (10 AKL) atau romawi (X AKL). */
function tingkatDariNama(n) {
  var inf = Pilih.kelasInfo(n); if (inf && inf.tingkat) return inf.tingkat;
  var a = String(n).trim().split(/[\s\-_]+/)[0].toUpperCase(); return { '10': 'X', 'X': 'X', '11': 'XI', 'XI': 'XI', '12': 'XII', 'XII': 'XII' }[a] || '';
}
function paramGabungan(id, q) {
  var x = paramKelasWali(id, q), st = HST[id] || {}, v = q.kelas && q.kelas.charAt(0) === '*' ? q.kelas : (!q.kelas && st.kelas && st.kelas.charAt(0) === '*' ? st.kelas : '');
  var tk = {}; x.kelasL.forEach(function (n) { var t = tingkatDariNama(n); if (t) tk[t] = 1; });
  var ang = { X: '10', XI: '11', XII: '12' };
  var gab = ['X', 'XI', 'XII'].filter(function (t) { return tk[t]; }).map(function (t) { return { v: '*' + t, l: 'Seluruh kelas ' + ang[t] + ' (' + t + ', semua jurusan)' }; });
  x.kelasOpsi = gab.concat(x.kelasL.map(function (n) { return { v: n, l: n }; }));
  if (v && gab.some(function (g) { return g.v === v; })) { x.kelas = v; x.gabungan = true; x.payload = { tingkat: v.slice(1), tahun: x.per.tahun, semester: x.per.semester }; }
  return x;
}
function filterKelas(st, x, tambahan) {
  return '<div class="kartu" style="margin-bottom:20px"><div class="filter">' + bidang({ nama: 'periode', label: 'Tahun Pelajaran · Semester', jenis: 'select', opsi: Pilih.opsiPeriode(Pilih.periodeNilai(x.per)) }) +
    bidang({ nama: 'kelas', label: 'Kelas', jenis: 'select', opsi: x.kelasL.length ? Pilih.opsi(x.kelasOpsi || x.kelasL, x.kelas) : '<option>Tidak ada kelas</option>' }) + (tambahan ? '<div class="aksi">' + tambahan + '</div>' : '') + '</div></div>';
}
function pasangFilterKelas(ctx, id, ekstra) {
  ctx.on('change', '.filter select', function (e, t) { Router.cekPenjaga().then(function (ok) { if (!ok) { Router.tampilkan({ diam: true }); return; } var q = Object.assign({ periode: ctx.st.periode, kelas: ctx.st.kelas }, ekstra || {}); q[t.name] = t.value; if (t.name === 'periode') ctx.st.periode = t.value; Router.ke(id, q); }); });
}
function tanpaKelas(ctx, judul) {
  ctx.el.innerHTML = judulHal(judul) + '<div class="kartu">' + kosong('Belum ada kelas perwalian', Sesi.punya('admin') ? 'Buat kelas di menu Mapel, Kelas & Pengguna.' : 'Anda belum ditetapkan sebagai wali kelas pada periode ini.', 'school') + '</div>';
}

/* ---------- ABSENSI & CATATAN */
Router.daftar('absensi', {
  judul: 'Kehadiran & Catatan SAS', kerangka: 'tabel',
  param: function (q) { return paramKelasWali('absensi', q); },
  muat: function (q) { var x = this.param(q); return x.kelas ? [['absensi.daftar', x.payload]] : []; },
  render: function (ctx) {
    var x = this.param(ctx.q), st = ctx.st; st.periode = Pilih.periodeNilai(x.per); st.kelas = x.kelas;
    if (!x.kelas) return tanpaKelas(ctx, 'Kehadiran & Catatan SAS');
    var tab = ctx.q.tab || st.tab || 'hadir'; st.tab = tab;
    return Q('absensi.daftar', x.payload).then(function (d) {
      if (ctx.basi()) return;
      var kepala = judulHal('Kehadiran & Catatan SAS <span class="lencana">' + esc(d.kelas) + '</span>', 'Rekapitulasi ketidakhadiran, ekstrakurikuler, prestasi, dan catatan wali kelas untuk raport SAS semester ' + esc(d.periode.semester + ' ' + d.periode.tahun),
        '<button class="btn" data-aksi="ekspor">' + ikon('download', 'k') + ' Ekspor Rekap</button>') + filterKelas(st, x) +
        (!d.bisaUbah ? '<div class="catatan oranye" style="margin-bottom:16px">' + ikon('info') + '<span>' + (d.periode.aktif === false ? 'Periode ini bukan periode aktif.' : 'Hanya wali kelas ' + esc(d.kelas) + ' yang dapat mengubah data ini.') + ' Tampilan hanya-baca.</span></div>' : '') +
        '<div class="tab-garis" role="tablist"><button data-aksi="tab" data-t="hadir" class="' + (tab === 'hadir' ? 'aktif' : '') + '">' + ikon('event_available', 'k') + ' Ketidakhadiran</button><button data-aksi="tab" data-t="catatan" class="' + (tab === 'catatan' ? 'aktif' : '') + '">' + ikon('sports_soccer', 'k') + ' Ekskul, Prestasi & Catatan</button></div>';
      ctx.aksi('tab', function (e, t) { Router.cekPenjaga().then(function (ok) { if (ok) { st.tab = t.dataset.t; Router.ke('absensi', { periode: st.periode, kelas: st.kelas, tab: t.dataset.t }); } }); });
      ctx.aksi('ekspor', function () { unduhBerkas(namaBerkas('Rekap Absensi ' + d.kelas + ' ' + d.periode.tahun.replace('/', '-') + ' ' + d.periode.semester) + '.xlsx', Ekspor.absensiXLSX(d, App.boot.set), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); toast('Rekap absensi diunduh.'); });
      pasangFilterKelas(ctx, 'absensi', { tab: tab });
      if (tab === 'hadir') Absensi.hadir(ctx, d, kepala, x); else Absensi.catatan(ctx, d, kepala, x);
    });
  }
});
var Absensi = {
  hadir: function (ctx, d, kepala, x) {
    var st = ctx.st, draf = {}, asli = {}, ubah = {}, cari = '';
    d.baris.forEach(function (b) { draf[b.nisn] = { sakit: b.sakit || 0, izin: b.izin || 0, alpa: b.alpa || 0 }; asli[b.nisn] = JSON.stringify(draf[b.nisn]); if (!b.terisi && d.bisaUbah) ubah[b.nisn] = 1; });
    var aksi = x.aksi || { daftar: 'absensi.daftar', simpan: 'absensi.simpan' }, hari = Number(x.hari || App.boot.set.HARI_EFEKTIF) || 110, terakhir = d.baris.map(function (b) { return b.diubah; }).filter(Boolean).sort().pop();
    var ringkas = function () {
      var t = { sakit: 0, izin: 0, alpa: 0 }, perhatian = 0; d.baris.forEach(function (b) { var o = draf[b.nisn]; t.sakit += +o.sakit; t.izin += +o.izin; t.alpa += +o.alpa; if (+o.alpa >= 3 || (+o.sakit + +o.izin + +o.alpa) >= hari * 0.1) perhatian++; });
      var total = hari * d.baris.length || 1, absen = t.sakit + t.izin + t.alpa, hadir = Math.max(0, total - absen), p = Math.round(hadir / total * 1000) / 10;
      return '<div class="kartu"><div class="kartu-kepala"><h3>Ringkasan Kehadiran</h3><span class="lencana hijau">' + (d.periode.aktif === false ? 'Arsip' : 'Aktif') + '</span></div><div class="donat-wadah"><svg width="190" height="190" viewBox="0 0 190 190"><circle cx="95" cy="95" r="76" fill="none" stroke="#EAF1FF" stroke-width="20"/>' + (function () {
        var k = 2 * Math.PI * 76, seg = [[hadir, '#2563EB'], [t.sakit, '#F59E0B'], [t.izin, '#047857'], [t.alpa, '#DC2626']], off = 0, s = '';
        seg.forEach(function (g) { var len = k * g[0] / total; if (len > 0) s += '<circle cx="95" cy="95" r="76" fill="none" stroke="' + g[1] + '" stroke-width="20" stroke-dasharray="' + len + ' ' + k + '" stroke-dashoffset="' + (-off) + '" transform="rotate(-90 95 95)"/>'; off += len; });
        return s; })() + '</svg><div class="tengah"><b>' + fmt.angka(p, 1) + '%</b><small>Kehadiran</small></div></div>' +
        '<div style="display:grid;gap:12px;margin-top:20px">' + [['#2563EB', 'Hadir', hadir], ['#F59E0B', 'Sakit', t.sakit], ['#047857', 'Izin', t.izin], ['#DC2626', 'Tanpa Keterangan', t.alpa]].map(function (r) { return '<div class="baris renggang"><span><i style="display:inline-block;width:10px;height:10px;border-radius:50%;background:' + r[0] + ';margin-right:10px"></i>' + r[1] + '</span><b' + (r[1] === 'Tanpa Keterangan' && r[2] ? ' style="color:var(--merah)"' : '') + '>' + fmt.angka(r[2]) + ' Hari</b></div>'; }).join('') + '</div>' +
        '<hr class="garis-pemisah" style="margin:18px 0"><div class="grid g2" style="gap:12px"><div class="item-progres"><small>Hari Efektif</small><b style="font-size:18px">' + hari + ' Hari</b></div><div class="item-progres"><small>Perlu Perhatian</small><b style="font-size:18px;color:' + (perhatian ? 'var(--merah)' : 'inherit') + '">' + perhatian + ' Siswa</b></div></div></div>';
    };
    var stepper = function (b, k) { var v = draf[b.nisn][k], ub = JSON.parse(asli[b.nisn])[k] !== v; return '<div class="stepper' + (ub ? ' ubah' : '') + '"><button type="button" data-step="-1" data-n="' + esc(b.nisn) + '" data-k="' + k + '" aria-label="Kurangi"' + (d.bisaUbah ? '' : ' disabled') + '>' + ikon('remove', 'k') + '</button><input inputmode="numeric" value="' + v + '" data-n="' + esc(b.nisn) + '" data-k="' + k + '" aria-label="' + k + ' ' + esc(b.nama) + '"' + (d.bisaUbah ? '' : ' disabled') + '><button type="button" data-step="1" data-n="' + esc(b.nisn) + '" data-k="' + k + '" aria-label="Tambah"' + (d.bisaUbah ? '' : ' disabled') + '>' + ikon('add', 'k') + '</button></div>'; };
    var baris = function () {
      var f = d.baris.filter(function (b) { return !cari || b.nama.toLowerCase().indexOf(cari) >= 0 || String(b.nis).indexOf(cari) >= 0; });
      return f.map(function (b) { return '<tr><td class="redup">' + b.no + '</td><td><div class="baris" style="flex-wrap:nowrap"><span class="avatar k">' + esc(inisial(b.nama)) + '</span><div class="nama"><b>' + esc(b.nama) + '</b><small>NIS: ' + esc(b.nis) + (b.status === 'terbit' ? ' · ' + ikon('lock', 'k') + ' terbit' : '') + '</small></div></div></td><td class="tengah">' + stepper(b, 'sakit') + '</td><td class="tengah">' + stepper(b, 'izin') + '</td><td class="tengah">' + stepper(b, 'alpa') + '</td></tr>'; }).join('') || '<tr><td colspan="5">' + kosong('Tidak ada siswa', '', 'group') + '</td></tr>';
    };
    ctx.el.innerHTML = kepala + '<div class="g-dash"><div class="kartu rapat"><div class="kartu-kepala"><div class="baris"><h3>Daftar Kehadiran Siswa</h3><span class="lencana abu">' + d.baris.length + ' Siswa</span></div><div class="input-ikon" style="min-width:220px">' + ikon('search') + '<input class="input" id="cariAbs" placeholder="Filter nama siswa…"></div></div>' +
      '<div class="tabel-wadah" style="margin-top:14px"><table class="data kartu-hp"><thead><tr><th style="width:50px">No</th><th>Nama Siswa</th><th class="tengah">Sakit</th><th class="tengah">Izin</th><th class="tengah">Tanpa Keterangan</th></tr></thead><tbody id="tbAbs">' + baris() + '</tbody></table></div>' +
      (d.bisaUbah ? '<div class="kaki-tabel"><span id="infoAbs">' + ikon('check_circle', 'k') + ' ' + (terakhir ? 'Terakhir disimpan: ' + esc(fmt.waktu(terakhir)) : 'Belum pernah disimpan') + '</span><button class="btn utama" data-aksi="simpanAbs">' + ikon('save', 'k') + ' Simpan Absensi</button></div>' : '') + '</div><div id="ringkasAbs">' + ringkas() + '</div></div>';
    var segar = function () { $('#ringkasAbs', ctx.el).innerHTML = ringkas(); var n = Object.keys(ubah).length, i = $('#infoAbs', ctx.el); if (i) { i.style.color = n ? 'var(--biru)' : ''; i.innerHTML = n ? ikon('edit_note', 'k') + ' ' + n + ' siswa belum disimpan' : ikon('check_circle', 'k') + ' Semua tersimpan'; } };
    var set = function (n, k, v) { v = Math.max(0, Math.min(200, parseInt(v, 10) || 0)); draf[n][k] = v; if (JSON.stringify(draf[n]) !== asli[n]) ubah[n] = 1; else delete ubah[n]; var inp = $('input[data-n="' + n + '"][data-k="' + k + '"]', ctx.el); if (inp) { inp.value = v; inp.parentNode.classList.toggle('ubah', JSON.parse(asli[n])[k] !== v); } segar(); };
    Router.penjaga = function () { var n = Object.keys(ubah).filter(function (k) { return JSON.stringify(draf[k]) !== asli[k]; }).length; return n ? n + ' data absensi belum disimpan. Tinggalkan halaman?' : null; };
    ctx.on('click', '[data-step]', function (e, t) { set(t.dataset.n, t.dataset.k, draf[t.dataset.n][t.dataset.k] + Number(t.dataset.step)); });
    ctx.on('input', '.stepper input', function (e, t) { set(t.dataset.n, t.dataset.k, t.value); });
    ctx.on('focus', '.stepper input', function (e, t) { setTimeout(function () { t.select(); }, 0); });
    ctx.on('input', '#cariAbs', function (e, t) { cari = t.value.toLowerCase(); $('#tbAbs', ctx.el).innerHTML = baris(); });
    ctx.aksi('simpanAbs', function (e, btn) {
      var daftar = Object.keys(ubah); if (!daftar.length) { toast('Tidak ada perubahan.', 'info'); return; }
      btn.classList.add('memuat');
      T(aksi.simpan, { kelas: d.kelas, baris: daftar.map(function (n) { return Object.assign({ nisn: n }, draf[n]); }) }, { sesudah: [[aksi.daftar, x.payload]] }).then(function (r) { Router.penjaga = null; toast(r.pesan); Router.muatUlang(); }, function (er) { btn.classList.remove('memuat'); galatToast(er); });
    });
  },
  catatan: function (ctx, d, kepala, x) {
    var st = ctx.st, pilih = d.baris.filter(function (b) { return b.nisn === (ctx.q.nisn || st.nisnCat); })[0] || d.baris[0];
    if (!pilih) { ctx.el.innerHTML = kepala + '<div class="kartu">' + kosong('Tidak ada siswa', '', 'group') + '</div>'; return; }
    st.nisnCat = pilih.nisn;
    var terisi = function (b) { return b.catatan && b.ekskul.length; };
    var PRED = ['Sangat Baik', 'Baik', 'Cukup', 'Kurang'], ro = d.bisaUbah && pilih.status !== 'terbit' ? '' : ' disabled';
    var ekRow = function (e) { var opsi = d.ekskulDaftar.slice(); if (e.nama && opsi.indexOf(e.nama) < 0) opsi.push(e.nama); return '<div class="grid" data-ek style="grid-template-columns:minmax(0,1.2fr) minmax(0,.9fr) minmax(0,2fr) auto;gap:10px;align-items:center"><select class="input" data-f="nama"' + ro + '><option value="">pilih</option>' + Pilih.opsi(opsi, e.nama) + '</select><select class="input" data-f="predikat"' + ro + '>' + Pilih.opsi(PRED, e.predikat || 'Baik') + '</select><input class="input" data-f="ket" maxlength="160" placeholder="Keterangan" value="' + esc(e.ket || '') + '"' + ro + '>' + (ro ? '<span></span>' : '<button class="btn-ikon hapus" data-aksi="hapusBaris" aria-label="Hapus">' + ikon('delete', 'k') + '</button>') + '</div>'; };
    var prRow = function (e) { return '<div class="grid" data-pr style="grid-template-columns:minmax(0,2fr) minmax(0,2fr) auto;gap:10px;align-items:center"><input class="input" data-f="jenis" maxlength="80" placeholder="Jenis prestasi, mis. Juara 1 LKS Kabupaten" value="' + esc(e.jenis || '') + '"' + ro + '><input class="input" data-f="ket" maxlength="160" placeholder="Keterangan" value="' + esc(e.ket || '') + '"' + ro + '>' + (ro ? '<span></span>' : '<button class="btn-ikon hapus" data-aksi="hapusBaris" aria-label="Hapus">' + ikon('delete', 'k') + '</button>') + '</div>'; };
    var naik = { X: 'XI', XI: 'XII' }[d.tingkat], opsiKep = d.tingkat === 'XII' ? ['Lulus', 'Tidak Lulus'] : ['Naik ke kelas ' + naik, 'Tinggal di kelas ' + d.tingkat];
    var TEMPLAT = ['Pertahankan prestasimu dan terus kembangkan potensi diri.', 'Tingkatkan kedisiplinan dan kehadiran di kelas.', 'Tingkatkan konsistensi belajar dan keaktifan bertanya.', 'Perbanyak latihan praktik sesuai bidang keahlian.'];
    ctx.el.innerHTML = kepala + '<div class="md"><div class="kartu rapat"><div class="kartu-kepala" style="padding-bottom:14px"><h3>Daftar Siswa</h3><span class="redup">' + d.baris.filter(terisi).length + '/' + d.baris.length + ' lengkap</span></div><div class="daftar-pilih daftar-siswa">' +
      d.baris.map(function (b) { return '<button data-aksi="pilihSiswa" data-n="' + esc(b.nisn) + '" class="' + (b.nisn === pilih.nisn ? 'aktif' : '') + '"><b>' + esc(b.nama) + '</b>' + (b.status === 'terbit' ? '<span class="lencana hijau">' + ikon('lock', 'k') + 'Terbit</span>' : terisi(b) ? '<span class="lencana hijau">Lengkap</span>' : '<span class="lencana oranye">Belum</span>') + '<small>NIS ' + esc(b.nis) + ' • ' + b.ekskul.length + ' ekskul</small></button>'; }).join('') + '</div></div>' +
      '<div class="kartu" id="edCat"><div class="baris renggang"><div class="baris"><span class="avatar">' + esc(inisial(pilih.nama)) + '</span><div><h3 style="font-size:18px">' + esc(pilih.nama) + '</h3><small class="redup">NIS ' + esc(pilih.nis) + ' • NISN ' + esc(pilih.nisn) + '</small></div></div>' + (pilih.status === 'terbit' ? '<span class="lencana hijau">' + ikon('lock', 'k') + 'Raport terbit · terkunci</span>' : '') + '</div><hr class="garis-pemisah" style="margin:18px 0">' +
      '<div class="baris renggang" style="margin-bottom:10px"><b>Ekstrakurikuler</b>' + (ro ? '' : '<button class="btn kecil" data-aksi="tambahEk">' + ikon('add', 'k') + ' Tambah</button>') + '</div><div id="lsEk" style="display:grid;gap:10px">' + (pilih.ekskul.length ? pilih.ekskul.map(ekRow).join('') : ekRow({})) + '</div>' +
      '<div class="baris renggang" style="margin:22px 0 10px"><b>Prestasi</b>' + (ro ? '' : '<button class="btn kecil" data-aksi="tambahPr">' + ikon('add', 'k') + ' Tambah</button>') + '</div><div id="lsPr" style="display:grid;gap:10px">' + (pilih.prestasi.length ? pilih.prestasi.map(prRow).join('') : '<div class="redup" id="prKosong" style="font-size:13px">Belum ada prestasi. Kosongkan bila tidak ada.</div>') + '</div>' +
      '<div class="bidang" data-bidang="catatan" style="margin-top:22px"><div class="baris renggang"><label class="lbl" for="taCat">Catatan Wali Kelas</label><small id="hitCat">' + pilih.catatan.length + '/600</small></div><textarea class="input" id="taCat" maxlength="600" rows="4" placeholder="Tuliskan catatan perkembangan siswa…"' + ro + '>' + esc(pilih.catatan) + '</textarea>' +
      (ro ? '' : '<div class="baris" style="gap:6px">' + TEMPLAT.map(function (t, i) { return '<button class="chip-pilih" data-aksi="templat" data-i="' + i + '">' + esc(t.slice(0, 34)) + '…</button>'; }).join('') + '</div>') + '<span class="galat" hidden></span></div>' +
      (d.genap ? '<div class="bidang" style="margin-top:18px"><label class="lbl" for="selKep">Keputusan akhir tahun</label><select class="input" id="selKep"' + ro + '><option value="">belum ditentukan</option>' + Pilih.opsi(opsiKep, pilih.keputusan) + '</select></div>' : '') +
      (ro ? '' : '<hr class="garis-pemisah" style="margin:20px 0"><div class="baris" style="justify-content:flex-end"><button class="btn" data-aksi="simpanCat" data-lanjut="0">' + ikon('save', 'k') + ' Simpan</button><button class="btn utama" data-aksi="simpanCat" data-lanjut="1">Simpan & lanjut ' + ikon('arrow_forward', 'k') + '</button></div>') + '</div></div>';
    var ambil = function () {
      return { ekskul: $$('[data-ek]', ctx.el).map(function (r) { return { nama: $('[data-f=nama]', r).value, predikat: $('[data-f=predikat]', r).value, ket: $('[data-f=ket]', r).value }; }).filter(function (e) { return e.nama; }),
        prestasi: $$('[data-pr]', ctx.el).map(function (r) { return { jenis: $('[data-f=jenis]', r).value, ket: $('[data-f=ket]', r).value }; }).filter(function (e) { return e.jenis; }),
        catatan: $('#taCat', ctx.el).value, keputusan: $('#selKep', ctx.el) ? $('#selKep', ctx.el).value : pilih.keputusan };
    };
    var awal = JSON.stringify(ambil());
    Router.penjaga = function () { return !ro && JSON.stringify(ambil()) !== awal ? 'Catatan ' + pilih.nama + ' belum disimpan. Tinggalkan?' : null; };
    ctx.aksi('pilihSiswa', function (e, t) { Router.cekPenjaga().then(function (ok) { if (ok) { st.nisnCat = t.dataset.n; Router.penjaga = null; Router.ke('absensi', { periode: st.periode, kelas: st.kelas, tab: 'catatan', nisn: t.dataset.n }, true); } }); });
    ctx.aksi('tambahEk', function () { $('#lsEk', ctx.el).insertAdjacentHTML('beforeend', ekRow({})); });
    ctx.aksi('tambahPr', function () { var k = $('#prKosong', ctx.el); if (k) k.remove(); $('#lsPr', ctx.el).insertAdjacentHTML('beforeend', prRow({})); $$('[data-pr] input', ctx.el).slice(-2)[0].focus(); });
    ctx.aksi('hapusBaris', function (e, t) { t.closest('[data-ek],[data-pr]').remove(); });
    ctx.aksi('templat', function (e, t) { var ta = $('#taCat', ctx.el), v = TEMPLAT[+t.dataset.i]; ta.value = (ta.value.trim() ? ta.value.trim() + ' ' : '') + v; $('#hitCat', ctx.el).textContent = ta.value.length + '/600'; ta.focus(); });
    ctx.on('input', '#taCat', function (e, t) { $('#hitCat', ctx.el).textContent = t.value.length + '/600'; });
    ctx.aksi('simpanCat', function (e, btn) {
      var data = ambil(), lanjut = btn.dataset.lanjut === '1', idx = d.baris.indexOf(pilih), next = d.baris[idx + 1];
      btn.classList.add('memuat');
      T('catatan.simpan', Object.assign({ kelas: d.kelas, nisn: pilih.nisn }, data), { sesudah: [['absensi.daftar', x.payload]] }).then(function (r) {
        Router.penjaga = null; toast(r.pesan);
        if (lanjut && next) { st.nisnCat = next.nisn; Router.ke('absensi', { periode: st.periode, kelas: st.kelas, tab: 'catatan', nisn: next.nisn }, true); } else Router.muatUlang();
      }, function (er) { btn.classList.remove('memuat'); if (er.fields) tampilGalat(ctx.el, er.fields); galatToast(er); });
    });
  }
};

/* Tab Ekstrakurikuler STS: per siswa, daftar kegiatan + nilai/keterangan (opsional). Tercetak di baris Ekstrakurikuler · KEGIATAN raport STS. */
Absensi.ekskulSts = function (ctx, d, kepala, x) {
  var st = ctx.st, pilih = d.baris.filter(function (b) { return b.nisn === (ctx.q.nisn || st.nisnEk); })[0] || d.baris[0];
  if (!pilih) { ctx.el.innerHTML = kepala + '<div class="kartu">' + kosong('Tidak ada siswa', '', 'group') + '</div>'; return; }
  st.nisnEk = pilih.nisn;
  var ro = d.bisaUbah ? '' : ' disabled', KET = ['Sangat Baik', 'Baik', 'Cukup', 'Aktif'], MAKS = 6;
  var ekRow = function (e) {
    var opsi = (d.ekskulDaftar || []).slice(); if (e.nama && opsi.indexOf(e.nama) < 0) opsi.push(e.nama);
    return '<div class="ek-baris" data-ek><select class="input" data-f="nama" aria-label="Nama ekstrakurikuler"' + ro + '><option value="">pilih ekstrakurikuler</option>' + Pilih.opsi(opsi, e.nama) + '</select>' +
      '<input class="input" data-f="ket" list="dlKetEk" maxlength="40" placeholder="Nilai / keterangan (opsional)" aria-label="Nilai atau keterangan" value="' + esc(e.ket || '') + '"' + ro + '>' +
      (ro ? '<span></span>' : '<button class="btn-ikon hapus" data-aksi="hapusEk" aria-label="Hapus baris">' + ikon('delete', 'k') + '</button>') + '</div>';
  };
  var nIsi = d.baris.filter(function (b) { return b.ekskul.length; }).length;
  ctx.el.innerHTML = kepala + '<datalist id="dlKetEk">' + KET.map(function (k) { return '<option value="' + k + '">'; }).join('') + '</datalist>' +
    '<div class="md"><div class="kartu rapat"><div class="kartu-kepala" style="padding-bottom:14px"><h3>Daftar Siswa</h3><span class="redup">' + nIsi + '/' + d.baris.length + ' terisi</span></div><div class="daftar-pilih daftar-siswa">' +
    d.baris.map(function (b) { return '<button data-aksi="pilihSiswa" data-n="' + esc(b.nisn) + '" class="' + (b.nisn === pilih.nisn ? 'aktif' : '') + '"><b>' + esc(b.nama) + '</b>' + (b.ekskul.length ? '<span class="lencana hijau">' + b.ekskul.length + ' ekskul</span>' : '<span class="lencana oranye">Belum</span>') + '<small>NIS ' + esc(b.nis) + ' • ' + (b.ekskul.length ? esc(b.ekskul.map(function (e) { return e.nama; }).join(', ')) + (b.ekskulSts ? '' : ' (dari SAS)') : 'belum ada ekskul') + '</small></button>'; }).join('') + '</div></div>' +
    '<div class="kartu" id="edEk"><div class="baris" style="flex-wrap:nowrap"><span class="avatar">' + esc(inisial(pilih.nama)) + '</span><div style="min-width:0"><h3 style="font-size:18px">' + esc(pilih.nama) + '</h3><small class="redup">NIS ' + esc(pilih.nis) + ' • ' + esc(d.kelas) + '</small></div></div>' +
    (!pilih.ekskulSts && pilih.ekskul.length ? '<div class="catatan" style="margin-top:14px">' + ikon('info') + '<span>Daftar ini diambil dari Kehadiran &amp; Catatan SAS. Simpan untuk menetapkannya sebagai ekstrakurikuler STS.</span></div>' : '') +
    '<hr class="garis-pemisah" style="margin:18px 0"><div class="baris renggang" style="margin-bottom:10px"><b>Ekstrakurikuler</b>' + (ro ? '' : '<button class="btn kecil" data-aksi="tambahEk">' + ikon('add', 'k') + ' Tambah</button>') + '</div>' +
    '<div id="lsEk" style="display:grid;gap:10px">' + (pilih.ekskul.length ? pilih.ekskul.map(ekRow).join('') : ekRow({})) + '</div>' +
    '<p class="redup" style="font-size:13px;margin-top:12px">Tercetak di baris <b>Ekstrakurikuler · KEGIATAN</b> raport STS. Nilai/keterangan boleh dikosongkan (tercetak "-"). Pilihan ekskul diatur admin di Pengaturan.</p>' +
    (ro ? '' : '<hr class="garis-pemisah" style="margin:20px 0"><div class="baris ek-aksi"><button class="btn" data-aksi="ekSemua">' + ikon('done_all', 'k') + ' Terapkan ke semua siswa</button><span class="isi"></span><button class="btn" data-aksi="simpanEk" data-lanjut="0">' + ikon('save', 'k') + ' Simpan</button><button class="btn utama" data-aksi="simpanEk" data-lanjut="1">Simpan &amp; lanjut ' + ikon('arrow_forward', 'k') + '</button></div>') + '</div></div>';
  var ambil = function () { return $$('[data-ek]', ctx.el).map(function (r) { return { nama: $('[data-f=nama]', r).value, ket: $('[data-f=ket]', r).value.trim() }; }).filter(function (e) { return e.nama; }); };
  var awal = JSON.stringify(ambil());
  Router.penjaga = function () { return !ro && JSON.stringify(ambil()) !== awal ? 'Ekstrakurikuler ' + pilih.nama + ' belum disimpan. Tinggalkan?' : null; };
  var ke = function (nisn) { st.nisnEk = nisn; Router.penjaga = null; Router.ke('sts-absensi', { periode: st.periode, kelas: st.kelas, tab: 'ekskul', nisn: nisn }, true); };
  ctx.aksi('pilihSiswa', function (e, t) { Router.cekPenjaga().then(function (ok) { if (ok) ke(t.dataset.n); }); });
  ctx.aksi('tambahEk', function () { if ($$('[data-ek]', ctx.el).length >= MAKS) { toast('Maksimal ' + MAKS + ' ekstrakurikuler per siswa.', 'info'); return; } $('#lsEk', ctx.el).insertAdjacentHTML('beforeend', ekRow({})); $$('[data-ek] select', ctx.el).slice(-1)[0].focus(); });
  ctx.aksi('hapusEk', function (e, t) { var r = t.closest('[data-ek]'); if ($$('[data-ek]', ctx.el).length > 1) r.remove(); else { $('[data-f=nama]', r).value = ''; $('[data-f=ket]', r).value = ''; } });
  var cekGanda = function (l) { var lihat = {}; return l.filter(function (e) { var k = e.nama.toLowerCase(); if (lihat[k]) return true; lihat[k] = 1; return false; }).length; };
  ctx.aksi('simpanEk', function (e, btn) {
    var data = ambil(), lanjut = btn.dataset.lanjut === '1', idx = d.baris.indexOf(pilih), next = d.baris[idx + 1];
    if (cekGanda(data)) { toast('Ada ekstrakurikuler yang dipilih dua kali.', 'galat'); return; }
    btn.classList.add('memuat');
    T('sts.ekskul.simpan', { kelas: d.kelas, nisn: pilih.nisn, ekskul: data }, { sesudah: [['sts.absensi.daftar', x.payload]] }).then(function (r) {
      Router.penjaga = null; toast(r.pesan);
      if (lanjut && next) ke(next.nisn); else Router.muatUlang();
    }, function (er) { btn.classList.remove('memuat'); galatToast(er); });
  });
  ctx.aksi('ekSemua', function (e, btn) {
    var data = ambil();
    if (!data.length) { toast('Pilih minimal satu ekstrakurikuler lebih dulu.', 'info'); return; }
    if (cekGanda(data)) { toast('Ada ekstrakurikuler yang dipilih dua kali.', 'galat'); return; }
    konfirmasi('Terapkan ke semua siswa ' + esc(d.kelas) + '?', '<b>' + esc(data.map(function (z) { return z.nama + (z.ket ? ' (' + z.ket + ')' : ''); }).join(', ')) + '</b> ditambahkan ke ' + d.baris.length + ' siswa. Ekstrakurikuler lain yang sudah diisi tetap ada.', 'Terapkan').then(function (ok) {
      if (!ok) return;
      btn.classList.add('memuat');
      T('sts.ekskul.simpan', { kelas: d.kelas, semua: true, ekskul: data }, { sesudah: [['sts.absensi.daftar', x.payload]] }).then(function (r) { Router.penjaga = null; toast(r.pesan); Router.muatUlang(); }, function (er) { btn.classList.remove('memuat'); galatToast(er); });
    });
  });
};

/* ---------- LEGER */
Router.daftar('leger', {
  judul: 'Leger Nilai SAS', kerangka: 'tabel',
  param: function (q) { return paramGabungan('leger', q); },
  muat: function (q) { var x = this.param(q); return x.kelas ? [[x.gabungan ? 'leger.tingkat' : 'leger.data', x.payload]] : []; },
  render: function (ctx) {
    var x = this.param(ctx.q), st = ctx.st; st.periode = Pilih.periodeNilai(x.per); st.kelas = x.kelas;
    if (!x.kelas) return tanpaKelas(ctx, 'Leger Nilai SAS');
    return Q(x.gabungan ? 'leger.tingkat' : 'leger.data', x.payload).then(function (d0) {
      if (ctx.basi()) return;
      var satu = function (d) {
      var umum = d.mapel.filter(function (m) { return m.kelompok === 'Umum'; }), kej = d.mapel.filter(function (m) { return m.kelompok !== 'Umum'; }), s = d.stat;
      var sel = function (v, m) { return '<td class="tengah' + (v !== null && v < m.kkm ? ' bawah-kkm' : '') + '">' + (v === null ? '<span class="redup">–</span>' : v) + '</td>'; };
      return '<div class="grid g4 hp2" style="margin-bottom:20px">' + [['groups', 'w-biru', 'Total Siswa', s.total + ' Siswa'], ['insert_chart', 'w-biru', 'Rata-rata Kelas', fmt.rata(s.rataKelas)], ['trophy', 'w-hijau', 'Rata-rata Tertinggi', fmt.rata(s.tertinggi)], ['warning', 'w-oranye', 'Nilai < ' + s.kkm + ' (KKM)', s.bawahKKM + ' Nilai']].map(function (k, i) { return '<div class="kartu stat-h"><div class="ik-wadah ' + k[1] + '" style="width:48px;height:48px;border-radius:12px;display:grid;place-items:center">' + ikon(k[0] === 'groups' ? 'group' : k[0]) + '</div><div><div class="redup" style="font-size:13px">' + k[2] + '</div><div class="nilai" style="font-weight:700' + (i === 3 && s.bawahKKM ? ';color:var(--oranye-tua)' : '') + '">' + k[3] + '</div></div></div>'; }).join('') + '</div>' +
        '<div class="kartu rapat"><div class="kartu-kepala"><h3>Tabel Leger Nilai · <span style="color:var(--biru)">' + esc(d.kelas) + '</span></h3><p>Geser tabel ke kanan untuk melihat seluruh mata pelajaran</p></div><div class="tabel-wadah" style="margin-top:14px;max-height:calc(100vh - 220px)"><table class="data"><thead>' +
        '<tr><th rowspan="2" class="lekat" style="width:50px">No</th><th rowspan="2" class="sembunyi-hp">NISN</th><th rowspan="2" class="lekat-2" style="left:50px;min-width:180px">Nama</th>' + (umum.length ? '<th colspan="' + umum.length + '" class="tengah" style="background:var(--biru-muda);color:var(--biru)">Umum</th>' : '') + (kej.length ? '<th colspan="' + kej.length + '" class="tengah" style="background:#D1FAE5;color:var(--hijau-tua)">Kejuruan</th>' : '') + '<th rowspan="2" class="kanan">Jumlah</th><th rowspan="2" class="kanan">Rata-rata</th><th rowspan="2" class="tengah">Rank</th></tr>' +
        '<tr>' + umum.concat(kej).map(function (m) { return '<th class="tengah" style="top:45px" title="' + esc(m.nama) + '">' + esc(m.singkat) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        (d.baris.length ? d.baris.map(function (b) { return '<tr><td class="lekat redup">' + b.no + '</td><td class="mono sembunyi-hp">' + esc(b.nisn) + '</td><td class="lekat-2" style="left:50px"><b style="font-weight:600">' + esc(b.nama) + '</b></td>' + umum.concat(kej).map(function (m) { return sel(b.nilai[m.kode], m); }).join('') + '<td class="kanan">' + fmt.angka(b.jumlah) + '</td><td class="kanan"><b>' + fmt.rata(b.rata) + '</b></td><td class="tengah">' + (b.peringkat ? '<span class="no-pil' + (b.peringkat <= 3 ? ' emas' : '') + '">' + b.peringkat + '</span>' : '–') + '</td></tr>'; }).join('') +
          '<tr><td class="lekat"></td><td class="sembunyi-hp"></td><td class="lekat-2" style="left:50px"><b>Rata-rata mapel</b></td>' + umum.concat(kej).map(function (m) { return '<td class="tengah"><b>' + fmt.angka(d.rataMapel[m.kode], 1) + '</b></td>'; }).join('') + '<td></td><td class="kanan"><b>' + fmt.rata(s.rataKelas) + '</b></td><td></td></tr>'
          : '<tr><td colspan="99">' + kosong('Belum ada siswa', '', 'group') + '</td></tr>') + '</tbody></table></div>' +
        '<div class="kaki-tabel"><span>Menampilkan ' + d.baris.length + ' siswa · ' + s.lengkap + ' lengkap semua mapel</span><span><i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:var(--oranye-tua);margin-right:6px"></i>Nilai &lt; KKM (perlu remedial) · – belum diisi</span></div></div>';
      };
      var d = x.gabungan ? (d0.daftar[0] || { periode: d0.periode, stat: { kkm: '' } }) : d0, kkmT = d.stat ? d.stat.kkm : '';
      ctx.el.innerHTML = judulHal('Leger Nilai SAS', esc(App.boot.set.NAMA_SINGKAT || '') + ' • Rekapitulasi Nilai Akhir Semester ' + esc(d0.periode.semester + ' ' + d0.periode.tahun), '<span class="pil">KKM Sekolah: ' + kkmT + '</span>') +
        filterKelas(st, x, '<button class="btn excel" data-aksi="excel">' + ikon('description', 'k') + ' Unduh Excel' + (x.gabungan ? ' (satu lembar per kelas)' : '') + '</button>') +
        (x.gabungan ? (d0.daftar.length ? d0.daftar.map(satu).join('<div style="height:28px"></div>') : '<div class="kartu">' + kosong('Belum ada kelas', 'Tidak ada kelas pada tingkat ini.', 'school') + '</div>') : satu(d0));
      pasangFilterKelas(ctx, 'leger');
      ctx.aksi('excel', function () { unduhBerkas(namaBerkas('Leger ' + d0.kelas + ' ' + d0.periode.tahun.replace('/', '-') + ' ' + d0.periode.semester) + '.xlsx', Ekspor.legerXLSX(d0, App.boot.set), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); toast('Leger diunduh.'); });
    });
  }
});

/* ---------- PERINGKAT (SAS: dari leger nilai akhir · STS: dari rata-rata UH, Tugas, dan STS) */
function halPeringkat(id, sts) {
var JUDUL = sts ? 'Peringkat STS' : 'Peringkat SAS';
Router.daftar(id, {
  judul: JUDUL, kerangka: 'tabel',
  param: function (q) { return sts ? paramSts(id, q, true) : paramGabungan(id, q); },
  aksiData: function (x) { return sts ? 'sts.peringkat' : x.gabungan ? 'peringkat.tingkat' : 'leger.data'; },
  muat: function (q) { var x = this.param(q); return x.kelas ? [[this.aksiData(x), x.payload]] : []; },
  render: function (ctx) {
    var x = this.param(ctx.q), st = ctx.st; st.periode = Pilih.periodeNilai(x.per); st.kelas = x.kelas;
    if (!x.kelas) return sts ? tanpaKelasSts(ctx, id, JUDUL, x) : tanpaKelas(ctx, 'Peringkat Siswa');
    return Q(this.aksiData(x), x.payload).then(function (d) {
      if (ctx.basi()) return;
      var urut = d.baris.filter(function (b) { return b.peringkat; }).sort(function (a, b) { return a.peringkat - b.peringkat || a.nama.localeCompare(b.nama); }), cari = '';
      var p = function (b, kls, label) { return b ? '<div class="kartu ' + kls + '"><span class="lencana ' + (kls === 'p1' ? 'oranye' : kls === 'p3' ? 'oranye' : 'abu') + '">' + ikon(kls === 'p1' ? 'trophy' : 'workspace_premium', 'k') + ' ' + label + '</span><div class="av">' + esc(inisial(b.nama)) + '</div><div class="nm">' + esc(b.nama) + '</div><small>' + (d.gabungan ? esc(b.kelas) : 'NISN: ' + esc(b.nisn)) + '</small><div class="rt"><span>Rata-rata Nilai</span><b>' + fmt.rata(b.rata) + '</b></div></div>' : '<div></div>'; };
      var tabel = function () { var f = urut.filter(function (b) { return !cari || b.nama.toLowerCase().indexOf(cari) >= 0 || String(b.nisn).indexOf(cari) >= 0; }); return f.map(function (b) { return '<tr><td><span class="no-pil' + (b.peringkat <= 3 ? ' emas' : '') + '">' + b.peringkat + '</span></td><td class="mono">' + esc(b.nisn) + '</td><td><b style="font-weight:600">' + esc(b.nama) + '</b>' + (b.lengkap ? '' : ' <span class="lencana oranye" title="' + esc(b.kurang.join(', ')) + '">' + (sts ? 'STS belum lengkap' : 'Nilai belum lengkap') + '</span>') + '</td>' + (d.gabungan ? '<td>' + esc(b.kelas) + '</td>' : '') + '<td class="kanan redup">' + fmt.angka(b.jumlah) + '</td><td class="kanan"><b>' + fmt.rata(b.rata) + '</b></td></tr>'; }).join('') || '<tr><td colspan="6">' + kosong('Belum ada nilai', '', 'leaderboard') + '</td></tr>'; };
      var dasar = sts ? 'rata-rata nilai STS per mapel (UH, Tugas, dan STS)' : 'rata-rata nilai raport';
      ctx.el.innerHTML = judulHal(sts ? 'Peringkat Siswa STS' : 'Peringkat Siswa', (d.gabungan ? 'Peringkat gabungan seluruh jurusan pada tingkat ini, berdasarkan ' + dasar + '.' : 'Rekapitulasi peringkat akademik berdasarkan ' + dasar + (sts ? ' semester ' + esc(d.periode.semester + ' ' + d.periode.tahun) : ' kelas') + '.'), '<span class="pil pil-sumber">' + ikon('sync', 'k') + ' Dihitung otomatis dari ' + (sts ? 'leger STS' : 'leger') + ' • ' + esc(d.kelas) + '</span>') +
        filterKelas(st, x, '<button class="btn excel" data-aksi="excel">' + ikon('download', 'k') + ' Unduh Excel</button>') + (sts ? infoXII(x) : '') +
        (urut.length ? '<div class="podium">' + p(urut[1], 'p2', 'Peringkat ' + (urut[1] ? urut[1].peringkat : 2)) + p(urut[0], 'p1', 'Peringkat 1') + p(urut[2], 'p3', 'Peringkat ' + (urut[2] ? urut[2].peringkat : 3)) + '</div>' : '') +
        '<div class="kartu rapat"><div class="kartu-kepala"><div><h3>Daftar Peringkat Kelas ' + esc(d.kelas) + '</h3><p>' + urut.length + ' dari ' + d.baris.length + ' siswa • Peringkat sama menunjukkan nilai rata-rata seri</p></div><div class="input-ikon" style="min-width:220px">' + ikon('search') + '<input class="input" id="cariRk" placeholder="Cari nama atau NISN…"></div></div>' +
        '<div class="tabel-wadah" style="margin-top:14px"><table class="data kartu-hp"><thead><tr><th>Peringkat</th><th>NISN</th><th>Nama Siswa</th>' + (d.gabungan ? '<th>Kelas</th>' : '') + '<th class="kanan">Jumlah Nilai</th><th class="kanan">Rata-rata</th></tr></thead><tbody id="tbRk">' + tabel() + '</tbody></table></div></div>';
      pasangFilterKelas(ctx, id);
      ctx.on('input', '#cariRk', function (e, t) { cari = t.value.toLowerCase(); $('#tbRk', ctx.el).innerHTML = tabel(); });
      ctx.aksi('excel', function () { unduhBerkas(namaBerkas('Peringkat ' + (sts ? 'STS ' : '') + d.kelas + ' ' + d.periode.tahun.replace('/', '-') + ' ' + d.periode.semester) + '.xlsx', Ekspor.peringkatXLSX(d, App.boot.set), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); toast('Peringkat ' + (sts ? 'STS ' : '') + 'diunduh.'); });
    });
  }
});
}
halPeringkat('peringkat', false);
halPeringkat('sts-peringkat', true);

/* ---------- CETAK RAPORT */
var MIME_XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
Router.daftar('raport', {
  judul: 'Cetak Raport SAS', kerangka: 'md',
  param: function (q) { return paramKelasWali('raport', q); },
  muat: function (q) { var x = this.param(q); return x.kelas ? [['raport.kelas', x.payload]] : []; },
  render: function (ctx) {
    var x = this.param(ctx.q), st = ctx.st; st.periode = Pilih.periodeNilai(x.per); st.kelas = x.kelas;
    if (!x.kelas) return tanpaKelas(ctx, 'Cetak Raport SAS');
    return Q('raport.kelas', x.payload).then(function (d) {
      if (ctx.basi()) return;
      var s = d.siswa.filter(function (z) { return z.nisn === (ctx.q.nisn || st.nisn); })[0] || d.siswa[0], cari = '';
      if (s) st.nisn = s.nisn;
      var status = function (z) { return z.status === 'terbit' ? 'terbit' : z.siap ? 'siap' : 'belum'; };
      var nSiap = d.siswa.filter(function (z) { return z.siap && z.status !== 'terbit'; }).length, nTerbit = d.siswa.filter(function (z) { return z.status === 'terbit'; }).length;
      var daftar = function () { var f = d.siswa.filter(function (z) { return !cari || z.nama.toLowerCase().indexOf(cari) >= 0 || String(z.nis).indexOf(cari) >= 0 || String(z.nisn).indexOf(cari) >= 0; }); return f.map(function (z) { return '<button data-aksi="pilih" data-n="' + esc(z.nisn) + '" class="' + (s && z.nisn === s.nisn ? 'aktif' : '') + '"><b>' + esc(z.nama) + '</b>' + lencanaStatus(status(z)) + '<small>' + esc(z.nis) + ' • ' + esc(z.kelas) + '</small></button>'; }).join('') || '<div class="redup" style="padding:16px">Tidak ada siswa.</div>'; };
      var admin = Sesi.punya('admin'), rp = s ? Ekspor.raportSVG(d, s) : null;   /* halaman raport persis seperti PDF */
      ctx.el.innerHTML = judulHal('Cetak Raport SAS', 'Pratinjau, unduh, dan cetak raport Sumatif Akhir Semester ' + esc(d.periode.semester + ' ' + d.periode.tahun),
        '<button class="btn" data-aksi="kelasXlsx">' + ikon('grid_on', 'k') + ' Excel 1 kelas</button><button class="btn" data-aksi="kelasPdf">' + ikon('picture_as_pdf', 'k') + ' PDF 1 kelas</button>') +
        filterKelas(st, x) +
        (s ? '<div class="raport-tata"><div class="kiri"><div class="kep"><div class="baris renggang"><h3 style="font-size:17px;font-weight:600">Daftar Siswa</h3><span class="lencana">' + esc(d.kelas) + '</span></div><div class="input-ikon">' + ikon('search') + '<input class="input" id="cariRap" placeholder="Cari nama atau NIS…"></div><small class="redup">' + (nSiap + nTerbit) + ' siap · ' + (d.siswa.length - nTerbit - nSiap) + ' belum lengkap</small></div><div class="daftar-pilih daftar-siswa" id="lsRap" style="max-height:none;flex:1">' + daftar() + '</div></div>' +
          '<div class="kanan"><div class="bilah"><h3>' + esc(s.nama) + ' ' + lencanaStatus(status(s)) + '</h3><button class="btn excel" data-aksi="xlsx">' + ikon('grid_on', 'k') + ' Unduh Excel</button><button class="btn pdf" data-aksi="pdf">' + ikon('picture_as_pdf', 'k') + ' Unduh PDF</button>' + (DALAM_BINGKAI ? '' : '<button class="btn" data-aksi="cetak">' + ikon('print', 'k') + ' Cetak</button>') +
          (d.bisaTerbit && s.status === 'terbit' && admin ? '<button class="btn bahaya" data-aksi="buka">' + ikon('lock_open', 'k') + ' Buka kunci</button>' : '') + '</div>' +
          '<div class="lembar-wadah">' + (!s.siap && s.status !== 'terbit' ? '<div class="kurang"><b>' + ikon('warning', 'k') + ' Raport belum lengkap</b><ul>' + s.kurang.slice(0, 8).map(function (k) { return '<li>' + esc(k) + '</li>'; }).join('') + (s.kurang.length > 8 ? '<li>dan ' + (s.kurang.length - 8) + ' lainnya</li>' : '') + '</ul></div>' : '') +
          (s.status === 'terbit' ? '<div class="catatan hijau" style="max-width:794px;margin:0 auto 16px">' + ikon('lock') + '<span>Diterbitkan ' + esc(fmt.waktu(s.terbit)) + '. Nilai siswa ini terkunci' + (s.pdf ? ' dan PDF tersimpan di arsip Google Drive' : '') + '.</span></div>' : '') +
          halRaport(rp) + '</div></div></div>' : '<div class="kartu">' + kosong('Belum ada siswa di kelas ini', '', 'group') + '</div>');
      pasangFilterKelas(ctx, 'raport'); requestAnimationFrame(function () { pasKertas(ctx.el); });
      var nm = function (z, ext) { return namaBerkas('Raport ' + z.nama + ' ' + z.kelas + ' ' + d.periode.tahun.replace('/', '-') + ' ' + d.periode.semester) + '.' + ext; };
      var nmKelas = function (ext) { return namaBerkas('Raport Kelas ' + d.kelas + ' ' + d.periode.tahun.replace('/', '-') + ' ' + d.periode.semester) + '.' + ext; };
      ctx.on('input', '#cariRap', function (e, t) { cari = t.value.toLowerCase(); $('#lsRap', ctx.el).innerHTML = daftar(); });
      ctx.aksi('pilih', function (e, t) { st.nisn = t.dataset.n; Router.ke('raport', { periode: st.periode, kelas: st.kelas, nisn: t.dataset.n }, true); });
      ctx.aksi('xlsx', function (e, b) { b.classList.add('memuat'); setTimeout(function () { unduhBerkas(nm(s, 'xlsx'), Ekspor.raportXLSX(d, [s]), MIME_XLSX); b.classList.remove('memuat'); toast('Raport Excel diunduh.'); }, 20); });
      ctx.aksi('pdf', function (e, b) { b.classList.add('memuat'); setTimeout(function () { unduhBerkas(nm(s, 'pdf'), Ekspor.raportPDF(d, [s]), 'application/pdf'); b.classList.remove('memuat'); toast('Raport PDF diunduh.'); }, 20); });
      ctx.aksi('cetak', function () { if (rp) CetakF4.cetak(rp.hal.map(function (g) { return '<div class="hal-svg">' + g + '</div>'; }).join(''), { kertas: rp.kertas, judul: 'Raport ' + s.nama }); });
      ctx.aksi('kelasXlsx', function (e, b) { b.classList.add('memuat'); setTimeout(function () { unduhBerkas(nmKelas('xlsx'), Ekspor.raportXLSX(d, d.siswa), MIME_XLSX); b.classList.remove('memuat'); toast(d.siswa.length + ' raport (1 sheet per siswa) diunduh.'); }, 20); });
      ctx.aksi('kelasPdf', function (e, b) { b.classList.add('memuat'); setTimeout(function () { unduhBerkas(nmKelas('pdf'), Ekspor.raportPDF(d, d.siswa), 'application/pdf'); b.classList.remove('memuat'); toast(d.siswa.length + ' raport dalam 1 PDF diunduh.'); }, 20); });
      ctx.aksi('buka', function () {
        konfirmasi('Buka kunci raport?', 'Raport <b>' + esc(s.nama) + '</b> kembali ke status draft sehingga nilai, absensi, dan catatan bisa diperbaiki.', 'Buka kunci', 'Batal', true).then(function (ok) {
          if (ok) T('raport.bukaKunci', { kelas: d.kelas, nisn: [s.nisn] }, { sesudah: [['raport.kelas', x.payload]] }).then(function (r) { toast(r.pesan); Router.muatUlang(); }).catch(galatToast);
        });
      });
    });
  }
});


/* Pratinjau raport SAS: halaman SVG yang sama dengan PDF dan hasil cetak (selalu muat 2 halaman) */
function halRaport(rp) {
  return '<div class="rp-hal">' + rp.hal.map(function (g, i) { return '<div class="kertas rp-svg" style="aspect-ratio:' + rp.w + ' / ' + rp.h + '" aria-label="Halaman ' + (i + 1) + ' dari ' + rp.hal.length + '">' + g + '</div>'; }).join('') +
    '<p class="rp-ket">' + rp.hal.length + ' halaman · kertas ' + esc(rp.kertas) + ' · sama dengan hasil Unduh PDF dan Cetak</p></div>';
}

/* ---------- CETAK SAMPUL (cover raport per siswa, F4 215 x 330 mm) */
var CetakF4 = {                                   // dicetak lewat bingkai tersembunyi: hanya lembar kertas, tanpa halaman kosong
  KERTAS: { A4: ['210mm', '297mm'], F4: ['215mm', '330mm'], LEGAL: ['215.9mm', '355.6mm'] },
  dok: function (html, o) {
    o = o || {}; var uk = this.KERTAS[o.kertas || 'F4'] || this.KERTAS.F4, w = uk[0], h = uk[1];
    var css = $('link[rel=stylesheet][href*="style.css"]'), href = css ? css.href : 'css/style.css';
    return '<!doctype html><html lang="id"><head><meta charset="utf-8"><title>' + esc(o.judul || 'Sampul Raport') + '</title><link rel="stylesheet" href="' + esc(href) + '">' +
      '<style>@page { size: ' + w + ' ' + h + '; margin: 0; } html, body { margin: 0; padding: 0; background: #fff; } .kertas.sampul { width: ' + w + '; max-width: none; height: calc(' + h + ' - 0.5mm); aspect-ratio: auto; margin: 0; border: 0; box-shadow: none; break-after: page; }' +
      ' .kertas.sts { width: ' + w + '; max-width: none; margin: 0; border: 0; box-shadow: none; break-after: page; }' +
      ' .hal-svg { width: ' + w + '; height: calc(' + h + ' - 0.6mm); margin: 0; overflow: hidden; break-after: page; page-break-after: always; } .hal-svg:last-child { break-after: auto; page-break-after: auto; } .hal-svg svg { display: block; width: 100%; height: 100%; } .hal-svg, .hal-svg * { visibility: visible; }</style></head><body>' + html + '</body></html>';
  },
  cetak: function (html, o) {
    var f = document.createElement('iframe'); f.setAttribute('aria-hidden', 'true'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    document.body.appendChild(f);
    /* bingkai dibuang sesudah dialog cetak ditutup (Firefox membuka dialog tanpa menunggu), paling lambat 2 menit */
    var sudah = false, buang = function () { if (sudah) return; sudah = true; setTimeout(function () { if (f.parentNode) f.remove(); }, 500); };
    f.onload = function () {
      try { f.contentWindow.addEventListener('afterprint', buang); } catch (e) { }
      setTimeout(function () { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { toast('Gagal membuka dialog cetak. Gunakan Unduh PDF.', 'galat'); buang(); } }, 350);
      setTimeout(buang, 120000);
    };
    var d = f.contentDocument; d.open(); d.write(this.dok(html, o)); d.close();
  }
};
Router.daftar('sampul', {
  judul: 'Cetak Cover Raport', kerangka: 'md',
  param: function (q) { return paramKelasWali('sampul', q); },
  muat: function (q) { var x = this.param(q); return x.kelas ? [['sampul.kelas', x.payload]] : []; },
  render: function (ctx) {
    var x = this.param(ctx.q), st = ctx.st; st.periode = Pilih.periodeNilai(x.per); st.kelas = x.kelas;
    if (!x.kelas) return tanpaKelas(ctx, 'Cetak Cover Raport');
    return Q('sampul.kelas', x.payload).then(function (d) {
      if (ctx.basi()) return;
      var s = d.siswa.filter(function (z) { return z.nisn === (ctx.q.nisn || st.nisn); })[0] || d.siswa[0], cari = '';
      if (s) st.nisn = s.nisn;
      var daftar = function () { var f = d.siswa.filter(function (z) { return !cari || z.nama.toLowerCase().indexOf(cari) >= 0 || String(z.nis).indexOf(cari) >= 0; }); return f.map(function (z) { return '<button data-aksi="pilih" data-n="' + esc(z.nisn) + '" class="' + (s && z.nisn === s.nisn ? 'aktif' : '') + '"><b>' + esc(z.nama) + '</b><small>NIS ' + esc(z.nis || '-') + ' • ' + esc(z.kelas) + '</small></button>'; }).join('') || '<div class="redup" style="padding:16px">Tidak ada siswa.</div>'; };
      var kh = d.keahlian || {}, admin = Sesi.punya('admin');
      var kurang = [!d.sampul.logo ? 'Logo sampul belum diunggah (Pengaturan > Raport > Sampul Raport).' : '', !kh.bidang ? 'Bidang keahlian jurusan ' + (kh.kode || '') + ' belum diisi (Pengaturan > Raport > Sampul Raport).' : ''].filter(Boolean);
      ctx.el.innerHTML = judulHal('Cetak Cover Raport', 'Sampul (cover) raport setiap siswa, ukuran F4 (215 × 330 mm)', '<button class="btn" data-aksi="kelasPdf">' + ikon('picture_as_pdf', 'k') + ' PDF 1 kelas</button>') +
        filterKelas(st, x) +
        (s ? '<div class="raport-tata"><div class="kiri"><div class="kep"><div class="baris renggang"><h3 style="font-size:17px;font-weight:600">Daftar Siswa</h3><span class="lencana">' + esc(d.kelas) + '</span></div><div class="input-ikon">' + ikon('search') + '<input class="input" id="cariSp" placeholder="Cari nama atau NIS…"></div><small class="redup">' + d.siswa.length + ' siswa · ' + esc(kh.konsentrasi || kh.nama || '') + '</small></div><div class="daftar-pilih daftar-siswa" id="lsSp" style="max-height:none;flex:1">' + daftar() + '</div></div>' +
          '<div class="kanan"><div class="bilah"><h3>' + esc(s.nama) + '</h3><button class="btn pdf" data-aksi="pdf">' + ikon('picture_as_pdf', 'k') + ' Unduh PDF</button>' + (DALAM_BINGKAI ? '' : '<button class="btn" data-aksi="cetak">' + ikon('print', 'k') + ' Cetak</button>') + '</div>' +
          '<div class="lembar-wadah">' + (kurang.length ? '<div class="catatan oranye" style="max-width:812px;margin:0 auto 16px">' + ikon('info') + '<span>' + kurang.map(esc).join('<br>') + (admin ? ' <a href="#/pengaturan?tab=raport">Buka Pengaturan</a>' : ' Hubungi admin untuk melengkapinya.') + '</span></div>' : '') +
          Ekspor.sampulHTML(d, s) + '</div></div></div>' : '<div class="kartu">' + kosong('Belum ada siswa di kelas ini', '', 'group') + '</div>');
      pasangFilterKelas(ctx, 'sampul');
      var nm = function (z) { return namaBerkas('Sampul Raport ' + z.nama + ' ' + z.kelas) + '.pdf'; };
      ctx.on('input', '#cariSp', function (e, t) { cari = t.value.toLowerCase(); $('#lsSp', ctx.el).innerHTML = daftar(); });
      ctx.aksi('pilih', function (e, t) { st.nisn = t.dataset.n; Router.ke('sampul', { periode: st.periode, kelas: st.kelas, nisn: t.dataset.n }, true); });
      ctx.aksi('pdf', function (e, b) { b.classList.add('memuat'); setTimeout(function () { unduhBerkas(nm(s), Ekspor.sampulPDF(d, [s]), 'application/pdf'); b.classList.remove('memuat'); toast('Sampul PDF diunduh.'); }, 20); });
      ctx.aksi('cetak', function () { CetakF4.cetak(Ekspor.sampulHTML(d, s)); });
      ctx.aksi('kelasPdf', function (e, b) { if (!d.siswa.length) { toast('Belum ada siswa di kelas ini.', 'galat'); return; } b.classList.add('memuat'); setTimeout(function () { unduhBerkas(namaBerkas('Sampul Raport Kelas ' + d.kelas) + '.pdf', Ekspor.sampulPDF(d, d.siswa), 'application/pdf'); b.classList.remove('memuat'); toast(d.siswa.length + ' sampul dalam 1 PDF diunduh.'); }, 20); });
    });
  }
});


/* =====================================================================
   STS / UTS (Sumatif Tengah Semester): kehadiran, leger, cetak raport.
   Kelas XII tidak memiliki STS di semester Genap.
   ===================================================================== */
function adaSts(nama, smt) { return !(tingkatDariNama(nama) === 'XII' && smt === 'Genap'); }
function paramSts(id, q, gab) {
  var x = gab ? paramGabungan(id, q) : paramKelasWali(id, q), smt = x.per.semester, semua = x.kelasL.length, adaXII = x.kelasL.some(function (n) { return tingkatDariNama(n) === 'XII'; });
  x.kelasL = x.kelasL.filter(function (n) { return adaSts(n, smt); });
  if (x.kelasOpsi) x.kelasOpsi = x.kelasOpsi.filter(function (o) { return o.v.charAt(0) === '*' ? !(o.v === '*XII' && smt === 'Genap') : x.kelasL.indexOf(o.v) >= 0; });
  var ok = x.gabungan ? !(x.kelas === '*XII' && smt === 'Genap') : x.kelasL.indexOf(x.kelas) >= 0;
  if (!ok) { x.gabungan = false; x.kelas = x.kelasL[0] || ''; x.payload = { kelas: x.kelas, tahun: x.per.tahun, semester: smt }; }
  x.tanpaXII = semua > 0 && !x.kelasL.length; x.infoXII = smt === 'Genap' && adaXII && !x.tanpaXII;
  return x;
}
function infoXII(x) { return x.infoXII ? '<div class="catatan" style="margin-bottom:16px">' + ikon('info') + '<span>Kelas XII tidak ditampilkan karena raport STS kelas XII hanya ada di semester Ganjil.</span></div>' : ''; }
function tanpaKelasSts(ctx, id, judul, x) {
  if (!x.tanpaXII) return tanpaKelas(ctx, judul);
  ctx.st.periode = Pilih.periodeNilai(x.per);
  ctx.el.innerHTML = judulHal(judul) + filterKelas(ctx.st, x) + '<div class="kartu">' + kosong('Tidak ada STS untuk kelas XII', 'Kelas XII hanya memiliki raport STS di semester Ganjil. Untuk semester Genap gunakan menu SAS / UAS.', 'info') + '</div>';
  pasangFilterKelas(ctx, id);
}

/* ---------- KEHADIRAN STS */
Router.daftar('sts-absensi', {
  judul: 'Kehadiran & Ekstrakurikuler STS', kerangka: 'tabel',
  param: function (q) { var x = paramSts('sts-absensi', q); x.aksi = { daftar: 'sts.absensi.daftar', simpan: 'sts.absensi.simpan' }; x.hari = App.boot.set.HARI_EFEKTIF_STS; return x; },
  muat: function (q) { var x = this.param(q); return x.kelas ? [['sts.absensi.daftar', x.payload]] : []; },
  render: function (ctx) {
    var x = this.param(ctx.q), st = ctx.st; st.periode = Pilih.periodeNilai(x.per); st.kelas = x.kelas;
    if (!x.kelas) return tanpaKelasSts(ctx, 'sts-absensi', 'Kehadiran & Ekstrakurikuler STS', x);
    var tab = ctx.q.tab || st.tab || 'hadir'; if (tab !== 'ekskul') tab = 'hadir'; st.tab = tab;
    return Q('sts.absensi.daftar', x.payload).then(function (d) {
      if (ctx.basi()) return;
      var kepala = judulHal('Kehadiran & Ekstrakurikuler STS <span class="lencana">' + esc(d.kelas) + '</span>', 'Ketidakhadiran dan kegiatan ekstrakurikuler siswa untuk raport Sumatif Tengah Semester ' + esc(d.periode.semester + ' ' + d.periode.tahun) + '. Terpisah dari data SAS.',
        '<button class="btn" data-aksi="ekspor">' + ikon('download', 'k') + ' Ekspor Rekap</button>') + filterKelas(st, x) + infoXII(x) +
        (!d.bisaUbah ? '<div class="catatan oranye" style="margin-bottom:16px">' + ikon('info') + '<span>' + (d.periode.aktif === false ? 'Periode ini bukan periode aktif.' : 'Hanya wali kelas ' + esc(d.kelas) + ' yang dapat mengubah data ini.') + ' Tampilan hanya-baca.</span></div>' : '') +
        '<div class="tab-garis" role="tablist"><button data-aksi="tab" data-t="hadir" class="' + (tab === 'hadir' ? 'aktif' : '') + '">' + ikon('event_available', 'k') + ' Kehadiran</button><button data-aksi="tab" data-t="ekskul" class="' + (tab === 'ekskul' ? 'aktif' : '') + '">' + ikon('sports_soccer', 'k') + ' Ekstrakurikuler</button></div>';
      ctx.aksi('tab', function (e, t) { Router.cekPenjaga().then(function (ok) { if (ok) { st.tab = t.dataset.t; Router.ke('sts-absensi', { periode: st.periode, kelas: st.kelas, tab: t.dataset.t }); } }); });
      ctx.aksi('ekspor', function () { unduhBerkas(namaBerkas('Rekap Kehadiran Ekskul STS ' + d.kelas + ' ' + d.periode.tahun.replace('/', '-') + ' ' + d.periode.semester) + '.xlsx', Ekspor.absensiXLSX(d, App.boot.set), MIME_XLSX); toast('Rekap kehadiran & ekskul STS diunduh.'); });
      pasangFilterKelas(ctx, 'sts-absensi', { tab: tab });
      if (tab === 'hadir') Absensi.hadir(ctx, d, kepala, x); else Absensi.ekskulSts(ctx, d, kepala, x);
    });
  }
});

/* ---------- LEGER NILAI STS */
Router.daftar('sts-leger', {
  judul: 'Leger Nilai STS', kerangka: 'tabel',
  param: function (q) { return paramSts('sts-leger', q, true); },
  muat: function (q) { var x = this.param(q); return x.kelas ? [[x.gabungan ? 'sts.tingkat' : 'sts.kelas', x.payload]] : []; },
  render: function (ctx) {
    var x = this.param(ctx.q), st = ctx.st; st.periode = Pilih.periodeNilai(x.per); st.kelas = x.kelas;
    if (!x.kelas) return tanpaKelasSts(ctx, 'sts-leger', 'Leger Nilai STS', x);
    return Q(x.gabungan ? 'sts.tingkat' : 'sts.kelas', x.payload).then(function (d0) {
      if (ctx.basi()) return;
      var satu = function (d) {
        var umum = d.mapel.filter(function (m) { return m.kelompok === 'Umum'; }), kej = d.mapel.filter(function (m) { return m.kelompok !== 'Umum'; }), mp = umum.concat(kej), s = d.stat;
        var nU = function (m) { return m.nUh || 2; }, nT = function (m) { return m.nTugas || 2; }, urut = function (n) { var a = []; for (var i = 0; i < n; i++) a.push(i); return a; };
        var sel = function (v, m, utama) { return '<td class="tengah' + (utama ? ' sts-v' : '') + (m && v !== null && v !== undefined && v < m.kkm ? ' bawah-kkm' : '') + '">' + (v === null || v === undefined ? '<span class="redup">–</span>' : v) + '</td>'; };
        return '<div class="grid g4 hp2" style="margin-bottom:20px">' + [['group', 'w-biru', 'Total Siswa', s.total + ' Siswa'], ['insert_chart', 'w-biru', 'Rata-rata STS', fmt.rata(s.rataSts)], ['done_all', 'w-hijau', 'STS Lengkap', s.lengkap + ' / ' + s.total + ' Siswa'], ['warning', 'w-oranye', 'STS < KKTP', s.bawahKKM + ' Nilai']].map(function (k, i) { return '<div class="kartu stat-h"><div class="ik-wadah ' + k[1] + '" style="width:48px;height:48px;border-radius:12px;display:grid;place-items:center">' + ikon(k[0]) + '</div><div><div class="redup" style="font-size:13px">' + k[2] + '</div><div class="nilai" style="font-weight:700' + (i === 3 && s.bawahKKM ? ';color:var(--oranye-tua)' : '') + '">' + k[3] + '</div></div></div>'; }).join('') + '</div>' +
          '<div class="kartu rapat"><div class="kartu-kepala"><h3>Leger Nilai STS · <span style="color:var(--biru)">' + esc(d.kelas) + '</span></h3><p>UH = ulangan harian, Tgs = tugas · Geser tabel ke kanan untuk melihat seluruh mata pelajaran</p></div><div class="tabel-wadah" style="margin-top:14px;max-height:calc(100vh - 220px)"><table class="data leger-sts"><thead>' +
          '<tr><th rowspan="3" class="lekat" style="width:50px">No</th><th rowspan="3" class="sembunyi-hp">NIS</th><th rowspan="3" class="lekat-2" style="left:50px;min-width:180px">Nama</th>' + mp.map(function (m, i) { return '<th colspan="' + (nU(m) + nT(m) + 1) + '" class="tengah pisah" style="' + (i < umum.length ? 'background:var(--biru-muda);color:var(--biru)' : 'background:#D1FAE5;color:var(--hijau-tua)') + '" title="' + esc((m.induk ? m.induk + ' › ' : '') + m.nama) + ' · KKTP ' + m.kkm + '">' + (m.sub ? '<small class="leger-sub">' + m.no + m.sub + '</small>' : '') + esc(m.singkat) + '</th>'; }).join('') + '<th colspan="3" class="tengah pisah">Absensi</th></tr>' +
          '<tr>' + mp.map(function (m) { return '<th class="tengah pisah" colspan="' + nU(m) + '">UH</th><th class="tengah" colspan="' + nT(m) + '">Tugas</th><th class="tengah" rowspan="2">STS</th>'; }).join('') + '<th class="tengah pisah" rowspan="2">S</th><th class="tengah" rowspan="2">I</th><th class="tengah" rowspan="2">A</th></tr>' +
          '<tr>' + mp.map(function (m) { return urut(nU(m)).map(function (i) { return '<th class="tengah' + (i ? '' : ' pisah') + '">' + (i + 1) + '</th>'; }).join('') + urut(nT(m)).map(function (i) { return '<th class="tengah">' + (i + 1) + '</th>'; }).join(''); }).join('') + '</tr></thead><tbody>' +
          (d.siswa.length ? d.siswa.map(function (b) { return '<tr><td class="lekat redup">' + b.no + '</td><td class="mono sembunyi-hp">' + esc(b.nis) + '</td><td class="lekat-2" style="left:50px"><b style="font-weight:600">' + esc(b.nama) + '</b></td>' + mp.map(function (m) { var v = b.nilai[m.kode] || { uh: [], tugas: [] }; return urut(nU(m)).map(function (i) { var h = sel(v.uh[i]); return i ? h : h.replace('<td class="tengah', '<td class="tengah pisah'); }).join('') + urut(nT(m)).map(function (i) { return sel(v.tugas[i]); }).join('') + sel(v.sts, m, true); }).join('') + '<td class="tengah pisah">' + (b.absen.sakit || 0) + '</td><td class="tengah">' + (b.absen.izin || 0) + '</td><td class="tengah' + (b.absen.alpa ? '" style="color:var(--merah);font-weight:700' : '') + '">' + (b.absen.alpa || 0) + '</td></tr>'; }).join('')
            : '<tr><td colspan="99">' + kosong('Belum ada siswa', '', 'group') + '</td></tr>') + '</tbody></table></div>' +
          '<div class="kaki-tabel"><span>Menampilkan ' + d.siswa.length + ' siswa · ' + s.lengkap + ' sudah lengkap nilai STS semua mapel</span><span><i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:var(--oranye-tua);margin-right:6px"></i>Nilai &lt; KKTP · – belum diisi</span></div></div>';
      };
      ctx.el.innerHTML = judulHal('Leger Nilai STS', esc(App.boot.set.NAMA_SINGKAT || '') + ' • Rekap UH, tugas, dan STS semester ' + esc(d0.periode.semester + ' ' + d0.periode.tahun)) +
        filterKelas(st, x, '<button class="btn excel" data-aksi="excel">' + ikon('description', 'k') + ' Unduh Excel' + (x.gabungan ? ' (satu lembar per kelas)' : '') + '</button>') + infoXII(x) +
        (x.gabungan ? (d0.daftar.length ? d0.daftar.map(satu).join('<div style="height:28px"></div>') : '<div class="kartu">' + kosong('Belum ada kelas', 'Tidak ada kelas pada tingkat ini.', 'school') + '</div>') : satu(d0));
      pasangFilterKelas(ctx, 'sts-leger');
      ctx.aksi('excel', function () { unduhBerkas(namaBerkas('Leger STS ' + d0.kelas + ' ' + d0.periode.tahun.replace('/', '-') + ' ' + d0.periode.semester) + '.xlsx', Ekspor.stsLegerXLSX(d0, App.boot.set), MIME_XLSX); toast('Leger STS diunduh.'); });
    });
  }
});

/* ---------- CETAK RAPORT STS */
Router.daftar('sts-raport', {
  judul: 'Cetak Raport STS', kerangka: 'md',
  param: function (q) { return paramSts('sts-raport', q); },
  muat: function (q) { var x = this.param(q); return x.kelas ? [['sts.kelas', x.payload]] : []; },
  render: function (ctx) {
    var x = this.param(ctx.q), st = ctx.st; st.periode = Pilih.periodeNilai(x.per); st.kelas = x.kelas;
    if (!x.kelas) return tanpaKelasSts(ctx, 'sts-raport', 'Cetak Raport STS', x);
    return Q('sts.kelas', x.payload).then(function (d) {
      if (ctx.basi()) return;
      var s = d.siswa.filter(function (z) { return z.nisn === (ctx.q.nisn || st.nisn); })[0] || d.siswa[0], cari = '';
      if (s) st.nisn = s.nisn;
      var lenc = function (z) { return z.lengkap ? '<span class="lencana hijau">Lengkap</span>' : '<span class="lencana oranye">' + z.kurang.length + ' mapel kosong</span>'; };
      var daftar = function () { var f = d.siswa.filter(function (z) { return !cari || z.nama.toLowerCase().indexOf(cari) >= 0 || String(z.nis).indexOf(cari) >= 0; }); return f.map(function (z) { return '<button data-aksi="pilih" data-n="' + esc(z.nisn) + '" class="' + (s && z.nisn === s.nisn ? 'aktif' : '') + '"><b>' + esc(z.nama) + '</b>' + lenc(z) + '<small>' + esc(z.nis) + ' • ' + esc(d.kelas) + '</small></button>'; }).join('') || '<div class="redup" style="padding:16px">Tidak ada siswa.</div>'; };
      var nLengkap = d.siswa.filter(function (z) { return z.lengkap; }).length;
      ctx.el.innerHTML = judulHal('Cetak Raport STS', 'Pratinjau, unduh, dan cetak raport Sumatif Tengah Semester ' + esc(d.periode.semester + ' ' + d.periode.tahun) + ' · kertas ' + esc(d.kop.kertas || 'A4'),
        '<button class="btn" data-aksi="kelasXlsx">' + ikon('grid_on', 'k') + ' Excel 1 kelas</button><button class="btn" data-aksi="kelasPdf">' + ikon('picture_as_pdf', 'k') + ' PDF 1 kelas</button>') +
        filterKelas(st, x) + infoXII(x) +
        (s ? '<div class="raport-tata"><div class="kiri"><div class="kep"><div class="baris renggang"><h3 style="font-size:17px;font-weight:600">Daftar Siswa</h3><span class="lencana">' + esc(d.kelas) + '</span></div><div class="input-ikon">' + ikon('search') + '<input class="input" id="cariSts" placeholder="Cari nama atau NIS…"></div><small class="redup">' + nLengkap + ' lengkap · ' + (d.siswa.length - nLengkap) + ' belum lengkap</small></div><div class="daftar-pilih daftar-siswa" id="lsSts" style="max-height:none;flex:1">' + daftar() + '</div></div>' +
          '<div class="kanan"><div class="bilah"><h3>' + esc(s.nama) + ' ' + lenc(s) + '</h3><button class="btn excel" data-aksi="xlsx">' + ikon('grid_on', 'k') + ' Unduh Excel</button><button class="btn pdf" data-aksi="pdf">' + ikon('picture_as_pdf', 'k') + ' Unduh PDF</button>' + (DALAM_BINGKAI ? '' : '<button class="btn" data-aksi="cetak">' + ikon('print', 'k') + ' Cetak</button>') + '</div>' +
          '<div class="lembar-wadah">' + (!s.lengkap ? '<div class="kurang"><b>' + ikon('warning', 'k') + ' Nilai STS belum diisi</b><ul>' + s.kurang.slice(0, 8).map(function (k) { return '<li>' + esc(k) + '</li>'; }).join('') + (s.kurang.length > 8 ? '<li>dan ' + (s.kurang.length - 8) + ' lainnya</li>' : '') + '</ul></div>' : '') +
          Ekspor.stsHTML(d, s) + '</div></div></div>' : '<div class="kartu">' + kosong('Belum ada siswa di kelas ini', '', 'group') + '</div>');
      pasangFilterKelas(ctx, 'sts-raport');
      var dasar = function (z) { return 'Raport STS ' + (z ? z.nama + ' ' : 'Kelas ') + d.kelas + ' ' + d.periode.tahun.replace('/', '-') + ' ' + d.periode.semester; };
      var unduh = function (b, nama, buat, mime, pesan) { b.classList.add('memuat'); setTimeout(function () { unduhBerkas(namaBerkas(nama), buat(), mime); b.classList.remove('memuat'); toast(pesan); }, 20); };
      ctx.on('input', '#cariSts', function (e, t) { cari = t.value.toLowerCase(); $('#lsSts', ctx.el).innerHTML = daftar(); });
      ctx.aksi('pilih', function (e, t) { st.nisn = t.dataset.n; Router.ke('sts-raport', { periode: st.periode, kelas: st.kelas, nisn: t.dataset.n }, true); });
      ctx.aksi('pdf', function (e, b) { unduh(b, dasar(s) + '.pdf', function () { return Ekspor.stsPDF(d, [s]); }, 'application/pdf', 'Raport STS PDF diunduh.'); });
      ctx.aksi('xlsx', function (e, b) { unduh(b, dasar(s) + '.xlsx', function () { return Ekspor.stsXLSX(d, [s]); }, MIME_XLSX, 'Raport STS Excel diunduh.'); });
      ctx.aksi('cetak', function () { CetakF4.cetak(Ekspor.stsHTML(d, s), { kertas: d.kop.kertas || 'A4', judul: 'Raport STS ' + s.nama }); });
      ctx.aksi('kelasPdf', function (e, b) { if (!d.siswa.length) { toast('Belum ada siswa di kelas ini.', 'galat'); return; } unduh(b, dasar() + '.pdf', function () { return Ekspor.stsPDF(d, d.siswa); }, 'application/pdf', d.siswa.length + ' raport STS dalam 1 PDF diunduh.'); });
      ctx.aksi('kelasXlsx', function (e, b) { if (!d.siswa.length) { toast('Belum ada siswa di kelas ini.', 'galat'); return; } unduh(b, dasar() + '.xlsx', function () { return Ekspor.stsXLSX(d, d.siswa); }, MIME_XLSX, d.siswa.length + ' raport STS (1 sheet per siswa) diunduh.'); });
    });
  }
});
