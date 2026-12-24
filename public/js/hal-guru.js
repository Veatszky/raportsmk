/* =====================================================================
   hal-guru.js · Input Nilai & Capaian Pembelajaran
   ===================================================================== */
function hitungNA(r, b) {                                  // sama dengan CC.hitungNA di server
  var rata = function (a) { a = (a || []).filter(function (x) { return x !== null && x !== '' && !isNaN(x); }).map(Number); return a.length ? a.reduce(function (s, x) { return s + x; }, 0) / a.length : null; };
  var num = function (v) { return v === null || v === undefined || v === '' || isNaN(v) ? null : Number(v); };
  var k = [[rata(r.tugas), b.tugas], [rata(r.uh), b.uh], [num(r.uts), b.uts], [num(r.uas), b.uas]], s = 0, w = 0, ada = 0, perlu = 0;
  k.forEach(function (x) { if (x[1] > 0) { perlu++; if (x[0] !== null) { s += x[0] * x[1]; w += x[1]; ada++; } } });
  if (!ada && num(r.manual) !== null) return { na: Math.round(num(r.manual)), lengkap: true };
  return { na: w ? Math.round(s / w) : null, lengkap: perlu > 0 && ada === perlu };
}
function bacaNilai(s) { s = String(s).trim().replace(',', '.'); if (s === '') return { v: null, ok: true }; var n = Number(s); return { v: n, ok: !isNaN(n) && n >= 0 && n <= 100 && /^\d{1,3}(\.\d{1,2})?$/.test(s) }; }

/* Input Nilai dipakai dua menu yang membaca baris nilai yang sama:
   - STS/UTS ('sts-nilai'): kolom UH & Tugas milik STS (bisa ditambah/dihapus, 1–6 kolom) dan nilai STS.
   - SAS/UAS ('nilai'): kolom milik STS tampil terkunci; guru menambah UH/Tugas lanjutan, mengisi SAS, dan mengatur bobot. */
