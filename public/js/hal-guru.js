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

/* Input Nilai dipakai dua menu: SAS/UAS (id 'nilai', kolom Tugas/UH dinamis + UTS + UAS)
   dan STS/UTS (id 'sts-nilai', kolom tetap UH 1-2, Tugas 1-2, STS). Keduanya membaca baris nilai yang sama. */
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
    if (gabungan) { var sdh = {}; mapelL = []; daftarK.forEach(function (n) { Pilih.mapelUntuk(n).forEach(function (m) { if (!sdh[m.kode]) { sdh[m.kode] = 1; mapelL.push(m); } }); }); }
    else mapelL = kelas ? Pilih.mapelUntuk(kelas) : [];
    var kode = mapelL.map(function (m) { return m.kode; });
    var ajarK = ajar.filter(function (a) { return daftarK.indexOf(a.kelas) >= 0 && kode.indexOf(a.mapel) >= 0; });
    var mapel = kode.indexOf(q.mapel) >= 0 ? q.mapel : kode.indexOf(st.mapel) >= 0 && (q.kelas === undefined || st.kelas === kelas) ? st.mapel : ajarK.length ? ajarK[0].mapel : kode[0] || '';
    return { per: per, admin: admin, gabungan: gabungan, kelas: kelas, mapel: mapel, kelasL: kelasL, kelasOpsi: kelasOpsi, mapelL: mapelL, payload: gabungan ? { tingkat: kelas.slice(1), mapel: mapel, tahun: per.tahun, semester: per.semester } : { kelas: kelas, mapel: mapel, tahun: per.tahun, semester: per.semester } };
  },
  muat: function (q) { var x = this.param(q); return x.kelas && x.mapel ? [[x.gabungan ? 'nilai.tingkat' : 'nilai.daftar', x.payload]] : []; },
  render: function (ctx) {
    var x = this.param(ctx.q), st = ctx.st;
    st.periode = Pilih.periodeNilai(x.per); st.kelas = x.kelas; st.mapel = x.mapel;
    var filter = '<div class="kartu" style="margin-bottom:20px"><div class="filter">' +
      (x.admin ? bidang({ nama: 'periode', label: 'Tahun Pelajaran · Semester', jenis: 'select', opsi: Pilih.opsiPeriode(st.periode) }) : '<div class="bidang"><span class="lbl">Tahun Pelajaran · Semester</span><div class="input terkunci" title="Diatur oleh admin">' + ikon('lock', 'k') + ' ' + esc(x.per.tahun + ' · ' + x.per.semester) + '</div></div>') +
      bidang({ nama: 'kelas', label: 'Kelas', jenis: 'select', opsi: x.kelasL.length ? Pilih.opsi(x.kelasOpsi, x.kelas) : '<option>Tidak ada kelas</option>' }) +
      bidang({ nama: 'mapel', label: 'Mata Pelajaran', jenis: 'select', lebar: 'span 2', opsi: x.mapelL.length ? Pilih.opsi(x.mapelL.map(function (m) { return { v: m.kode, l: m.nama }; }), x.mapel) : '<option>Tidak ada mapel</option>' }) + '</div></div>';
    var pasangFilter = function () {
      ctx.on('change', '.filter select', function (e, t) {
        var q = { periode: st.periode, kelas: st.kelas, mapel: st.mapel }; q[t.name] = t.value; if (t.name === 'kelas') q.mapel = '';
        if (t.name === 'periode') st.periode = t.value; Router.ke(id, q);
      });
    };
    if (!x.kelas || !x.mapel) {
      var hanyaXII = sts && !x.kelasL.length && Pilih.kelasNilai(x.per.tahun).length > 0;
      ctx.el.innerHTML = judulHal(JUDUL, sts ? 'Nilai ulangan harian, tugas, dan Sumatif Tengah Semester (STS/UTS)' : 'Kelola nilai tugas, ulangan harian, UTS, dan UAS siswa') + filter + '<div class="kartu">' + (hanyaXII ? kosong('Tidak ada STS untuk kelas XII', 'Kelas XII hanya memiliki raport STS di semester Ganjil. Nilai semester Genap diisi di menu SAS / UAS.', 'info') : kosong('Belum ada kelas atau mapel', Sesi.punya('admin') ? 'Tambahkan kelas, mapel, dan penugasan guru di menu Mapel, Kelas & Pengguna.' : 'Anda belum memiliki penugasan mengajar. Hubungi admin kurikulum.', 'assignment')) + '</div>';
      pasangFilter(); return;
    }
    return Q(x.gabungan ? 'nilai.tingkat' : 'nilai.daftar', x.payload).then(function (d0) {
      if (ctx.basi()) return;
      var d = d0;
      if (x.gabungan) {                                            /* gabungkan semua kelas satu tingkat jadi satu tabel */
        var ds = d0.daftar, p0 = ds[0];
        d = { gabungan: true, daftar: ds, kelas: d0.kelas, periode: d0.periode, mapel: p0 ? p0.mapel : { kode: x.mapel, nama: (x.mapelL.filter(function (m) { return m.kode === x.mapel; })[0] || {}).nama || '', kkm: 75 }, bobot: p0 ? p0.bobot : { tugas: 25, uh: 25, uts: 25, uas: 25 },
          bisaUbah: ds.some(function (z) { return z.bisaUbah; }), kunci: ds.length > 0 && ds.every(function (z) { return z.kunci; }), pengajar: [], alasan: ds.length && !ds.some(function (z) { return z.bisaUbah; }) ? 'Anda tidak mengampu mapel ini di kelas-kelas tersebut (hanya lihat).' : '',
          kolom: { tugas: Math.max.apply(null, [2].concat(ds.map(function (z) { return z.kolom.tugas; }))), uh: Math.max.apply(null, [2].concat(ds.map(function (z) { return z.kolom.uh; }))) }, baris: [] };
        ds.forEach(function (z) { z.baris.forEach(function (b) { b.kelas = z.kelas; b.dis = !z.bisaUbah; d.baris.push(b); }); });
      }
      var kunciT = d.kelas + '|' + d.mapel.kode, ekstra = st.ekstra = st.ekstra || {}; ekstra[kunciT] = ekstra[kunciT] || { tugas: 0, uh: 0 };
      var nT = sts ? 2 : Math.max(1, d.kolom.tugas + ekstra[kunciT].tugas), nU = sts ? 2 : Math.max(1, d.kolom.uh + ekstra[kunciT].uh), bobot = d.bobot, bisa = d.bisaUbah;
      var draf = {}, asli = {}, ubah = {}, salah = {};
      var sig = sts ? function (o) { return JSON.stringify([trim(o.tugas.slice(0, 2)), trim(o.uh.slice(0, 2)), o.uts === undefined ? null : o.uts]); }
        : function (o) { return JSON.stringify([trim(o.tugas), trim(o.uh), o.uts === undefined ? null : o.uts, o.uas === undefined ? null : o.uas]); };
      /* kolom terakhir: Nilai Akhir (SAS) atau rata-rata kelima nilai STS (hanya informasi) */
      var akhir = sts ? function (o) { var a = [o.uh[0], o.uh[1], o.tugas[0], o.tugas[1], o.uts].filter(function (v) { return v !== null && v !== undefined && v !== ''; }).map(Number); return { na: a.length ? Math.round(a.reduce(function (t, v) { return t + v; }, 0) / a.length) : null, lengkap: a.length === 5 }; } : function (o) { return hitungNA(o, bobot); };
      d.baris.forEach(function (b) { var o = { tugas: b.tugas.slice(), uh: b.uh.slice(), uts: b.uts, uas: b.uas, manual: b.manual }; draf[b.nisn] = o; asli[b.nisn] = sig(o); });
      var lencana = !bisa ? (d.kunci ? '<span class="lencana abu">' + ikon('lock', 'k') + 'Dikunci</span>' : '<span class="lencana abu">' + ikon('visibility', 'k') + 'Hanya lihat</span>') : '<span class="lencana hijau">' + ikon('lock_open', 'k') + 'Terbuka</span>';
      ctx.el.innerHTML = judulHal(JUDUL + ' ' + lencana, sts ? 'Ulangan harian, tugas, dan Sumatif Tengah Semester (STS/UTS) ' + esc(d.periode.semester + ' ' + d.periode.tahun) : 'Kelola nilai pengetahuan dan keterampilan siswa ' + esc(App.boot.set.NAMA_SINGKAT || ''), '<div class="kartu" style="padding:10px 16px;box-shadow:none;display:flex;gap:8px;align-items:center;color:var(--teks-2)">' + ikon('info', 'k') + ' Rentang nilai valid: <b style="color:var(--teks)">0 – 100</b></div>') + filter +
        (d.alasan ? '<div class="catatan oranye" style="margin-bottom:16px">' + ikon('info') + '<span>' + esc(d.alasan) + (d.pengajar.length ? ' Pengampu: ' + esc(d.pengajar.join(', ')) + '.' : '') + '</span></div>' : '') +
        '<div class="kartu rapat"><div class="kartu-kepala"><div><h3>Daftar Nilai Siswa · ' + esc(d.kelas) + '</h3><p>' + esc(d.mapel.nama) + ' • KKTP: ' + d.mapel.kkm + (sts ? ' • UH 1, UH 2, Tugas 1, Tugas 2, dan STS otomatis terbawa ke Input Nilai SAS' : ' • Bobot Tugas ' + bobot.tugas + '% · UH ' + bobot.uh + '% · UTS ' + bobot.uts + '% · UAS ' + bobot.uas + '%') + '</p></div>' +
        (bisa && !sts ? '<div class="baris"><button class="btn kecil" data-aksi="kolom" data-k="tugas">' + ikon('add', 'k') + ' Kolom Tugas</button><button class="btn kecil" data-aksi="kolom" data-k="uh">' + ikon('add', 'k') + ' Kolom UH</button></div>' : '') + '</div>' +
        '<div class="tabel-wadah" style="margin-top:16px;max-height:calc(100vh - 230px)"><table class="data" id="tNilai"></table></div></div>' +
        (bisa ? '<div class="bilah-aksi"><div class="info" id="infoUbah">' + ikon('check_circle', 'k') + ' Semua nilai tersimpan</div><button class="btn hantu" data-aksi="batal">Batal</button><button class="btn utama" data-aksi="simpan">' + ikon('save', 'k') + ' Simpan Nilai</button></div>' : '');
      pasangFilter();
      var tabel = $('#tNilai', ctx.el);
      var kolom = [], rakit = sts ? function () { kolom.length = 0; kolom.push(['uh', 0, 'UH 1'], ['uh', 1, 'UH 2'], ['tugas', 0, 'Tugas 1'], ['tugas', 1, 'Tugas 2'], ['uts', -1, 'STS']); } : function () { kolom.length = 0; for (var i = 0; i < nT; i++) kolom.push(['tugas', i, 'Tugas ' + (i + 1)]); for (var j = 0; j < nU; j++) kolom.push(['uh', j, 'UH ' + (j + 1)]); kolom.push(['uts', -1, 'UTS'], ['uas', -1, 'UAS']); }; rakit();
      var nilaiSel = function (o, c) { var v = c[1] < 0 ? o[c[0]] : o[c[0]][c[1]]; return v === null || v === undefined ? '' : v; };
      var urutkan = function () {                                   /* st.urut: 'az' (bawaan), 'za', atau 'no' (urutan absen) */
        var u = st.urut || 'az', cmp = u === 'no' ? function (a, b) { return (Number(a.no) || 0) - (Number(b.no) || 0); } : function (a, b) { var r = String(a.nama).localeCompare(String(b.nama), 'id', { sensitivity: 'base' }); return u === 'za' ? -r : r; };
        d.baris.sort(cmp);
      };
      var tandaUrut = function () { var u = st.urut || 'az'; return u === 'az' ? ' ▲' : u === 'za' ? ' ▼' : ''; };
      urutkan();
      var gambar = function () {
        tabel.innerHTML = '<thead><tr><th class="lekat" style="width:52px">No</th><th class="sembunyi-hp">NISN</th><th class="lekat-2" style="left:52px;min-width:190px"><button type="button" class="urut-kol" data-aksi="urutNama" title="Klik untuk mengurutkan: A–Z, Z–A, urutan absen">Nama Siswa' + tandaUrut() + '</button></th>' + (d.gabungan ? '<th>Kelas</th>' : '') + kolom.map(function (c) { return '<th class="tengah">' + c[2] + (bisa && !sts && c[1] >= 0 && (c[0] === 'tugas' ? nT : nU) > 1 ? ' <button type="button" class="btn-ikon hapus-kol" data-aksi="hapusKol" data-k="' + c[0] + '" data-i="' + c[1] + '" aria-label="Hapus kolom ' + c[2] + '" title="Hapus kolom ' + c[2] + '">' + ikon('close', 'k') + '</button>' : '') + '</th>'; }).join('') + '<th class="na">' + (sts ? 'Rata-rata' : 'Nilai Akhir') + '</th></tr></thead><tbody>' +
          d.baris.map(function (b, r) {
            var o = draf[b.nisn], h = akhir(o), kunci = !bisa || b.terbit || b.dis;
            return '<tr data-nisn="' + esc(b.nisn) + '"><td class="lekat redup">' + (r + 1) + '</td><td class="mono sembunyi-hp">' + esc(b.nisn) + '</td><td class="lekat-2 nama" style="left:52px"><b>' + esc(b.nama) + '</b>' + (b.terbit ? '<small>' + ikon('lock', 'k') + ' Raport terbit</small>' : '') + '</td>' + (d.gabungan ? '<td class="redup" style="white-space:nowrap">' + esc(b.kelas) + (b.dis ? ' ' + ikon('lock', 'k') : '') + '</td>' : '') +
              kolom.map(function (c, ci) { var kk = b.nisn + '|' + c[0] + '|' + c[1]; return '<td class="tengah" style="padding:8px 6px"><input class="sel-nilai' + (salah[kk] ? ' salah' : '') + '" inputmode="decimal" autocomplete="off" aria-label="' + esc(c[2] + ' ' + b.nama) + '" data-r="' + r + '" data-c="' + ci + '" value="' + esc(nilaiSel(o, c)) + '"' + (kunci ? ' disabled' : '') + '>' + (salah[kk] ? '<span class="pesan-sel">Nilai 0–100</span>' : '') + '</td>'; }).join('') +
              '<td class="na" data-na>' + (h.na === null ? '–' : '<span class="' + (h.na < d.mapel.kkm ? 'bawah-kkm' : '') + '">' + h.na + '</span>' + (h.lengkap ? '' : ' <small title="Belum lengkap" style="color:var(--oranye-tua)">•</small>')) + '</td></tr>';
          }).join('') + '</tbody>';
        if (!d.baris.length) tabel.innerHTML = '<tbody><tr><td>' + kosong('Belum ada siswa di kelas ini', 'Admin dapat menambahkan siswa di menu Data Siswa.', 'group') + '</td></tr></tbody>';
      };
      gambar();
      var jmlUbah = function () { return Object.keys(ubah).length; };
      var info = function () {
        var el = $('#infoUbah', ctx.el); if (!el) return; var n = jmlUbah(), ns = Object.keys(salah).length;
        el.className = 'info' + (n ? ' ubah' : ''); el.innerHTML = ns ? ikon('error', 'k') + ' <span style="color:var(--merah)">' + ns + ' nilai di luar rentang 0–100</span>' : n ? ikon('edit_note', 'k') + ' ' + n + ' siswa diubah · belum disimpan' : ikon('check_circle', 'k') + ' Semua nilai tersimpan';
      };
      Router.penjaga = function () { var n = jmlUbah(); return n ? 'Ada ' + n + ' perubahan nilai yang belum disimpan. Tinggalkan halaman ini?' : null; };
      var setSel = function (inp, teks) {
        var r = +inp.dataset.r, c = kolom[+inp.dataset.c], b = d.baris[r], o = draf[b.nisn], kk = b.nisn + '|' + c[0] + '|' + c[1], h = bacaNilai(teks);
        inp.value = teks;
        if (!h.ok) { salah[kk] = 1; inp.classList.add('salah'); if (!inp.nextElementSibling) inp.insertAdjacentHTML('afterend', '<span class="pesan-sel">Nilai 0–100</span>'); }
        else { delete salah[kk]; inp.classList.remove('salah'); if (inp.nextElementSibling) inp.nextElementSibling.remove(); if (c[1] < 0) o[c[0]] = h.v; else { while (o[c[0]].length <= c[1]) o[c[0]].push(null); o[c[0]][c[1]] = h.v; } }
        var beda = sig(o) !== asli[b.nisn];
        if (beda) ubah[b.nisn] = 1; else delete ubah[b.nisn];
        inp.classList.toggle('ubah', !!ubah[b.nisn] && h.ok);
        var hh = akhir(o), td = inp.closest('tr').querySelector('[data-na]');
        td.innerHTML = hh.na === null ? '–' : '<span class="' + (hh.na < d.mapel.kkm ? 'bawah-kkm' : '') + '">' + hh.na + '</span>' + (hh.lengkap ? '' : ' <small title="Belum lengkap" style="color:var(--oranye-tua)">•</small>');
        info();
      };
      function trim(a) { a = (a || []).map(function (v) { return v === '' || v === undefined ? null : v; }); while (a.length && a[a.length - 1] === null) a.pop(); return a; }
      ctx.on('input', '.sel-nilai', function (e, t) { setSel(t, t.value); });
      ctx.on('focus', '.sel-nilai', function (e, t) { setTimeout(function () { t.select(); }, 0); });
      ctx.on('keydown', '.sel-nilai', function (e, t) {
        var r = +t.dataset.r, c = +t.dataset.c, ke = null;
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
      ctx.aksi('hapusKol', function (e, t) {
        var k = t.dataset.k, i = +t.dataset.i, nama = (k === 'tugas' ? 'Tugas ' : 'UH ') + (i + 1), isi = d.baris.filter(function (b) { var v = draf[b.nisn][k][i]; return v !== null && v !== undefined && v !== ''; }).length;
        var kerja = function () {
          d.baris.forEach(function (b) { var o = draf[b.nisn]; if (o[k].length > i) o[k].splice(i, 1); if (sig(o) !== asli[b.nisn]) ubah[b.nisn] = 1; else delete ubah[b.nisn]; });
          Object.keys(salah).forEach(function (kk) { if (kk.indexOf('|' + k + '|') >= 0) delete salah[kk]; });
          if (k === 'tugas') nT--; else nU--; ekstra[kunciT][k]--; rakit(); gambar(); info(); toast('Kolom ' + nama + ' dihapus. Tekan Simpan Nilai untuk menyimpan.', 'info');
        };
        if (!isi) { kerja(); return; }
        konfirmasi('Hapus kolom ' + nama + '?', 'Nilai pada kolom ini (' + isi + ' siswa) akan dihapus dan kolom sesudahnya bergeser. Perubahan baru tersimpan setelah Anda menekan Simpan Nilai.', 'Hapus kolom', 'Batal', true).then(function (ok) { if (ok) kerja(); });
      });
      ctx.aksi('kolom', function (e, t) { ekstra[kunciT][t.dataset.k]++; var k = t.dataset.k; if (k === 'tugas') nT++; else nU++; rakit(); gambar(); toast('Kolom ' + (k === 'tugas' ? 'Tugas ' + nT : 'UH ' + nU) + ' ditambahkan.', 'info'); });
      ctx.aksi('batal', function () { if (!jmlUbah()) return; konfirmasi('Batalkan perubahan?', 'Semua nilai yang belum disimpan akan dikembalikan.', 'Ya, batalkan').then(function (ok) { if (ok) { Router.penjaga = null; ekstra[kunciT].tugas = Math.max(0, ekstra[kunciT].tugas); ekstra[kunciT].uh = Math.max(0, ekstra[kunciT].uh); Router.tampilkan({ diam: true }); } }); });
      ctx.aksi('simpan', function (e, btn) {
        if (Object.keys(salah).length) { toast('Perbaiki nilai yang di luar rentang 0–100.', 'galat'); var s = $('.sel-nilai.salah', tabel); if (s) s.focus(); return; }
        var daftar = Object.keys(ubah); if (!daftar.length) { toast('Tidak ada perubahan.', 'info'); return; }
        btn.classList.add('memuat');
        var susun = function (nisnL) { return nisnL.map(function (n) { var o = draf[n]; return sts ? { nisn: n, tugas: o.tugas.slice(0, 2), uh: o.uh.slice(0, 2), uts: o.uts } : { nisn: n, tugas: o.tugas, uh: o.uh, uts: o.uts, uas: o.uas }; }); };
        var kelasDari = {}; d.baris.forEach(function (b) { kelasDari[b.nisn] = b.kelas || d.kelas; });
        var grup = {}; daftar.forEach(function (n) { (grup[kelasDari[n]] = grup[kelasDari[n]] || []).push(n); });
        var kelasUrut = Object.keys(grup), total = 0, rantai = Promise.resolve();
        kelasUrut.forEach(function (kl) { rantai = rantai.then(function () { return T('nilai.simpan', { kelas: kl, mapel: d.mapel.kode, mode: sts ? 'sts' : '', baris: susun(grup[kl]) }, { sesudah: [[x.gabungan ? 'nilai.tingkat' : 'nilai.daftar', x.payload]] }).then(function (r) { total += grup[kl].length; return r; }); }); });
        rantai.then(function (r) { Router.penjaga = null; var pj = function (kk) { var m = 0; d.baris.forEach(function (b) { m = Math.max(m, trim(draf[b.nisn][kk]).length); }); return m; }; ekstra[kunciT] = { tugas: Math.max(0, nT - Math.max(2, pj('tugas'))), uh: Math.max(0, nU - Math.max(2, pj('uh'))) }; toast(x.gabungan ? 'Nilai ' + total + ' siswa di ' + kelasUrut.length + ' kelas tersimpan.' : r.pesan); Router.muatUlang(); }, function (er) { btn.classList.remove('memuat'); galatToast(er); if (x.gabungan) Router.muatUlang(); });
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