function halNilai(id, sts) {
var JUDUL = sts ? 'Input Nilai STS' : 'Input Nilai SAS';
Router.daftar(id, {
  judul: JUDUL, kerangka: 'tabel',
  param: function (q) {
    var st = HST[id] || {}, admin = Sesi.punya('admin'), per = Pilih.periodeDari(admin ? (q.periode || st.periode) : ''), kelasL = Pilih.kelasNilai(per.tahun);
    if (sts) kelasL = kelasL.filter(function (n) { return adaSts(n, per.semester); });   /* XII semester Genap tidak ada STS */
    var ajar = App.boot.ajar.filter(function (a) { return kelasL.indexOf(a.kelas) >= 0; });   // guru: buka kelas-mapel yang diampu lebih dulu
    var tk = {}; kelasL.forEach(function (n) { var t = tingkatDariNama(n); if (t) tk[t] = 1; });
    var ANG = { X: '10', XI: '11', XII: '12' }, gab = ['X', 'XI', 'XII'].filter(function (t) { return tk[t]; }).map(function (t) { return { v: '*' + t, l: 'Seluruh kelas ' + ANG[t] + ' (' + t + ', semua jurusan)' }; });
    var kelasOpsi = gab.concat(kelasL.map(function (n) { return { v: n, l: n }; }));
    var pilihK = q.kelas !== undefined ? q.kelas : st.kelas, gabungan = pilihK && pilihK.charAt(0) === '*' && gab.some(function (g) { return g.v === pilihK; });
    var kelas = gabungan ? pilihK : kelasL.indexOf(q.kelas) >= 0 ? q.kelas : kelasL.indexOf(st.kelas) >= 0 ? st.kelas : ajar.length ? ajar[0].kelas : kelasL[0] || '';
    var mapelL, daftarK = gabungan ? kelasL.filter(function (n) { return tingkatDariNama(n) === kelas.slice(1); }) : (kelas ? [kelas] : []);
    var jenis = sts ? 'sts' : 'sas';   /* mapel STS dan SAS dipisah: tiap menu hanya menampilkan mapel raportnya */
    if (gabungan) { var sdh = {}; mapelL = []; daftarK.forEach(function (n) { Pilih.mapelUntuk(n, jenis).forEach(function (m) { if (!sdh[m.kode]) { sdh[m.kode] = 1; mapelL.push(m); } }); }); }
    else mapelL = kelas ? Pilih.mapelUntuk(kelas, jenis) : [];
    var mapelLain = !mapelL.length && kelas && !gabungan ? Pilih.mapelUntuk(kelas, sts ? 'sas' : 'sts') : [];
    var kode = mapelL.map(function (m) { return m.kode; });
    var ajarK = ajar.filter(function (a) { return daftarK.indexOf(a.kelas) >= 0 && kode.indexOf(a.mapel) >= 0; });
    var mapel = kode.indexOf(q.mapel) >= 0 ? q.mapel : kode.indexOf(st.mapel) >= 0 && (q.kelas === undefined || st.kelas === kelas) ? st.mapel : ajarK.length ? ajarK[0].mapel : kode[0] || '';
    return { per: per, admin: admin, gabungan: gabungan, kelas: kelas, mapel: mapel, kelasL: kelasL, kelasOpsi: kelasOpsi, mapelL: mapelL, mapelLain: mapelLain, payload: Object.assign(gabungan ? { tingkat: kelas.slice(1), mapel: mapel, tahun: per.tahun, semester: per.semester } : { kelas: kelas, mapel: mapel, tahun: per.tahun, semester: per.semester }, sts ? { mode: 'sts' } : {}) };
  },
  muat: function (q) { var x = this.param(q); return x.kelas && x.mapel ? [[x.gabungan ? 'nilai.tingkat' : 'nilai.daftar', x.payload]] : []; },
  render: function (ctx) {
    var x = this.param(ctx.q), st = ctx.st;
    st.periode = Pilih.periodeNilai(x.per); st.kelas = x.kelas; st.mapel = x.mapel;
    var filter = '<div class="kartu" style="margin-bottom:20px"><div class="filter">' +
      (x.admin ? bidang({ nama: 'periode', label: 'Tahun Pelajaran · Semester', jenis: 'select', opsi: Pilih.opsiPeriode(st.periode) }) : '<div class="bidang"><span class="lbl">Tahun Pelajaran · Semester</span><div class="input terkunci" title="Diatur oleh admin">' + ikon('lock', 'k') + ' ' + esc(x.per.tahun + ' · ' + x.per.semester) + '</div></div>') +
      bidang({ nama: 'kelas', label: 'Kelas', jenis: 'select', opsi: x.kelasL.length ? Pilih.opsi(x.kelasOpsi, x.kelas) : '<option>Tidak ada kelas</option>' }) +
      bidang({ nama: 'mapel', label: 'Mata Pelajaran', jenis: 'select', lebar: 'span 2', opsi: x.mapelL.length ? opsiMapel(x.mapelL, x.mapel, sts) : '<option>Tidak ada mapel ' + (sts ? 'STS' : 'SAS') + '</option>' }) + '</div></div>';
    var pasangFilter = function () {
      ctx.on('change', '.filter select', function (e, t) {
        var q = { periode: st.periode, kelas: st.kelas, mapel: st.mapel }; q[t.name] = t.value;   /* ganti kelas: mapel yang sedang dipilih tetap dipertahankan bila ada di kelas baru */
        if (t.name === 'periode') st.periode = t.value; Router.ke(id, q);
      });
    };
    if (!x.kelas || !x.mapel) {
      var hanyaXII = sts && !x.kelasL.length && Pilih.kelasNilai(x.per.tahun).length > 0, lain = x.mapelLain || [];
      var pindah = lain.length ? kosong('Mapel ' + (sts ? 'STS' : 'SAS') + ' kelas ini belum ada', 'Mapel yang Anda ampu di ' + esc(x.kelas) + ' (' + esc(lain.slice(0, 3).map(function (m) { return m.nama; }).join(', ')) + (lain.length > 3 ? ', …' : '') + ') hanya dinilai di raport ' + (sts ? 'SAS' : 'STS') + '.', 'info') + '<div class="tengah" style="margin-top:-8px;padding-bottom:22px"><a class="btn utama" href="' + Router.url(sts ? 'nilai' : 'sts-nilai', { kelas: x.kelas, mapel: lain[0].kode }) + '">' + ikon('arrow_forward', 'k') + ' Buka Input Nilai ' + (sts ? 'SAS' : 'STS') + '</a></div>' : '';
      ctx.el.innerHTML = judulHal(JUDUL, sts ? 'Nilai ulangan harian, tugas, dan Sumatif Tengah Semester (STS/UTS)' : 'Kelola nilai tugas, ulangan harian, STS, dan SAS siswa') + filter + '<div class="kartu">' + (pindah ? pindah : hanyaXII ? kosong('Tidak ada STS untuk kelas XII', 'Kelas XII hanya memiliki raport STS di semester Ganjil. Nilai semester Genap diisi di menu SAS / UAS.', 'info') : kosong('Belum ada kelas atau mapel', Sesi.punya('admin') ? 'Tambahkan kelas, mapel, dan penugasan guru di menu Mapel, Kelas & Pengguna.' : 'Anda belum memiliki penugasan mengajar. Hubungi admin kurikulum.', 'assignment')) + '</div>';
      pasangFilter(); return;
    }
    return Q(x.gabungan ? 'nilai.tingkat' : 'nilai.daftar', x.payload).then(function (d0) {
      if (ctx.basi()) return;
      var ds = x.gabungan ? d0.daftar : [d0], p0 = ds[0], d = d0;
      if (x.gabungan) {                                            /* gabungkan semua kelas satu tingkat jadi satu tabel */
        d = { gabungan: true, daftar: ds, kelas: d0.kelas, periode: d0.periode, mapel: p0 ? p0.mapel : { kode: x.mapel, nama: (x.mapelL.filter(function (m) { return m.kode === x.mapel; })[0] || {}).nama || '', kkm: 75 }, bobot: p0 ? p0.bobot : { tugas: 25, uh: 25, uts: 25, uas: 25 },
          bisaUbah: ds.some(function (z) { return z.bisaUbah; }), kunci: ds.length > 0 && ds.every(function (z) { return z.kunci; }), pengajar: [], alasan: ds.length && !ds.some(function (z) { return z.bisaUbah; }) ? (ds.every(function (z) { return z.kunci; }) ? 'Input nilai ' + (sts ? 'STS' : 'SAS') + ' seluruh kelas ini dikunci admin.' : 'Anda tidak mengampu mapel ini di kelas-kelas tersebut (hanya lihat).') : '', baris: [] };
      }
      ds.forEach(function (z) { z.baris.forEach(function (b) { b.kelas = z.kelas; b.dis = !z.bisaUbah; b.bobot = z.bobot; b.kunciT = z.sts.kunci.tugas; b.kunciU = z.sts.kunci.uh; b.stsT = z.sts.kolom.tugas; b.stsU = z.sts.kolom.uh; if (x.gabungan) d.baris.push(b); }); });
      var maxDari = function (f, min) { return Math.max.apply(null, [min].concat(ds.map(f))); };
      var bisa = d.bisaUbah, MAKS = 12, STSMAKS = (p0 && p0.sts.maks) || 6, adaStsV = ds.some(function (z) { return z.sts.ada; });
      var kunciM = { tugas: maxDari(function (z) { return z.sts.kunci.tugas; }, 0), uh: maxDari(function (z) { return z.sts.kunci.uh; }, 0) };
      /* mapel induk (SAS): Tugas, UH, dan STS rata-rata sub mapel STS, guru hanya mengisi SAS */
      var rangkumV = !sts && ds.length > 0 && ds.every(function (z) { return z.rangkum; }), sumberRk = [], rkKe = (p0 && p0.rangkumKe) || [];
      if (rangkumV) { var sIdx = {}; ds.forEach(function (z) { z.rangkum.sumber.forEach(function (q) { var o = sIdx[q.kode]; if (!o) { o = sIdx[q.kode] = { nama: q.nama, terisi: 0, total: 0 }; sumberRk.push(o); } o.terisi += q.terisi; o.total += q.total; }); }); }
      var judulKunci = rangkumV ? 'Rata-rata sub mapel STS (otomatis)' : 'Dari Input Nilai STS (terkunci)';
      var kunciT = d.kelas + '|' + d.mapel.kode, ekstra = st.ekstra = st.ekstra || {}; ekstra[kunciT] = ekstra[kunciT] || { tugas: 0, uh: 0 };
      var nT, nU;
      if (sts) { nT = maxDari(function (z) { return z.sts.kolom.tugas; }, 1); nU = maxDari(function (z) { return z.sts.kolom.uh; }, 1); }
      else { nT = Math.min(MAKS, Math.max(1, kunciM.tugas, maxDari(function (z) { return z.kolom.tugas; }, 1) + ekstra[kunciT].tugas)); nU = Math.min(MAKS, Math.max(1, kunciM.uh, maxDari(function (z) { return z.kolom.uh; }, 1) + ekstra[kunciT].uh)); }
      var struktur = false;                                        /* STS: jumlah kolom berubah, semua baris ikut disimpan */
      var draf = {}, asli = {}, ubah = {}, salah = {};
      var pas = function (a, n) { a = (a || []).slice(0, n); while (a.length < n) a.push(null); return a; };
      var isi = function (v) { return v !== null && v !== undefined && v !== ''; };
      var sig = sts ? function (o) { return JSON.stringify([trim(o.tugas), trim(o.uh), isi(o.uts) ? o.uts : null]); }
        : function (o) { return JSON.stringify([trim(o.tugas), trim(o.uh), isi(o.uas) ? o.uas : null]); };
      /* kolom terakhir: Nilai Akhir (SAS, memakai bobot kelas baris itu) atau rata-rata semua nilai STS (informasi) */
      var akhir = sts ? function (o) { var a = pas(o.uh, nU).concat(pas(o.tugas, nT), [o.uts]).filter(isi).map(Number); return { na: a.length ? Math.round(a.reduce(function (t, v) { return t + v; }, 0) / a.length) : null, lengkap: a.length === nU + nT + 1 }; }
        : function (o, b) { return hitungNA(o, (b && b.bobot) || d.bobot); };
      d.baris.forEach(function (b) {
        var o = sts ? { tugas: pas(b.tugas, b.stsT), uh: pas(b.uh, b.stsU), uts: b.uts } : { tugas: b.tugas.slice(), uh: b.uh.slice(), uts: b.uts, uas: b.uas, manual: b.manual };
        draf[b.nisn] = o; asli[b.nisn] = sig(o);
      });
      var lencana = !bisa ? (d.kunci ? '<span class="lencana abu">' + ikon('lock', 'k') + (sts ? 'STS' : 'SAS') + ' dikunci</span>' : '<span class="lencana abu">' + ikon('visibility', 'k') + 'Hanya lihat</span>') : '<span class="lencana hijau">' + ikon('lock_open', 'k') + 'Terbuka</span>';
      /* bobot (SAS): sama di semua kelas tampilan atau berbeda */
      var kunciB = function (b) { return [b.tugas, b.uh, b.uts, b.uas].join('|'); }, bobotSama = ds.every(function (z) { return kunciB(z.bobot) === kunciB(d.bobot); });
      var chip = function (l, v) { return '<span class="chip-bobot">' + l + ' <b>' + v + '</b></span>'; };
      var stripBobot = sts ? '' : '<div class="bobot-strip"><span class="lbl-bobot">' + ikon('percent', 'k') + ' Bobot nilai akhir</span>' +
        (bobotSama ? chip('Tugas', d.bobot.tugas + '%') + chip('UH', d.bobot.uh + '%') + chip('STS', d.bobot.tanpaSts ? '–' : d.bobot.uts + '%') + chip('SAS', d.bobot.uas + '%') + '<small class="redup">' + (ds.some(function (z) { return z.bobot.sendiri; }) ? 'diatur guru mapel' : 'bawaan sekolah, belum diatur guru') + '</small>'
          : '<small class="redup">Berbeda antar kelas. Buka Atur Bobot untuk menyamakan.</small>') +
        (bisa ? '<button class="btn kecil" data-aksi="bobot">' + ikon('edit', 'k') + ' Atur Bobot</button>' : '') + '</div>';
      var stsKosong = d.baris.length > 0 && d.baris.every(function (b) { return b.uts === null || b.uts === undefined; });
      var tautanSts = '<a class="tautan-sts" href="' + Router.url('sts-nilai', { periode: (ctx.q && ctx.q.periode) || '', kelas: x.kelas, mapel: d.mapel.kode }) + '">Buka Input Nilai STS ' + ikon('arrow_forward', 'k') + '</a>';
      var rentangKol = function (l, n) { return l + ' 1' + (n > 1 ? '–' + n : ''); };
      var catatanRk = rangkumV ? '<div class="catatan rangkum">' + ikon('stacks') + '<span>Kolom bergembok (' + [rentangKol('Tugas', kunciM.tugas), rentangKol('UH', kunciM.uh), 'STS'].join(', ') + ') terisi otomatis dari <b>rata-rata ' + sumberRk.length + ' sub mapel STS</b> (dibulatkan). Bila guru sub mapel menambah kolom UH atau Tugas di STS, kolom di sini ikut bertambah.' + (bisa ? ' Isi kolom <b>SAS</b>. Untuk nilai tambahan, tekan <b>+ Kolom Tugas</b> atau <b>+ Kolom UH</b>; kolom tambahan bisa diisi dan dihapus di sini.' : '') +
        '<span class="sumber-rk">' + sumberRk.map(function (q) { var penuh = q.total > 0 && q.terisi >= q.total; return '<span class="chip-rk' + (penuh ? ' penuh' : '') + '" title="Nilai STS terisi ' + q.terisi + ' dari ' + q.total + ' siswa">' + (penuh ? ikon('check_circle', 'k') : '') + '<span>' + esc(q.nama) + '</span><b>' + q.terisi + '/' + q.total + '</b></span>'; }).join('') + '</span></span></div>' : '';
      var catatanKe = rkKe.length ? '. Rata-ratanya bersama sub mapel lain otomatis menjadi nilai Tugas, UH, dan STS <b>' + esc(rkKe.map(function (u) { return u.nama; }).join(', ')) + '</b> di <b>SAS / UAS › Input Nilai</b>.' : ', jadi tidak muncul di Input Nilai SAS.';
      var petunjuk = sts ? (bisa ? '<div class="catatan">' + ikon('info') + '<span>Kolom UH dan Tugas bisa ditambah (maksimal ' + STSMAKS + ') atau dihapus lewat tombol × di judul kolom. ' + (raportMapel(d.mapel) === 'STS' ? esc(d.mapel.nama) + ' hanya ada di raport STS' + catatanKe : 'Semua nilai STS di sini otomatis tampil, dan terkunci, di <b>SAS / UAS › Input Nilai</b>.') + '</span></div>' : '')
        : rangkumV ? catatanRk
        : !adaStsV ? '<div class="catatan">' + ikon('info') + '<span>' + (raportMapel(d.mapel) === 'SAS' ? esc(d.mapel.nama) + ' hanya dinilai di raport SAS (tidak ada di raport STS), jadi semua kolom bisa diisi di sini.' : 'Kelas XII semester Genap tidak memiliki STS.') + ' Nilai akhir dihitung dari Tugas, UH, dan SAS.</span></div>'
        : '<div class="catatan">' + ikon('lock') + '<span>' + (kunciM.tugas || kunciM.uh ? 'Kolom bergembok (' + [kunciM.uh ? 'UH 1' + (kunciM.uh > 1 ? '–' + kunciM.uh : '') : '', kunciM.tugas ? 'Tugas 1' + (kunciM.tugas > 1 ? '–' + kunciM.tugas : '') : '', 'STS'].filter(Boolean).join(', ') + ') milik STS: diisi di menu <b>STS / UTS › Input Nilai</b> dan terkunci di sini' + (stsKosong ? ', walau nilai STS kelas ini belum diisi.' : '.') : 'Nilai STS diisi di menu <b>STS / UTS › Input Nilai</b> dan tampil terkunci di sini.') + (bisa ? ' Tambahkan kolom Tugas/UH baru untuk nilai sesudah STS.' : '') + ' ' + tautanSts + '</span></div>';
      var tombolKolom = bisa ? '<div class="baris aksi-nilai">' + (sts ? '' : '<button class="btn kecil" data-aksi="kolom" data-k="tugas">' + ikon('add', 'k') + ' Kolom Tugas</button><button class="btn kecil" data-aksi="kolom" data-k="uh">' + ikon('add', 'k') + ' Kolom UH</button>')
        + (sts ? '<button class="btn kecil" data-aksi="kolom" data-k="uh">' + ikon('add', 'k') + ' Kolom UH</button><button class="btn kecil" data-aksi="kolom" data-k="tugas">' + ikon('add', 'k') + ' Kolom Tugas</button>' : '') + '</div>' : '';
      ctx.el.innerHTML = judulHal(JUDUL + ' ' + lencana, sts ? 'Ulangan harian, tugas, dan Sumatif Tengah Semester (STS/UTS) ' + esc(d.periode.semester + ' ' + d.periode.tahun) : 'Nilai tugas, ulangan harian, STS, dan Sumatif Akhir Semester (SAS) ' + esc(d.periode.semester + ' ' + d.periode.tahun), '<div class="kartu info-rentang">' + ikon('info', 'k') + ' Rentang nilai valid: <b style="color:var(--teks)">0 – 100</b></div>') + filter +
        (d.alasan ? '<div class="catatan oranye" style="margin-bottom:16px">' + ikon('info') + '<span>' + esc(d.alasan) + (d.pengajar.length ? ' Pengampu: ' + esc(d.pengajar.join(', ')) + '.' : '') + '</span></div>' : '') +
        '<div class="kartu rapat"><div class="kartu-kepala"><div><h3>Daftar Nilai Siswa · ' + esc(d.kelas) + '</h3><p>' + esc(d.mapel.nama) + ' • KKTP: ' + d.mapel.kkm + '</p></div>' + tombolKolom + '</div>' +
        stripBobot + petunjuk +
        '<div id="wNilai"></div></div>' +
        (bisa ? '<div class="bilah-aksi"><div class="info" id="infoUbah">' + ikon('check_circle', 'k') + ' Semua nilai tersimpan</div><button class="btn hantu" data-aksi="batal">Batal</button><button class="btn utama" data-aksi="simpan">' + ikon('save', 'k') + ' Simpan Nilai</button></div>' : '');
      pasangFilter();
      var tabel = $('#wNilai', ctx.el), mq = window.matchMedia('(max-width: 767px)'), hp = mq.matches;
      var kolom = [], rakit = function () {
        kolom.length = 0; var i;
        if (sts) { for (i = 0; i < nU; i++) kolom.push(['uh', i, 'UH ' + (i + 1)]); for (i = 0; i < nT; i++) kolom.push(['tugas', i, 'Tugas ' + (i + 1)]); kolom.push(['uts', -1, 'STS']); }
        else { for (i = 0; i < nT; i++) kolom.push(['tugas', i, 'Tugas ' + (i + 1)]); for (i = 0; i < nU; i++) kolom.push(['uh', i, 'UH ' + (i + 1)]); if (adaStsV) kolom.push(['uts', -1, 'STS']); kolom.push(['uas', -1, 'SAS']); }
      }; rakit();
      var jml = function (k) { return k === 'tugas' ? nT : nU; };
      var kunciSel = function (b, c) { if (sts) return false; if (c[0] === 'uts') return true; return c[1] >= 0 && c[1] < (c[0] === 'tugas' ? b.kunciT : c[0] === 'uh' ? b.kunciU : 0); };
      var kolKunci = function (c) { return !sts && (c[0] === 'uts' || (c[1] >= 0 && c[1] < kunciM[c[0]])); };
      var bisaHapus = function (c) { if (!bisa || c[1] < 0) return false; return sts ? jml(c[0]) > 1 : c[1] >= kunciM[c[0]] && jml(c[0]) > Math.max(1, kunciM[c[0]]); };
      var nilaiSel = function (o, c) { var v = c[1] < 0 ? o[c[0]] : o[c[0]][c[1]]; return v === null || v === undefined ? '' : v; };
      var urutkan = function () {                                   /* st.urut: 'az' (bawaan), 'za', atau 'no' (urutan absen) */
        var u = st.urut || 'az', cmp = u === 'no' ? function (a, b) { return (Number(a.no) || 0) - (Number(b.no) || 0); } : function (a, b) { var r = String(a.nama).localeCompare(String(b.nama), 'id', { sensitivity: 'base' }); return u === 'za' ? -r : r; };
        d.baris.sort(cmp);
      };
      var tandaUrut = function () { var u = st.urut || 'az'; return u === 'az' ? ' ▲' : u === 'za' ? ' ▼' : ''; };
      urutkan();
      var selNA = function (h) { return h.na === null ? '–' : '<span class="' + (h.na < d.mapel.kkm ? 'bawah-kkm' : '') + '">' + h.na + '</span>' + (h.lengkap ? '' : ' <small title="Belum lengkap" style="color:var(--oranye-tua)">•</small>'); };
      var selInput = function (b, c, ci, r) {
        var o = draf[b.nisn], kk = b.nisn + '|' + c[0] + '|' + c[1], ks = kunciSel(b, c), mati = !bisa || b.terbit || b.dis;
        return '<input class="sel-nilai' + (salah[kk] ? ' salah' : '') + '" inputmode="decimal" enterkeyhint="next" autocomplete="off" aria-label="' + esc(c[2] + ' ' + b.nama) + '" data-r="' + r + '" data-c="' + ci + '" value="' + esc(nilaiSel(o, c)) + '"' + (mati || ks ? ' disabled' : '') + (ks ? ' title="' + judulKunci + '"' : '') + '>' + (salah[kk] ? '<span class="pesan-sel">Nilai 0–100</span>' : '');
      };
      var tombolHapus = function (c) { return bisaHapus(c) ? '<button type="button" class="btn-ikon hapus-kol" data-aksi="hapusKol" data-k="' + c[0] + '" data-i="' + c[1] + '" aria-label="Hapus kolom ' + c[2] + '" title="Hapus kolom ' + c[2] + '">' + ikon('close', 'k') + '</button>' : ''; };
      var gambarTabel = function () {
        return '<div class="tabel-wadah" style="margin-top:16px;max-height:calc(100vh - 230px)"><table class="data tabel-nilai" id="tNilai"><thead><tr><th class="lekat" style="width:44px">No</th><th class="sembunyi-hp">NISN</th><th class="lekat-2 kol-nama"><button type="button" class="urut-kol" data-aksi="urutNama" title="Klik untuk mengurutkan: A–Z, Z–A, urutan absen">Nama Siswa' + tandaUrut() + '</button></th>' + (d.gabungan ? '<th>Kelas</th>' : '') +
          kolom.map(function (c) { var kk = kolKunci(c); return '<th class="tengah' + (kk ? ' kol-sts' : '') + '"' + (kk ? ' title="' + judulKunci + '"' : '') + '><span class="kol-judul">' + (kk ? ikon('lock', 'k') : '') + c[2] + tombolHapus(c) + '</span></th>'; }).join('') +
          '<th class="na">' + (sts ? 'Rata-rata' : 'Nilai Akhir') + '</th></tr></thead><tbody>' +
          d.baris.map(function (b, r) {
            return '<tr data-nisn="' + esc(b.nisn) + '"><td class="lekat redup">' + (r + 1) + '</td><td class="mono sembunyi-hp">' + esc(b.nisn) + '</td><td class="lekat-2 nama kol-nama"><b>' + esc(b.nama) + '</b>' + (b.terbit ? '<small>' + ikon('lock', 'k') + ' Raport terbit</small>' : '') + '</td>' + (d.gabungan ? '<td class="redup" style="white-space:nowrap">' + esc(b.kelas) + (b.dis ? ' ' + ikon('lock', 'k') : '') + '</td>' : '') +
              kolom.map(function (c, ci) { return '<td class="tengah sel' + (kunciSel(b, c) ? ' sel-sts' : '') + '">' + selInput(b, c, ci, r) + '</td>'; }).join('') +
              '<td class="na" data-na>' + selNA(akhir(draf[b.nisn], b)) + '</td></tr>';
          }).join('') + '</tbody></table></div>';
      };
      /* HP: satu kartu per siswa, semua kolom nilai tampil tanpa geser ke samping */
      var gambarKartu = function () {
        return '<div class="nilai-hp">' +
          '<div class="hp-kolom"><span class="redup">Kolom</span>' + kolom.map(function (c) { var kk = kolKunci(c); return '<span class="chip-kol' + (kk ? ' kunci' : '') + '">' + (kk ? ikon('lock', 'k') : '') + c[2] + tombolHapus(c) + '</span>'; }).join('') + '</div>' +
          '<div class="hp-urut"><button type="button" class="btn kecil hantu" data-aksi="urutNama">' + ikon('filter_list', 'k') + ' Nama Siswa' + (tandaUrut() || ' · urut absen') + '</button><small class="redup">' + d.baris.length + ' siswa</small></div>' +
          d.baris.map(function (b, r) {
            return '<div class="kartu-siswa' + (b.terbit || b.dis ? ' mati' : '') + '" data-nisn="' + esc(b.nisn) + '"><div class="ks-kepala"><span class="ks-no">' + (r + 1) + '</span><span class="ks-nama"><b>' + esc(b.nama) + '</b><small>' + esc([d.gabungan ? b.kelas : '', b.nis ? 'NIS ' + b.nis : ''].filter(Boolean).join(' · ')) + (b.terbit ? ' · ' + ikon('lock', 'k') + ' Raport terbit' : '') + '</small></span><span class="ks-na"><small>' + (sts ? 'Rata-rata' : 'Nilai Akhir') + '</small><b data-na>' + selNA(akhir(draf[b.nisn], b)) + '</b></span></div>' +
              '<div class="ks-isi">' + kolom.map(function (c, ci) { var ks = kunciSel(b, c); return '<label class="ks-sel' + (ks ? ' sel-sts' : '') + '"><span>' + (ks ? ikon('lock', 'k') : '') + c[2] + '</span>' + selInput(b, c, ci, r) + '</label>'; }).join('') + '</div></div>';
          }).join('') + '</div>';
      };
      var gambar = function () {
        hp = mq.matches;
        tabel.innerHTML = !d.baris.length ? '<div style="margin-top:16px">' + kosong('Belum ada siswa di kelas ini', 'Admin dapat menambahkan siswa di menu Data Siswa.', 'group') + '</div>' : hp ? gambarKartu() : gambarTabel();
      };
      var ganti = function () { if (ctx.basi()) { mq.removeEventListener('change', ganti); return; } if (mq.matches !== hp) gambar(); };
      if (mq.addEventListener) mq.addEventListener('change', ganti);
      gambar();
      var jmlUbah = function () { return Object.keys(ubah).length + (struktur ? 1 : 0); };
      var info = function () {
        var el = $('#infoUbah', ctx.el); if (!el) return; var n = Object.keys(ubah).length, ns = Object.keys(salah).length;
        el.className = 'info' + (n || struktur ? ' ubah' : '');
        el.innerHTML = ns ? ikon('error', 'k') + ' <span style="color:var(--merah)">' + ns + ' nilai di luar rentang 0–100</span>' : n || struktur ? ikon('edit_note', 'k') + ' ' + [struktur ? 'Susunan kolom berubah' : '', n ? n + ' siswa diubah' : ''].filter(Boolean).join(' · ') + ' · belum disimpan' : ikon('check_circle', 'k') + ' Semua nilai tersimpan';
      };
      Router.penjaga = function () { var n = jmlUbah(); return n ? 'Ada perubahan nilai yang belum disimpan. Tinggalkan halaman ini?' : null; };
      var setSel = function (inp, teks) {
        var r = +inp.dataset.r, c = kolom[+inp.dataset.c], b = d.baris[r], o = draf[b.nisn], kk = b.nisn + '|' + c[0] + '|' + c[1], h = bacaNilai(teks);
        inp.value = teks;
        if (!h.ok) { salah[kk] = 1; inp.classList.add('salah'); if (!inp.nextElementSibling) inp.insertAdjacentHTML('afterend', '<span class="pesan-sel">Nilai 0–100</span>'); }
        else { delete salah[kk]; inp.classList.remove('salah'); if (inp.nextElementSibling) inp.nextElementSibling.remove(); if (c[1] < 0) o[c[0]] = h.v; else { while (o[c[0]].length <= c[1]) o[c[0]].push(null); o[c[0]][c[1]] = h.v; } }
        if (sig(o) !== asli[b.nisn]) ubah[b.nisn] = 1; else delete ubah[b.nisn];
        inp.classList.toggle('ubah', !!ubah[b.nisn] && h.ok);
        inp.closest('[data-nisn]').querySelector('[data-na]').innerHTML = selNA(akhir(o, b));
        info();
      };
      function trim(a) { a = (a || []).map(function (v) { return v === '' || v === undefined ? null : v; }); while (a.length && a[a.length - 1] === null) a.pop(); return a; }
      ctx.on('input', '.sel-nilai', function (e, t) { setSel(t, t.value); });
      ctx.on('focus', '.sel-nilai', function (e, t) { setTimeout(function () { t.select(); }, 0); });
      ctx.on('keydown', '.sel-nilai', function (e, t) {
        var r = +t.dataset.r, c = +t.dataset.c, ke = null;
        if (e.key === 'Enter' && hp) { var semua = Array.prototype.slice.call(tabel.querySelectorAll('.sel-nilai:not(:disabled)')), i = semua.indexOf(t); if (semua[i + 1]) { e.preventDefault(); semua[i + 1].focus(); } else t.blur(); return; }   /* HP: lanjut ke kotak berikutnya */
        if (e.key === 'Enter' || e.key === 'ArrowDown') ke = [r + 1, c]; else if (e.key === 'ArrowUp') ke = [r - 1, c];
        else if (e.key === 'ArrowRight' && t.selectionStart === t.value.length) ke = [r, c + 1]; else if (e.key === 'ArrowLeft' && t.selectionStart === 0) ke = [r, c - 1];
        if (!ke) return; var n = $('.sel-nilai[data-r="' + ke[0] + '"][data-c="' + ke[1] + '"]', tabel); if (n) { e.preventDefault(); n.focus(); }
      });
      ctx.on('paste', '.sel-nilai', function (e, t) {                // tempel blok dari Excel
        var teks = (e.clipboardData || window.clipboardData).getData('text'); if (!/[\t\n]/.test(teks.trim())) return;
        e.preventDefault(); var r0 = +t.dataset.r, c0 = +t.dataset.c, n = 0;
        teks.replace(/\r/g, '').replace(/\n$/, '').split('\n').forEach(function (baris, i) { baris.split('\t').forEach(function (v, j) { var el = $('.sel-nilai[data-r="' + (r0 + i) + '"][data-c="' + (c0 + j) + '"]', tabel); if (el && !el.disabled) { setSel(el, v.trim()); n++; } }); });
        toast(n + ' sel ditempel dari clipboard.', 'info');
      });
      ctx.aksi('urutNama', function () { st.urut = (st.urut || 'az') === 'az' ? 'za' : st.urut === 'za' ? 'no' : 'az'; urutkan(); gambar(); info(); });
      var namaKol = function (k, i) { return (k === 'tugas' ? 'Tugas ' : 'UH ') + (i + 1); };
      ctx.aksi('hapusKol', function (e, t) {
        var k = t.dataset.k, i = +t.dataset.i, nama = namaKol(k, i), terisi = d.baris.filter(function (b) { return isi(draf[b.nisn][k][i]); }).length;
        var kerja = function () {
          d.baris.forEach(function (b) { var o = draf[b.nisn]; if (o[k].length > i) o[k].splice(i, 1); if (sig(o) !== asli[b.nisn]) ubah[b.nisn] = 1; else delete ubah[b.nisn]; });
          Object.keys(salah).forEach(function (kk) { if (kk.indexOf('|' + k + '|') >= 0) delete salah[kk]; });
          if (k === 'tugas') nT--; else nU--;
          if (sts) struktur = true; else ekstra[kunciT][k]--;
          rakit(); gambar(); info(); toast('Kolom ' + nama + ' dihapus. Tekan Simpan Nilai untuk menyimpan.', 'info');
        };
        if (!terisi && !sts) { kerja(); return; }
        konfirmasi('Hapus kolom ' + nama + '?', (terisi ? 'Nilai pada kolom ini (' + terisi + ' siswa) akan dihapus dan kolom sesudahnya bergeser. ' : 'Kolom sesudahnya akan bergeser. ') + 'Perubahan baru tersimpan setelah Anda menekan Simpan Nilai.', 'Hapus kolom', 'Batal', true).then(function (ok) { if (ok) kerja(); });
      });
      ctx.aksi('kolom', function (e, t) {
        var k = t.dataset.k, n = jml(k), batas = sts ? STSMAKS : MAKS;
        if (n >= batas) { toast('Kolom ' + (k === 'tugas' ? 'Tugas' : 'UH') + ' maksimal ' + batas + (sts ? ' di STS.' : '.'), 'info'); return; }
        if (k === 'tugas') nT++; else nU++;
        if (sts) struktur = true; else ekstra[kunciT][k]++;
        rakit(); gambar(); info(); toast('Kolom ' + namaKol(k, n) + ' ditambahkan.', 'info');
        var inp = $('.sel-nilai:not(:disabled)[data-c="' + kolom.map(function (c) { return c[0] + c[1]; }).indexOf(k + n) + '"]', tabel); if (inp) inp.focus();
      });
      ctx.aksi('batal', function () { if (!jmlUbah()) return; konfirmasi('Batalkan perubahan?', 'Semua nilai dan kolom yang belum disimpan akan dikembalikan.', 'Ya, batalkan').then(function (ok) { if (ok) { Router.penjaga = null; ekstra[kunciT] = { tugas: 0, uh: 0 }; Router.tampilkan({ diam: true }); } }); });
      /* jumlah kolom STS yang dikirim per kelas: ikut tampilan bila susunan kolom diubah, selain itu secukupnya */
      var kolomKelas = function (kl) {
        if (struktur) return { tugas: nT, uh: nU };
        var z = ds.filter(function (q) { return q.kelas === kl; })[0], k = { tugas: z.sts.kolom.tugas, uh: z.sts.kolom.uh };
        d.baris.forEach(function (b) { if (b.kelas === kl) { k.tugas = Math.max(k.tugas, trim(draf[b.nisn].tugas).length); k.uh = Math.max(k.uh, trim(draf[b.nisn].uh).length); } });
        return k;
      };
      ctx.aksi('simpan', function (e, btn) {
        if (Object.keys(salah).length) { toast('Perbaiki nilai yang di luar rentang 0–100.', 'galat'); var s = $('.sel-nilai.salah', tabel); if (s) s.focus(); return; }
        var daftar = sts && struktur ? d.baris.filter(function (b) { return !b.dis && !b.terbit; }).map(function (b) { return b.nisn; }) : Object.keys(ubah);
        if (!daftar.length) { toast('Tidak ada perubahan.', 'info'); return; }
        btn.classList.add('memuat');
        var kelasDari = {}; d.baris.forEach(function (b) { kelasDari[b.nisn] = b.kelas || d.kelas; });
        var grup = {}; daftar.forEach(function (n) { (grup[kelasDari[n]] = grup[kelasDari[n]] || []).push(n); });
        var kelasUrut = Object.keys(grup), total = 0, rantai = Promise.resolve();
        kelasUrut.forEach(function (kl) {
          var kk = sts ? kolomKelas(kl) : null;
          var baris = grup[kl].map(function (n) { var o = draf[n]; return sts ? { nisn: n, tugas: pas(o.tugas, kk.tugas), uh: pas(o.uh, kk.uh), uts: o.uts } : { nisn: n, tugas: o.tugas, uh: o.uh, uas: o.uas }; });
          rantai = rantai.then(function () { return T('nilai.simpan', { kelas: kl, mapel: d.mapel.kode, mode: sts ? 'sts' : '', kolom: kk || undefined, baris: baris }, { sesudah: [[x.gabungan ? 'nilai.tingkat' : 'nilai.daftar', x.payload]] }).then(function (r) { total += grup[kl].length; return r; }); });
        });
        rantai.then(function (r) {
          Router.penjaga = null;
          if (!sts) { var pj = function (k) { var m = 0; d.baris.forEach(function (b) { m = Math.max(m, trim(draf[b.nisn][k]).length); }); return m; }; ekstra[kunciT] = { tugas: Math.max(0, nT - Math.max(kunciM.tugas || 2, pj('tugas'))), uh: Math.max(0, nU - Math.max(kunciM.uh || 2, pj('uh'))) }; }
          toast(x.gabungan ? 'Nilai ' + total + ' siswa di ' + kelasUrut.length + ' kelas tersimpan.' : r.pesan); Router.muatUlang();
        }, function (er) { btn.classList.remove('memuat'); galatToast(er); if (x.gabungan) Router.muatUlang(); });
      });
      /* Atur bobot (guru mapel): untuk kelas di tampilan ini, boleh sekaligus kelas lain yang diampu untuk mapel yang sama */
      ctx.aksi('bobot', function () {
        if (Object.keys(ubah).length || struktur) { toast('Simpan atau batalkan perubahan nilai dulu sebelum mengubah bobot.', 'info'); return; }
        var tanpaSts = !adaStsV, kelasIni = ds.filter(function (z) { return z.bisaUbah; }).map(function (z) { return z.kelas; });
        var lain = []; App.boot.ajar.forEach(function (a) { if (a.mapel === d.mapel.kode && kelasIni.indexOf(a.kelas) < 0 && lain.indexOf(a.kelas) < 0 && adaSts(a.kelas, d.periode.semester) === !tanpaSts) lain.push(a.kelas); });
        var b0 = d.bobot, bawaan = (p0 && p0.bobotBawaan) || b0, adaSendiri = ds.some(function (z) { return z.bobot.sendiri; });
        var kol = [['tugas', 'Tugas'], ['uh', 'Ulangan Harian (UH)'], ['uts', 'STS'], ['uas', 'SAS']];
        var isiM = '<form class="grid" onsubmit="return false" style="gap:14px"><p class="redup" style="margin:0;font-size:13px;line-height:20px">' + esc(d.mapel.nama) + ' · ' + esc(kelasIni.join(', ')) + '. Total keempat komponen harus 100%.</p>' +
          '<div class="grid g2 bobot-isi">' + kol.map(function (k) { var mati = k[0] === 'uts' && tanpaSts; return bidang({ nama: k[0], label: k[1] + ' (%)', nilai: mati ? 0 : b0[k[0]], atribut: 'inputmode="decimal" maxlength="5" data-bobot' + (mati ? ' disabled' : ''), bantu: mati ? (raportMapel(d.mapel) === 'SAS' ? 'Mapel SAS saja, tanpa STS.' : 'Kelas XII Genap tanpa STS.') : '' }); }).join('') + '</div>' +
          '<div class="baris renggang" style="gap:8px"><span class="lencana" id="totBobotM"></span><small class="redup" id="rumusBobot" style="flex:1 1 220px"></small></div>' +
          (lain.length ? '<label class="item-progres pilih-centang"><input type="checkbox" name="semua" checked><span><b>Terapkan juga ke kelas lain</b><small>' + esc(lain.join(', ')) + '</small></span></label>' : '') +
          (adaSendiri ? '<button type="button" class="btn hantu kecil" data-bawaan style="justify-self:start">' + ikon('restart_alt', 'k') + ' Pakai bobot bawaan sekolah (' + [bawaan.tugas, bawaan.uh, bawaan.uts, bawaan.uas].join('/') + ')</button>' : '') + '</form>';
        var nilaiB = function (mm) { var v = {}; kol.forEach(function (k) { var e = $('[name=' + k[0] + ']', mm.el); v[k[0]] = e.disabled ? 0 : Number(String(e.value).replace(',', '.')); }); return v; };
        var tujuan = function (mm) { var c = $('[name=semua]', mm.el); return kelasIni.concat(c && c.checked ? lain : []); };
        var kirim = function (mm, data) {
          return T('bobot.simpan', Object.assign({ mapel: d.mapel.kode, kelas: tujuan(mm) }, data), { sesudah: [[x.gabungan ? 'nilai.tingkat' : 'nilai.daftar', x.payload]] })
            .then(function (r) { mm.tutup(); toast(r.pesan); Router.muatUlang(); }, function (er) { if (er.fields) tampilGalat(mm.el, er.fields); throw er; });
        };
        modal({ judul: 'Atur Bobot Nilai', isi: isiM,
          saatBuka: function (mm) {
            var segar = function () {
              var v = nilaiB(mm), t = 0, ok = true; kol.forEach(function (k) { var n = v[k[0]]; if (isNaN(n) || n < 0 || n > 100) ok = false; else t += n; });
              t = Math.round(t * 100) / 100; var pas100 = ok && t === 100, e = $('#totBobotM', mm.el);
              e.className = 'lencana ' + (pas100 ? 'hijau' : 'merah'); e.innerHTML = ikon(pas100 ? 'check_circle' : 'error', 'k') + ' Total ' + (ok ? t : '?') + '%';
              $('#rumusBobot', mm.el).textContent = 'Nilai akhir = Rata-rata Tugas × ' + (v.tugas || 0) + '% + Rata-rata UH × ' + (v.uh || 0) + '%' + (tanpaSts ? '' : ' + STS × ' + (v.uts || 0) + '%') + ' + SAS × ' + (v.uas || 0) + '%';
              return pas100;
            };
            segar(); mm.el.addEventListener('input', segar); mm.segar = segar;
            var bw = $('[data-bawaan]', mm.el); if (bw) bw.onclick = function () { bw.classList.add('memuat'); kirim(mm, { bawaan: true }).catch(function (er) { bw.classList.remove('memuat'); galatToast(er); }); };
          },
          aksi: [{ label: 'Batal', kelas: 'hantu' }, { label: ikon('save', 'k') + ' Simpan Bobot', kelas: 'utama', klik: function (mm) {
            if (!mm.segar()) { toast('Total bobot harus 100% dan tiap komponen 0–100.', 'galat'); return; }
            return kirim(mm, nilaiB(mm));
          } }] });
      });
    });
  }
});
}
halNilai('nilai', false);
halNilai('sts-nilai', true);

/* =====================================================================
   CAPAIAN PEMBELAJARAN
   ===================================================================== */
Router.daftar('capaian', {
  judul: 'Capaian Pembelajaran', kerangka: 'md',
  param: function (q) { var st = HST.capaian || {}, per = Pilih.periodeDari(Sesi.punya('admin') ? (q.periode || st.periode) : ''); return { per: per, payload: { tahun: per.tahun, semester: per.semester } }; },
  muat: function (q) { return [['cp.daftar', this.param(q).payload]]; },
  render: function (ctx) {
    var x = this.param(ctx.q), st = ctx.st; st.periode = Pilih.periodeNilai(x.per);
    return Q('cp.daftar', x.payload).then(function (d) {
      if (ctx.basi()) return;
      var items = d.item, kunciItem = function (it) { return it.mapel + '|' + it.tingkat; };
      var pilih = items.filter(function (it) { return kunciItem(it) === (ctx.q.mapel && ctx.q.tingkat ? ctx.q.mapel + '|' + ctx.q.tingkat : st.pilih); })[0]
        || (ctx.q.mapel && items.filter(function (it) { return it.mapel === ctx.q.mapel; })[0]) || items.filter(function (it) { return !it.deskripsi; })[0] || items[0];
      if (pilih) st.pilih = kunciItem(pilih);
      var cari = st.cari || '', terisi = items.filter(function (it) { return it.deskripsi; }).length;
      var tingkatAda = ['X', 'XI', 'XII'].filter(function (t) { return items.some(function (it) { return it.tingkat === t; }); });
      if (st.tk && tingkatAda.indexOf(st.tk) < 0) st.tk = '';
      var tersaring = function () {
        return items.filter(function (it) { return (!st.tk || it.tingkat === st.tk) && (!st.belum || !it.deskripsi) && (!cari || (it.nama + ' ' + it.mapel + ' ' + it.kelas.join(' ')).toLowerCase().indexOf(cari.toLowerCase()) >= 0); });
      };
      var daftar = function () {
        var f = tersaring();
        return f.length ? f.map(function (it) { return '<button data-aksi="pilih" data-k="' + esc(kunciItem(it)) + '" class="' + (pilih && kunciItem(it) === kunciItem(pilih) ? 'aktif' : '') + '"><b title="' + esc(it.nama) + '">' + esc(it.nama) + '</b>' + (it.deskripsi ? '<span class="lencana hijau">Terisi</span>' : '<span class="lencana oranye">Belum</span>') + '<small>Fase ' + esc(it.fase) + ' • ' + esc(it.kelas.length ? it.kelas.join(', ') : 'Kelas ' + it.tingkat) + '</small></button>'; }).join('') : '<div class="redup" style="padding:12px">Tidak ada mapel yang cocok.</div>';
      };
      var ANGKA = { X: '10', XI: '11', XII: '12' };
      var saringan = function () {
        return '<div class="cp-saring">' + [''].concat(tingkatAda).map(function (t) { return '<button type="button" data-aksi="tk" data-v="' + t + '" class="' + ((st.tk || '') === t ? 'aktif' : '') + '">' + (t ? 'Kelas ' + ANGKA[t] : 'Semua') + '</button>'; }).join('') +
          '<button type="button" data-aksi="belum" class="' + (st.belum ? 'aktif' : '') + '">Belum diisi (' + (items.length - terisi) + ')</button></div>';
      };
      var berikutnya = function () {                               /* mapel sesudah yang sedang dibuka, mengikuti saringan */
        var f = tersaring(), i = items.indexOf(pilih);
        return f.filter(function (it) { return items.indexOf(it) > i; })[0] || f.filter(function (it) { return it !== pilih; })[0];
      };
      var editor = '';
      if (pilih) {
        var contoh = function (na) { var s = App.boot.set, kkm = Number(s.KKM) || 75; var pre = na >= 90 ? 'Menunjukkan penguasaan yang sangat baik dalam' : na >= 80 ? 'Menunjukkan penguasaan yang baik dalam' : na >= kkm ? 'Menunjukkan penguasaan yang cukup dalam' : 'Perlu bimbingan dalam'; return pre; };
        editor = '<div class="kartu" id="editorCP"><div class="cp-kepala"><div style="min-width:0"><div class="baris" style="gap:10px"><h2>' + esc(pilih.nama) + '</h2>' + (pilih.deskripsi ? '<span class="lencana hijau">Terisi</span>' : '<span class="lencana oranye">Belum</span>') + '</div>' +
          '<p class="redup">' + esc(pilih.mapel) + ' • ' + esc(pilih.kelompok) + ' • ' + esc(pilih.kelas.length ? pilih.kelas.join(', ') : 'Tingkat ' + pilih.tingkat) + '</p></div>' +
          '<label class="cp-fase">Fase<input class="input" name="fase" value="' + esc(pilih.fase) + '" maxlength="3" placeholder="E / F" autocapitalize="characters" title="Bisa diisi manual, tercetak di raport"' + (d.bisaUbah ? '' : ' readonly') + '></label></div>' +
          '<div class="bidang" data-bidang="deskripsi"><div class="baris renggang"><label class="lbl" for="taCP">Capaian Kompetensi</label><small id="hitungCP" style="font-weight:600">' + pilih.deskripsi.length + '/1000 karakter</small></div>' +
          '<textarea class="input" id="taCP" maxlength="1000" rows="8" placeholder="Contoh: Peserta didik mampu merancang dan membangun aplikasi web dinamis…"' + (d.bisaUbah ? '' : ' readonly') + '>' + esc(pilih.deskripsi) + '</textarea>' +
          '<small>Kata "Peserta didik" di awal kalimat diganti nama siswa saat raport dicetak.</small><span class="galat" hidden></span></div>' +
          '<div class="cp-aksi"><button class="btn" data-aksi="salin">' + ikon('content_copy', 'k') + ' Salin dari Semester Lain</button>' +
          (d.bisaUbah ? '<span class="baris"><button class="btn" data-aksi="simpan">' + ikon('save', 'k') + ' Simpan</button><button class="btn utama" data-aksi="simpan" data-lanjut="1">Simpan &amp; Lanjut ' + ikon('chevron_right', 'k') + '</button></span>' : '') + '</div>' +
          '<div class="catatan" style="margin-top:14px;display:block" id="pratinjauCP"></div>' +
          (pilih.diubah ? '<p class="redup" style="font-size:12.5px;margin:12px 0 0">' + ikon('history', 'k') + ' Terakhir diubah ' + esc(fmt.waktu(pilih.diubah)) + (pilih.oleh ? ' oleh ' + esc(pilih.oleh) : '') + '</p>' : '') + '</div>';
        ctx.nanti(function () { var ta = $('#taCP', ctx.el); if (ta) perbarui(ta.value); });
        ctx.nanti(function () { var l = $('#listCP', ctx.el); if (l && st.gulirCP) { l.scrollTop = st.gulirCP; var on = $('.aktif', l); if (on && (on.offsetTop < l.scrollTop || on.offsetTop > l.scrollTop + l.clientHeight - 40)) l.scrollTop = Math.max(0, on.offsetTop - 60); } });
      }
      ctx.el.innerHTML = '<div class="cp-judul"><div><h1>Capaian Pembelajaran</h1><p class="redup">' + terisi + ' dari ' + items.length + ' mapel sudah terisi</p></div>' +
        (Sesi.punya('admin') ? '<label class="cp-periode">Semester<select class="input" name="periode">' + Pilih.opsiPeriode(st.periode) + '</select></label>' : '<span class="pil" title="Diatur oleh admin">' + ikon('lock', 'k') + ' ' + esc(x.per.tahun + ' · ' + x.per.semester) + '</span>') + '</div>' +
        (items.length ? '<div class="md cp-tata"><div class="kartu cp-daftar">' +
          '<div class="input-ikon">' + ikon('search') + '<input class="input" id="cariCP" placeholder="Cari mapel atau kelas…" value="' + esc(cari) + '"></div>' + saringan() +
          '<div class="daftar-pilih" id="listCP">' + daftar() + '</div></div>' + editor + '</div>'
          : '<div class="kartu">' + kosong('Belum ada mapel untuk diisi', 'Capaian muncul untuk mapel yang Anda ampu. Hubungi admin bila penugasan belum diatur.', 'fact_check') + '</div>');
      var awal = pilih ? pilih.deskripsi : '', faseAwal = pilih ? pilih.fase : '';
      function perbarui(v) {
        var h = $('#hitungCP', ctx.el); if (h) h.textContent = v.length + '/1000 karakter';
        var p = $('#pratinjauCP', ctx.el), s = App.boot.set; if (!p) return;
        var ada = /^(peserta didik|siswa)\b/i.test(v.trim()), isi = v.trim().replace(/^(peserta didik|siswa)\s+(mampu\s+)?/i, ''); isi = isi.charAt(0).toLowerCase() + isi.slice(1);
        var aw = function (pre) { return ada ? '<i>Nama Siswa</i> ' + pre.charAt(0).toLowerCase() + pre.slice(1) : pre; };
        p.innerHTML = v.trim() ? '<b style="display:block;margin-bottom:6px">Pratinjau di raport</b><div style="display:grid;gap:4px;font-size:13px"><span><b>92</b> → ' + aw('Menunjukkan penguasaan yang sangat baik dalam') + ' ' + esc(isi) + '</span><span><b>78</b> → ' + aw('Menunjukkan penguasaan yang cukup dalam') + ' ' + esc(isi) + '</span><span><b>65</b> → ' + aw('Perlu bimbingan dalam') + ' ' + esc(isi) + '</span></div><small style="display:block;margin-top:6px;opacity:.8">' + (ada ? 'Kata "Peserta didik" di awal diganti nama siswa yang dicetak. ' : '') + 'Awalan kalimat mengikuti predikat nilai akhir (bisa diubah admin di Pengaturan).</small>' : '<span>Tulis deskripsi kompetensi, misalnya "Peserta didik mampu …".</span>';
      }
      Router.penjaga = function () { var ta = $('#taCP', ctx.el); var fs = $('[name=fase]', ctx.el); return (ta && ta.value !== awal) || (fs && fs.value.trim().toUpperCase() !== String(faseAwal).toUpperCase()) ? 'Perubahan capaian belum disimpan. Tinggalkan?' : null; };
      ctx.on('input', '#taCP', function (e, t) { perbarui(t.value); });
      ctx.on('input', '#cariCP', debounce(function (e) { cari = st.cari = $('#cariCP', ctx.el).value; $('#listCP', ctx.el).innerHTML = daftar(); }, 60));
      ctx.on('change', 'select[name="periode"]', function (e, t) { Router.cekPenjaga().then(function (ok) { if (ok) { st.periode = t.value; Router.ke('capaian', { periode: t.value }); } }); });
      var buka = function (kunci) {
        var k = kunci.split('|'), lst = $('#listCP', ctx.el); st.pilih = kunci; st.gulirCP = lst ? lst.scrollTop : 0; Router.penjaga = null;
        history.replaceState(null, '', Router.url('capaian', { periode: ctx.q.periode, mapel: k[0], tingkat: k[1] }));
        Router.tampilkan({ diam: true });
        if (window.innerWidth < 1024) setTimeout(function () { var ed = $('#editorCP'); if (ed) ed.scrollIntoView({ behavior: 'smooth' }); }, 60);
      };
      ctx.aksi('pilih', function (e, t) { Router.cekPenjaga().then(function (ok) { if (ok) buka(t.dataset.k); }); });
      var segarDaftar = function () {
        $('.cp-saring', ctx.el).outerHTML = saringan(); $('#listCP', ctx.el).innerHTML = daftar(); $('#listCP', ctx.el).scrollTop = st.gulirCP = 0;
      };
      ctx.aksi('tk', function (e, t) { st.tk = t.dataset.v; segarDaftar(); });
      ctx.aksi('belum', function () { st.belum = !st.belum; segarDaftar(); });
      ctx.aksi('simpan', function (e, btn) {
        var v = $('#taCP', ctx.el).value.trim(), lanjut = btn.dataset.lanjut === '1', nx = lanjut ? berikutnya() : null; btn.classList.add('memuat');
        T('cp.simpan', { mapel: pilih.mapel, tingkat: pilih.tingkat, deskripsi: v, fase: ($('[name=fase]', ctx.el) || {}).value || '', tahun: x.per.tahun, semester: x.per.semester }, { sesudah: [['cp.daftar', x.payload]] }).then(function (r) { Router.penjaga = null; toast(r.pesan); if (nx) buka(kunciItem(nx)); else Router.muatUlang(); }, function (er) { btn.classList.remove('memuat'); if (er.fields) tampilGalat(ctx.el, er.fields); galatToast(er); });
      });
      ctx.aksi('salin', function () {
        var lain = App.boot.periode.daftar.filter(function (p) { return p.tahun + '|' + p.semester !== st.periode; });
        if (!lain.length) { toast('Belum ada semester lain yang tersimpan.', 'info'); return; }
        var m = modal({ judul: 'Salin dari semester lain', isi: bidang({ nama: 'dari', label: 'Ambil dari', jenis: 'select', opsi: lain.map(function (p) { return '<option value="' + esc(p.tahun + '|' + p.semester) + '">' + esc(p.tahun + ' · ' + p.semester) + '</option>'; }).join('') }) + '<div id="isiSalin" class="catatan" style="display:block">Memuat…</div>',
          aksi: [{ label: 'Batal', kelas: 'hantu' }, { label: 'Pakai teks ini', kelas: 'utama', klik: function (mm) { var t = mm._teks; if (!t) { toast('Tidak ada teks untuk disalin.', 'info'); return; } var ta = $('#taCP', ctx.el); ta.value = t; perbarui(t); mm.tutup(); toast('Teks disalin. Periksa lalu tekan Simpan.', 'info'); } }] });
        var muat = function () { var p = Pilih.periodeDari($('select', m.el).value); Q('cp.daftar', { tahun: p.tahun, semester: p.semester }).then(function (dd) { var it = dd.item.filter(function (i) { return i.mapel === pilih.mapel && i.tingkat === pilih.tingkat; })[0]; m._teks = it && it.deskripsi; $('#isiSalin', m.el).innerHTML = m._teks ? esc(m._teks) : '<span class="redup">Tidak ada deskripsi untuk mapel ini di semester tersebut.</span>'; }).catch(galatToast); };
        $('select', m.el).onchange = muat; muat();
      });
    });
  }
});

/* =====================================================================
   ABSENSI MAPEL · guru pengampu mencatat kehadiran di setiap pertemuan
   Semester Ganjil dan Genap terpisah. Nomor pertemuan mengikuti urutan tanggal.
   ===================================================================== */
var ABSEN_KODE = ['H', 'S', 'I', 'A'], ABSEN_NAMA = { H: 'Hadir', S: 'Sakit', I: 'Izin', A: 'Alpa' };
function tglHari(iso, panjang) {
  var d = new Date(String(iso || '').slice(0, 10) + 'T00:00:00'); if (isNaN(d)) return iso || '–';
  return d.toLocaleDateString('id-ID', panjang ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' } : { weekday: 'short', day: 'numeric', month: 'short' });
}
function tglAngka(iso) { var m = /^\d{4}-(\d{2})-(\d{2})/.exec(String(iso || '')); return m ? m[2] + '/' + m[1] : ''; }
function isoHariIni() { var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
function batangHadir(j) {
  var n = j.H + j.S + j.I + j.A; if (!n) return '<span class="ab-bar"></span>';
  return '<span class="ab-bar">' + ABSEN_KODE.map(function (k) { return j[k] ? '<i class="' + k.toLowerCase() + '" style="width:' + (j[k] / n * 100).toFixed(2) + '%"></i>' : ''; }).join('') + '</span>';
}
Router.daftar('absen-mapel', {
  judul: 'Absensi Mapel', kerangka: 'tabel',
  /* Kelas dipilih per tingkat (Kelas X / XI / XII): semua rombel yang diampu di tingkat itu digabung.
     Semester mengikuti semester aktif yang diatur admin; hanya admin yang bisa melihat semester lain. */
  param: function (q) {
    var st = HST['absen-mapel'] || {}, admin = Sesi.punya('admin'), bp = App.boot.periode, tahunL = [bp.tahun];
    if (admin) bp.daftar.forEach(function (p) { if (tahunL.indexOf(p.tahun) < 0) tahunL.push(p.tahun); });
    var tahun = tahunL.indexOf(q.tahun) >= 0 ? q.tahun : tahunL.indexOf(st.tahun) >= 0 ? st.tahun : bp.tahun, kini = tahun === bp.tahun;
    var sah = function (s) { return /^(Ganjil|Genap)$/.test(s || ''); };
    var smt = !admin ? bp.semester : sah(q.semester) ? q.semester : sah(st.semester) ? st.semester : bp.semester;
    var tk = function (n) { return Pilih.tingkat(n); };
    /* kelas yang tidak ada lagi atau belum punya siswa tidak ditawarkan */
    var kelasL = Pilih.kelasNilai(tahun).filter(function (n) { if (!kini) return true; var k = Pilih.kelasInfo(n); return k && k.siswa !== 0; });
    var ajar = kini ? App.boot.ajar.filter(function (a) { return kelasL.indexOf(a.kelas) >= 0; }) : [];
    var perT = {}; kelasL.forEach(function (n) { var t = tk(n); if (t) (perT[t] = perT[t] || []).push(n); });
    var tingkatL = ['X', 'XI', 'XII'].filter(function (t) { return perT[t]; });
    var minta = q.tingkat || (q.kelas ? tk(q.kelas) : '');
    var tingkat = tingkatL.indexOf(minta) >= 0 ? minta : tingkatL.indexOf(st.tingkat) >= 0 ? st.tingkat : ajar.length && tingkatL.indexOf(tk(ajar[0].kelas)) >= 0 ? tk(ajar[0].kelas) : tingkatL[0] || '';
    var rombel = perT[tingkat] || [], sdh = {}, mapelL = [];
    rombel.forEach(function (n) { Pilih.mapelUntuk(n, '').forEach(function (m) { if (!sdh[m.kode]) { sdh[m.kode] = 1; mapelL.push(m); } }); });
    var kode = mapelL.map(function (m) { return m.kode; }), milik = [];
    ajar.forEach(function (a) { if (rombel.indexOf(a.kelas) >= 0 && kode.indexOf(a.mapel) >= 0 && milik.indexOf(a.mapel) < 0) milik.push(a.mapel); });
    var mapel = kode.indexOf(q.mapel) >= 0 ? q.mapel : kode.indexOf(st.mapel) >= 0 ? st.mapel : milik[0] || kode[0] || '';
    return { admin: admin, tahun: tahun, tahunL: tahunL, smt: smt, tingkat: tingkat, tingkatL: tingkatL, perT: perT, mapel: mapel, mapelL: mapelL, milik: milik, payload: { tingkat: tingkat, mapel: mapel, tahun: tahun, semester: smt } };
  },
  muat: function (q) { var x = this.param(q); return x.tingkat && x.mapel ? [['absen.daftar', x.payload]] : []; },
  render: function (ctx) {
    var x = this.param(ctx.q), st = ctx.st, bp = App.boot.periode, hari = isoHariIni();
    st.tahun = x.tahun; st.semester = x.smt; st.tingkat = x.tingkat; st.mapel = x.mapel;
    var JUDUL = 'Absensi Mapel', SUB = 'Catat kehadiran siswa di setiap pertemuan. Semester Ganjil dan Genap disimpan terpisah.';
    var opsiM = function () {
      var o = function (l) { return l.map(function (m) { return '<option value="' + esc(m.kode) + '"' + (m.kode === x.mapel ? ' selected' : '') + '>' + esc(m.nama) + '</option>'; }).join(''); };
      var a = x.mapelL.filter(function (m) { return x.milik.indexOf(m.kode) >= 0; }), b = x.mapelL.filter(function (m) { return x.milik.indexOf(m.kode) < 0; });
      return a.length && b.length ? '<optgroup label="Mapel yang Anda ampu">' + o(a) + '</optgroup><optgroup label="Mapel lain (lihat saja)">' + o(b) + '</optgroup>' : o(x.mapelL);
    };
    var opsiT = x.tingkatL.map(function (t) {
      var r = x.perT[t], l = 'Kelas ' + t + (r.length > 1 ? ' · ' + (r.length > 3 ? r.length + ' rombel' : r.join(', ')) : r[0] && r[0] !== t ? ' · ' + r[0] : '');
      return '<option value="' + t + '"' + (t === x.tingkat ? ' selected' : '') + '>' + esc(l) + '</option>';
    }).join('');
    var periodeEl;
    if (x.admin) {
      periodeEl = (x.tahunL.length > 1 ? bidang({ nama: 'tahun', label: 'Tahun Pelajaran', jenis: 'select', opsi: Pilih.opsi(x.tahunL, x.tahun) }) : '<div class="bidang ab-thn"><span class="lbl">Tahun Pelajaran</span><div class="input terkunci" title="Diatur oleh admin">' + ikon('lock', 'k') + ' ' + esc(x.tahun) + '</div></div>') +
        '<div class="bidang"><span class="lbl">Semester</span><div class="segmen ab-sem" role="tablist" aria-label="Semester">' + ['Ganjil', 'Genap'].map(function (s) {
          var on = s === x.smt; return '<button type="button" role="tab" aria-selected="' + on + '" class="' + (on ? 'aktif' : '') + '" data-aksi="semester" data-s="' + s + '">' + ikon('calendar_month', 'k') + s + (x.tahun === bp.tahun && s === bp.semester ? '<span class="ab-aktif">aktif</span>' : '') + '</button>';
        }).join('') + '</div></div>';
    } else {
      periodeEl = '<div class="bidang"><span class="lbl">Tahun Pelajaran · Semester</span><div class="input terkunci ab-kunci" title="Semester aktif diatur oleh admin">' + ikon('lock', 'k') + '<span>' + esc(x.tahun + ' · ' + x.smt) + '</span><span class="ab-aktif">aktif</span></div></div>';
    }
    var filterAtas = '<div class="kartu ab-filter' + (x.admin ? '' : ' ab-3') + '"><div class="filter">' + periodeEl +
      bidang({ nama: 'tingkat', label: 'Kelas', jenis: 'select', opsi: opsiT || '<option>Tidak ada kelas</option>' }) +
      bidang({ nama: 'mapel', label: 'Mata Pelajaran', jenis: 'select', opsi: x.mapelL.length ? opsiM() : '<option>Tidak ada mapel</option>' }) + '</div>';
    var filter = function (rombelInfo) { return filterAtas + (rombelInfo || '') + '</div>'; };
    var ke = function (q) { Router.ke('absen-mapel', Object.assign({ tahun: st.tahun, semester: st.semester, tingkat: st.tingkat, mapel: st.mapel }, q)); };
    ctx.on('change', '.ab-filter select', function (e, t) { var q = {}; q[t.name] = t.value; ke(q); });
    ctx.aksi('semester', function (e, t) { if (t.dataset.s !== x.smt) ke({ semester: t.dataset.s }); });
    if (!x.tingkat || !x.mapel) {
      ctx.el.innerHTML = judulHal(JUDUL, SUB) + filter() + '<div class="kartu">' + kosong(x.tingkatL.length ? 'Belum ada mapel di kelas ini' : 'Belum ada kelas yang Anda ampu', 'Admin dapat mengatur penugasan mengajar di menu Mapel, Kelas &amp; Pengguna.', 'today') + '</div>';
      return;
    }
    return Q('absen.daftar', x.payload).then(function (d) {
      if (ctx.basi()) return;
      var P = d.pertemuan, S = d.siswa, R = d.ringkas, aktifS = S.filter(function (s) { return !s.keluar; });
      var KD = d.kelasDaftar || [{ nama: d.kelas, siswa: aktifS.length }], banyak = KD.length > 1, namaK = KD.map(function (k) { return k.nama; });
      var belumMulai = hari < d.rentang.mulai, bisaTambah = d.bisaUbah && !belumMulai;
      var tdk = { S: 0, I: 0, A: 0 }; aktifS.forEach(function (s) { tdk.S += s.rekap.S; tdk.I += s.rekap.I; tdk.A += s.rekap.A; });
      var rombelInfo = '<div class="ab-rombel">' + ikon('group', 'k') + '<span>' + (banyak ? 'Gabungan ' + KD.length + ' rombel:' : 'Rombel:') + '</span>' +
        KD.map(function (k) { return '<span class="ab-rb"><b>' + esc(k.nama) + '</b>' + k.siswa + ' siswa</span>'; }).join('') + '</div>';
      var ring = function (ik, w, nilai, label, sub) { return '<div class="ab-r"><span class="ik-wadah ' + w + '">' + ikon(ik) + '</span><div><small>' + label + '</small><b>' + nilai + '</b><span>' + sub + '</span></div></div>'; };
      var ringkas = '<div class="ab-ringkas">' +
        ring('today', 'w-biru', R.pertemuan, 'Pertemuan', R.terakhir ? 'Terakhir ' + esc(tglHari(R.terakhir)) : 'Belum ada') +
        ring('check_circle', 'w-hijau', R.persen === null ? '–' : R.persen + '%', 'Rata-rata hadir', aktifS.length + ' siswa') +
        ring('event_available', 'w-ungu', tdk.S + tdk.I + tdk.A, 'Tidak hadir', 'S ' + tdk.S + ' · I ' + tdk.I + ' · A ' + tdk.A) +
        ring('warning', R.rendah ? 'w-merah' : 'w-oranye', R.rendah, 'Hadir &lt; ' + d.batas + '%', R.rendah ? 'Siswa perlu perhatian' : 'Tidak ada') + '</div>';
      var info = !d.bisaUbah ? '<div class="catatan oranye ab-info">' + ikon('info') + '<span>' + esc(d.alasan) + '</span></div>'
        : belumMulai ? '<div class="catatan ab-info">' + ikon('schedule') + '<span>Semester ' + esc(x.smt + ' ' + x.tahun) + ' dimulai ' + esc(fmt.tgl(d.rentang.mulai, true)) + '. Pertemuan bisa ditambahkan mulai tanggal itu.</span></div>' : '';
      var tombolTambah = d.bisaUbah ? '<button class="btn utama" data-aksi="tambah"' + (belumMulai ? ' disabled' : '') + '>' + ikon('add', 'k') + ' Tambah Pertemuan</button>' : '';
      var ikutK = function (p) { return p.kelas || namaK; };
      var chip = function (p) {
        var j = p.jumlah, n = j.H + j.S + j.I + j.A, sebagian = banyak && ikutK(p).length < KD.length;
        return '<button type="button" class="ab-p" data-aksi="buka" data-id="' + esc(p.id) + '" title="' + esc(tglHari(p.tanggal, true) + (p.materi ? ' · ' + p.materi : '')) + '"><span class="ke">Pertemuan ' + p.ke + '</span><b class="tg">' + esc(tglHari(p.tanggal)) + '</b>' +
          '<span class="jm">' + j.H + '/' + n + ' hadir' + (n - j.H ? ' · ' + ['S', 'I', 'A'].filter(function (k) { return j[k]; }).map(function (k) { return j[k] + ' ' + k; }).join(' ') : '') + '</span>' + batangHadir(j) +
          (sebagian ? '<span class="kl">' + ikon('group', 'k') + esc(ikutK(p).join(', ')) + '</span>' : '') + (p.materi ? '<span class="mt">' + esc(p.materi) + '</span>' : '') + '</button>';
      };
      var kartuP = '<div class="kartu ab-kartu"><div class="kartu-kepala"><div><h3>Pertemuan</h3><p>' + (P.length ? P.length + ' pertemuan, terbaru di depan. ' + (d.bisaUbah ? 'Klik pertemuan untuk mengubah absensinya.' : 'Klik pertemuan untuk melihat detailnya.') : 'Belum ada pertemuan di semester ' + esc(x.smt) + '.') + '</p></div><div class="baris">' +
        '<button class="btn" data-aksi="excel"' + (P.length ? '' : ' disabled') + '>' + ikon('grid_on', 'k') + ' Unduh Excel</button>' + tombolTambah + '</div></div>' + info +
        (P.length ? '<div class="ab-daftar-p">' + P.slice().reverse().map(chip).join('') + '</div>'
          : kosong('Belum ada pertemuan', bisaTambah ? 'Klik <b>Tambah Pertemuan</b>, pilih tanggalnya, lalu tandai siswa yang tidak hadir. Siswa lain otomatis tercatat hadir.' : d.bisaUbah ? 'Tombol <b>Tambah Pertemuan</b> aktif mulai ' + esc(fmt.tgl(d.rentang.mulai, true)) + '.' : 'Pertemuan akan muncul di sini setelah guru pengampu mencatatnya.', 'today')) + '</div>';
      var kolP = P.map(function (p) { return '<th class="tengah ab-th"><button type="button" data-aksi="buka" data-id="' + esc(p.id) + '" title="' + esc(tglHari(p.tanggal, true)) + '">P' + p.ke + '<small>' + tglAngka(p.tanggal) + '</small></button></th>'; }).join('');
      var nKol = 8 + P.length;   /* No, Nama, % Hadir, H S I A, kolom pertemuan, pengisi */
      var sel = function (s, p) {
        var v = p.hadir[s.nisn];
        if (v) return '<td class="tengah ab-c"><span class="ab-k ' + v.toLowerCase() + '" title="' + ABSEN_NAMA[v] + '">' + v + '</span></td>';
        return ikutK(p).indexOf(s.kelas) < 0 ? '<td class="tengah ab-c ab-luar" title="Kelas ' + esc(s.kelas) + ' tidak ikut pertemuan ini"></td>' : '<td class="tengah ab-c"><span class="redup" title="Belum dicatat">·</span></td>';
      };
      var kelasSblm = null, baris = S.map(function (s) {
        var r = s.rekap, low = s.persen !== null && s.persen < d.batas, kepala = '';
        if (banyak && !s.keluar && s.kelas !== kelasSblm) {
          kelasSblm = s.kelas; var kk = KD.filter(function (k) { return k.nama === s.kelas; })[0];
          kepala = '<tr class="ab-grup"><td class="lekat" colspan="2"><b>' + esc(s.kelas) + '</b><small>' + (kk ? kk.siswa : '') + ' siswa</small></td><td colspan="' + (nKol - 2) + '"></td></tr>';
        }
        if (banyak && s.keluar && kelasSblm !== '*') { kelasSblm = '*'; kepala = '<tr class="ab-grup"><td class="lekat" colspan="2"><b>Sudah pindah</b><small>catatan lama</small></td><td colspan="' + (nKol - 2) + '"></td></tr>'; }
        return kepala + '<tr' + (s.keluar ? ' class="ab-keluar"' : '') + '><td class="lekat tengah redup">' + (s.keluar ? '–' : s.no) + '</td><td class="lekat-2 nama ab-nama"><b>' + esc(s.nama) + '</b><small>' + (s.keluar ? 'Sudah tidak di ' + esc(s.kelas || 'kelas ini') : 'NIS ' + esc(s.nis || '-')) + '</small></td>' +
          '<td class="tengah">' + (s.persen === null ? '<span class="redup">–</span>' : '<span class="lencana ' + (low ? 'merah' : 'hijau') + '">' + s.persen + '%</span>') + '</td>' +
          ABSEN_KODE.map(function (k) { return '<td class="tengah ab-n' + (r[k] && k !== 'H' ? ' ' + k.toLowerCase() : '') + (k === 'A' ? ' ab-pisah' : '') + '">' + r[k] + '</td>'; }).join('') +
          P.map(function (p) { return sel(s, p); }).join('') + '<td class="ab-sisa"></td></tr>';
      }).join('');
      var kaki = P.length ? '<tfoot><tr><td class="lekat"></td><td class="lekat-2 ab-nama"><b>Hadir per pertemuan</b></td><td class="tengah"><b>' + (R.persen === null ? '–' : R.persen + '%') + '</b></td><td colspan="4" class="ab-pisah"></td>' +
        P.map(function (p) { return '<td class="tengah"><b>' + p.jumlah.H + '</b></td>'; }).join('') + '<td class="ab-sisa"></td></tr></tfoot>' : '';
      var legenda = '<div class="ab-legenda">' + ABSEN_KODE.map(function (k) { return '<span><span class="ab-k ' + k.toLowerCase() + '">' + k + '</span>' + ABSEN_NAMA[k] + '</span>'; }).join('') + '</div>';
      var kartuR = '<div class="kartu rapat"><div class="kartu-kepala"><div><h3>Rekap Kehadiran Siswa</h3><p>' + aktifS.length + ' siswa' + (banyak ? ' dari ' + KD.length + ' rombel' : '') + ' · persentase hadir dihitung dari pertemuan yang tercatat</p></div>' + legenda + '</div>' +
        (S.length ? '<div class="tabel-wadah ab-tabel"><table class="data ab-matriks"><thead><tr><th class="lekat tengah">No</th><th class="lekat-2">Nama Siswa</th><th class="tengah">% Hadir</th>' + ABSEN_KODE.map(function (k) { return '<th class="tengah ab-n' + (k === 'A' ? ' ab-pisah' : '') + '" title="' + ABSEN_NAMA[k] + '">' + k + '</th>'; }).join('') + kolP + '<th class="ab-sisa"></th></tr></thead><tbody>' + baris + '</tbody>' + kaki + '</table></div>'
          : '<div style="padding:0 24px 24px">' + kosong('Belum ada siswa', 'Kelas ini belum memiliki siswa aktif.', 'group') + '</div>') + '</div>';
      ctx.el.innerHTML = judulHal(JUDUL + ' <span class="lencana">' + esc(d.kelas) + '</span>', esc(d.mapel.nama) + ' · Semester ' + esc(x.smt + ' ' + x.tahun) + (d.pengajar.length ? ' · Pengampu: ' + esc(d.pengajar.join(', ')) : '')) + filter(rombelInfo) + ringkas + kartuP + (P.length ? kartuR : '');   /* rekap baru berarti setelah ada pertemuan */
      ctx.aksi('tambah', function () { if (bisaTambah) Absen.form(d, x, null); });
      ctx.aksi('buka', function (e, t) { var p = P.filter(function (z) { return z.id === t.dataset.id; })[0]; if (p) Absen.form(d, x, p); });
      ctx.aksi('excel', function () {
        if (!P.length) return;
        unduhBerkas(namaBerkas('Absensi ' + d.mapel.nama + ' ' + d.kelas + ' ' + d.periode.tahun.replace('/', '-') + ' ' + d.periode.semester) + '.xlsx', Ekspor.absenMapelXLSX(d, App.boot.set), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        toast('Daftar hadir ' + d.mapel.nama + ' ' + d.kelas + ' diunduh.');
      });
    });
  }
});
/* Form satu pertemuan: tanggal, materi, dan status tiap siswa (bawaan Hadir untuk pertemuan baru).
   Lebih dari satu rombel: siswa dikelompokkan per kelas, dan tiap kelas bisa dikeluarkan dari pertemuan itu. */
var Absen = {
  form: function (d, x, p) {
    var hari = isoHariIni(), bisa = d.bisaUbah, maks = d.rentang.akhir < hari ? d.rentang.akhir : hari;
    var tgl = p ? p.tanggal : (hari < d.rentang.mulai ? d.rentang.mulai : maks);
    var KD = d.kelasDaftar || [{ nama: d.kelas }], banyak = KD.length > 1, ikut = {};
    KD.forEach(function (k) { ikut[k.nama] = !p || !p.kelas || p.kelas.indexOf(k.nama) >= 0; });
    var siswa = d.siswa.filter(function (s) { return !s.keluar || (p && p.hadir[s.nisn]); }), status = {}, ubah = false;
    siswa.forEach(function (s) { status[s.nisn] = p ? (p.hadir[s.nisn] || '') : 'H'; });
    var masuk = function (s) { return !banyak || ikut[s.kelas] !== false; };
    var hitung = function () { var j = { H: 0, S: 0, I: 0, A: 0, kosong: 0 }; siswa.forEach(function (s) { if (!masuk(s)) return; var v = status[s.nisn]; if (j[v] !== undefined) j[v]++; else j.kosong++; }); return j; };
    var tombol = function (s) {
      var mati = !bisa || !masuk(s);
      return '<div class="ab-pilih" role="radiogroup" aria-label="Kehadiran ' + esc(s.nama) + '">' + ABSEN_KODE.map(function (k) {
        var on = status[s.nisn] === k; return '<button type="button" class="' + k.toLowerCase() + (on ? ' aktif' : '') + '" data-s="' + k + '" role="radio" aria-checked="' + on + '" title="' + ABSEN_NAMA[k] + '"' + (mati ? ' disabled' : '') + '>' + k + '</button>';
      }).join('') + '</div>';
    };
    var barisS = function (s) {
      return '<div class="ab-baris' + (s.keluar ? ' ab-keluar' : '') + '" data-nisn="' + esc(s.nisn) + '" data-kelas="' + esc(s.kelas || '') + '"><span class="no">' + (s.keluar ? '–' : s.no) + '</span><span class="nm"><b>' + esc(s.nama) + '</b><small>' + (s.keluar ? 'Sudah tidak di ' + esc(s.kelas || 'kelas ini') : p && !p.hadir[s.nisn] && masuk(s) ? 'Belum dicatat di pertemuan ini' : 'NIS ' + esc(s.nis || '-')) + '</small></span>' + tombol(s) + '</div>';
    };
    var daftar = !banyak ? siswa.map(barisS).join('') : KD.map(function (k) {
      var anggota = siswa.filter(function (s) { return s.kelas === k.nama; }); if (!anggota.length) return '';
      return '<div class="ab-kel' + (ikut[k.nama] ? '' : ' mati') + '" data-kel="' + esc(k.nama) + '"><div class="ab-kel-kepala">' +
        (bisa ? '<label class="ab-ikut"><input type="checkbox" data-ikut="' + esc(k.nama) + '"' + (ikut[k.nama] ? ' checked' : '') + '><b>' + esc(k.nama) + '</b></label>' : '<b>' + esc(k.nama) + '</b>') +
        '<small data-ket>' + (ikut[k.nama] ? anggota.filter(function (s) { return !s.keluar; }).length + ' siswa' : 'Tidak ikut pertemuan ini') + '</small></div>' + anggota.map(barisS).join('') + '</div>';
    }).join('');
    var ringkasH = function () { var j = hitung(); return ABSEN_KODE.map(function (k) { return '<span class="ab-j"><span class="ab-k ' + k.toLowerCase() + '">' + k + '</span><b>' + j[k] + '</b></span>'; }).join('') + (j.kosong ? '<span class="ab-j redup">' + j.kosong + ' belum</span>' : ''); };
    var konteksK = d.kelas + (banyak ? ' (' + KD.map(function (k) { return k.nama; }).join(', ') + ')' : '');
    var isi = '<div class="ab-form"><div class="ab-konteks">' + ikon('menu_book', 'k') + '<span><b>' + esc(d.mapel.nama) + '</b> · ' + esc(konteksK) + ' · Semester ' + esc(x.smt + ' ' + x.tahun) + '</span></div>' +
      '<div class="ab-isian">' + bidang({ nama: 'tanggal', label: 'Tanggal pertemuan', jenis: 'date', nilai: tgl, wajib: true, atribut: 'min="' + esc(d.rentang.mulai) + '" max="' + esc(maks) + '" required' + (bisa ? '' : ' disabled'), bantu: '<span data-hari>' + esc(tglHari(tgl, true)) + '</span>' }) +
      bidang({ nama: 'materi', label: 'Materi / kegiatan (opsional)', nilai: p ? p.materi : '', atribut: 'maxlength="200" placeholder="Contoh: Praktik konfigurasi jaringan"' + (bisa ? '' : ' disabled') }) + '</div>' +
      '<div class="ab-alat"><div class="ab-hitung" data-hitung>' + ringkasH() + '</div>' + (bisa ? '<button type="button" class="btn kecil" data-semua>' + ikon('done_all', 'k') + ' Semua hadir</button>' : '') + '</div>' +
      (bisa ? '<p class="ab-bantu">Semua siswa tercatat <b>Hadir</b>. Cukup ketuk S, I, atau A untuk siswa yang tidak hadir.' + (banyak ? ' Hilangkan centang kelas yang tidak ikut pertemuan ini.' : '') + '</p>' : '') +
      '<div class="ab-siswa">' + (daftar || kosong('Belum ada siswa', '', 'group')) + '</div></div>';
    var cakupan = function () { var o = { id: p.id, tahun: x.tahun, semester: x.smt }; if (x.payload.tingkat) o.tingkat = x.payload.tingkat; else if (x.payload.kelas) o.kelas = x.payload.kelas; return o; };
    var aksi = bisa ? (p ? [{ label: ikon('delete', 'k') + ' Hapus', kelas: 'hantu ab-hapus', klik: function () { return Absen.hapus(d, x, p, cakupan()).then(function (ok) { if (ok) { ubah = false; asli(); Router.muatUlang(); } }); } }] : [])
      .concat([{ label: 'Batal', kelas: 'hantu' }, { label: ikon('save', 'k') + ' Simpan', kelas: 'utama', klik: function (m) { return simpan(m); } }]) : [{ label: 'Tutup', kelas: 'utama' }];
    var m = modal({ judul: p ? (bisa ? 'Ubah ' : '') + 'Pertemuan ke-' + p.ke : 'Tambah Pertemuan', isi: isi, aksi: aksi, tanpaFokus: true });
    m.el.querySelector('.modal').classList.add('ab-modal');
    var asli = m.tutup;
    m.tutup = function (v) {
      var semua = $$('.latar'); if (semua[semua.length - 1] !== m.el) return;          /* ada dialog konfirmasi di atasnya */
      if (!ubah) return asli(v);
      konfirmasi('Buang perubahan?', 'Absensi pertemuan ini belum disimpan.', 'Buang', 'Kembali', true).then(function (ok) { if (ok) asli(v); });
    };
    var segarkan = function () { $('[data-hitung]', m.el).innerHTML = ringkasH(); };
    var pasang = function (nisn, k) {
      status[nisn] = k; ubah = true;
      var b = $('.ab-baris[data-nisn="' + String(nisn).replace(/["\\]/g, '\\$&') + '"]', m.el); if (!b) return;
      $$('.ab-pilih button', b).forEach(function (t) { var on = t.dataset.s === k; t.classList.toggle('aktif', on); t.setAttribute('aria-checked', on); });
      var sm = $('.nm small', b); if (sm && /Belum dicatat/.test(sm.textContent)) sm.textContent = 'Baru dicatat';
    };
    m.el.addEventListener('click', function (e) {
      var t = e.target.closest('.ab-pilih button'); if (t && bisa && !t.disabled) { pasang(t.closest('.ab-baris').dataset.nisn, t.dataset.s); segarkan(); return; }
      if (e.target.closest('[data-semua]')) { siswa.forEach(function (s) { if (!s.keluar && masuk(s)) pasang(s.nisn, 'H'); }); segarkan(); }
    });
    m.el.addEventListener('change', function (e) {
      var c = e.target.closest('[data-ikut]'); if (!c) return;
      var k = c.dataset.ikut, wadah = c.closest('.ab-kel'); ikut[k] = c.checked; ubah = true; wadah.classList.toggle('mati', !c.checked);
      siswa.forEach(function (s) { if (s.kelas === k && c.checked && !s.keluar && !status[s.nisn]) status[s.nisn] = 'H'; });
      $$('.ab-baris', wadah).forEach(function (b) {
        var s = siswa.filter(function (z) { return z.nisn === b.dataset.nisn; })[0]; if (!s) return;
        $$('.ab-pilih button', b).forEach(function (t) { var on = status[s.nisn] === t.dataset.s; t.disabled = !c.checked; t.classList.toggle('aktif', on); t.setAttribute('aria-checked', on); });
      });
      $('[data-ket]', wadah).textContent = c.checked ? siswa.filter(function (s) { return s.kelas === k && !s.keluar; }).length + ' siswa' : 'Tidak ikut pertemuan ini';
      segarkan();
    });
    var inTgl = $('[name="tanggal"]', m.el), inMat = $('[name="materi"]', m.el);
    inTgl.addEventListener('input', function () { ubah = true; $('[data-hari]', m.el).textContent = inTgl.value ? tglHari(inTgl.value, true) : 'Pilih tanggal'; });
    inMat.addEventListener('input', function () { ubah = true; });
    var simpan = function (mm) {
      var t = inTgl.value, galat = function (pesan) { var g = $('[data-bidang="tanggal"] .galat', mm.el); g.textContent = pesan; g.hidden = false; inTgl.focus(); return Promise.resolve(); };
      $('[data-bidang="tanggal"] .galat', mm.el).hidden = true;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(t)) return galat('Pilih tanggal pertemuan.');
      if (t < d.rentang.mulai || t > d.rentang.akhir) return galat('Tanggal harus di semester ' + x.smt + ' (' + fmt.tgl(d.rentang.mulai) + ' sampai ' + fmt.tgl(d.rentang.akhir) + ').');
      if (t > hari) return galat('Tanggal pertemuan tidak boleh melewati hari ini.');
      if (banyak && !KD.some(function (k) { return ikut[k.nama]; })) return Promise.reject(new ApiError('VALIDATION', 'Centang minimal satu kelas yang ikut pertemuan ini.'));
      var h = {}; siswa.forEach(function (s) { if (status[s.nisn] && masuk(s)) h[s.nisn] = status[s.nisn]; });
      if (!Object.keys(h).length) return Promise.reject(new ApiError('VALIDATION', 'Belum ada siswa yang dicatat.'));
      var ganda = d.pertemuan.filter(function (z) { return z.tanggal === t && (!p || z.id !== p.id); })[0];
      var lanjut = ganda ? konfirmasi('Tanggal ini sudah dipakai', 'Pertemuan ke-' + ganda.ke + ' juga tercatat pada <b>' + esc(tglHari(t, true)) + '</b>' + (banyak && ganda.kelas ? ' (' + esc(ganda.kelas.join(', ')) + ')' : '') + '. Simpan sebagai pertemuan terpisah, misalnya dua sesi di hari yang sama?', 'Simpan terpisah', 'Periksa lagi') : Promise.resolve(true);
      return lanjut.then(function (ok) {
        if (!ok) return;
        return T('absen.simpan', Object.assign({}, x.payload, { id: p ? p.id : '', tanggal: t, materi: inMat.value.trim(), hadir: h }), { sesudah: [['absen.daftar', x.payload]] }).then(function (r) {
          ubah = false; asli(); toast(r.pesan); Router.muatUlang();
        });
      });
    };
  },
  hapus: function (d, x, p, cakupan) {
    var kls = p.kelas && p.kelas.length ? p.kelas.join(', ') : d.kelas;
    return konfirmasi('Hapus pertemuan ke-' + p.ke + '?', 'Absensi <b>' + esc(tglHari(p.tanggal, true)) + '</b> untuk ' + esc(d.mapel.nama) + ' di ' + esc(kls) + ' akan dihapus. Nomor pertemuan sesudahnya ikut maju.', 'Hapus', 'Batal', true).then(function (ok) {
      if (!ok) return false;
      return T('absen.hapus', cakupan || { id: p.id, tahun: x.tahun, semester: x.smt }, { sesudah: [['absen.daftar', x.payload]] }).then(function (r) { toast(r.pesan); return true; });
    });
  }
};
