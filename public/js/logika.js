/* SALINAN OTOMATIS dari src/logika.js · edit di sumbernya lalu jalankan: node tools/build.js */
/* =====================================================================
   Logika.gs / js/logika.js · Logika bisnis murni E-Raport SMK
   Berkas ini SAMA PERSIS di server (Apps Script) dan di mode demo
   peramban. Disalin oleh tools/build.js. Jangan mengedit salinannya.
   Hanya memakai CC.env: db, kunci, now, uuid, hmac, hashPass, rahasia,
   cache, simpanBerkas, verifikasiGoogle, b64, unb64.
   ===================================================================== */
var CC = typeof CC === 'object' && CC ? CC : {};
CC.A = CC.A || {};
CC.VERSI = '1.18.4';

/* ---------- Skema tab (header baris 1). Tab ber-akhiran _P dibuat per periode. */
CC.SKEMA = {
  Pengaturan: ['kunci', 'nilai', 'keterangan'],
  Pengguna: ['id', 'username', 'email', 'nama', 'nip', 'peran', 'aktif', 'dibuat'],
  Kelas: ['id', 'tahun', 'nama', 'tingkat', 'jurusan', 'wali', 'kunci', 'kunciSts'],   /* kunci = input nilai SAS, kunciSts = input nilai STS */
  Penugasan: ['id', 'tahun', 'guru', 'mapel', 'kelas'],
  Siswa: ['id', 'no', 'nis', 'nisn', 'nama', 'jk', 'jurusan', 'kelas', 'tahun', 'aktif'],
  Mapel: ['id', 'kode', 'nama', 'singkat', 'kelompok', 'jurusan', 'tingkat', 'urut', 'kkm', 'raport', 'induk'],   /* raport: '' = STS & SAS, 'STS' = STS saja, 'SAS' = SAS saja · induk = judul kelompok di raport STS */
  CapaianPembelajaran: ['id', 'mapel', 'tingkat', 'tahun', 'semester', 'fase', 'deskripsi', 'diubah', 'oleh'],
  Agenda: ['id', 'tanggal', 'jam', 'judul', 'tempat', 'untuk'],
  Nilai_P: ['id', 'nisn', 'mapel', 'kelas', 'semester', 'tugas', 'uh', 'uts', 'uas', 'manual', 'na', 'guru', 'diubah'],
  Raport_P: ['id', 'nisn', 'kelas', 'semester', 'sakit', 'izin', 'alpa', 'ekskul', 'prestasi', 'catatan', 'keputusan', 'status', 'terbit', 'oleh', 'pdf', 'diubah'],
  STS_P: ['id', 'nisn', 'kelas', 'semester', 'sakit', 'izin', 'alpa', 'oleh', 'diubah', 'ekskul'],
  Atur_P: ['id', 'mapel', 'kelas', 'bobotTugas', 'bobotUh', 'bobotSts', 'bobotSas', 'stsTugas', 'stsUh', 'oleh', 'diubah'],
  Absen_P: ['id', 'mapel', 'kelas', 'tanggal', 'materi', 'hadir', 'guru', 'dibuat', 'diubah', 'grup'],   /* absensi mapel per pertemuan, satu tab per semester */
  Transkrip: ['id', 'nisn', 'tempatLahir', 'tanggalLahir', 'noIjazah', 'noTranskrip', 's1', 's2', 's3', 's4', 's5', 's6', 'oleh', 'diubah'],   /* transkrip nilai kelas XII: 1 baris per siswa (id = NISN), s1..s6 = JSON nilai semester */
  Log_M: ['id', 'waktu', 'user', 'nama', 'aksi', 'detail']
};
CC.TEKS_KOLOM = { Siswa: ['id', 'nis', 'nisn'], Pengguna: ['nip'], Mapel: ['kode'], Nilai_P: ['nisn', 'tugas', 'uh'], Raport_P: ['id', 'nisn'], STS_P: ['id', 'nisn'], Atur_P: ['id', 'mapel', 'kelas'], Absen_P: ['id', 'mapel', 'kelas', 'tanggal', 'hadir', 'grup'], Transkrip: ['id', 'nisn', 'tanggalLahir', 'noIjazah', 'noTranskrip'] };

/* ---------- Pengaturan bawaan (kelas C: boleh di sheet Pengaturan) */
CC.DEFAULT = {
  NAMA_YAYASAN: 'YAYASAN PEMBINAAN DAN PENDIDIKAN GENERASI INDONESIA',
  NAMA_SEKOLAH: 'SMK MEDIA INFORMATIKA DASANA INDAH',
  NAMA_SINGKAT: 'SMK Media Informatika',
  NPSN: '',
  ALAMAT: 'Perum Dasana Indah Blok UF. 3 , Kel Bojong Nangka, Kec. Kelapa Dua, Kab. Tangerang',
  TELP: '021. 54211832', WEBSITE: 'smk_midi@yahoo.com', EMAIL_SEKOLAH: '',
  KOTA_TTD: 'Kab. Tangerang',
  KEPSEK: 'Nama Kepala Sekolah, M.Pd.', NIP_KEPSEK: '-',
  TAHUN_AKTIF: '2026/2027', SEMESTER_AKTIF: 'Ganjil', TAHUN_DAFTAR: '',
  BOBOT_TUGAS: '25', BOBOT_UH: '25', BOBOT_UTS: '25', BOBOT_UAS: '25',
  KKM: '75', TGL_RAPORT: '', BATAS_INPUT: '',
  JUDUL_RAPORT: 'HASIL EVALUASI BELAJAR', SUBJUDUL_RAPORT: 'PENILAIAN SUMATIF AKHIR SEMESTER',
  JURUSAN_DAFTAR: 'AKL=Akuntansi dan Keuangan Lembaga; DKV=Desain Komunikasi Visual; TKJ=Teknik Komputer dan Jaringan',
  EKSKUL_DAFTAR: 'Pramuka, Paskibra, PMR, Rohis, Futsal, English Club',
  KERTAS: 'LEGAL', LOGO_KIRI: '', LOGO_KANAN: '', WATERMARK: '', TAMPIL_PERINGKAT: 'off', HARI_EFEKTIF: '110',
  /* sampul (cover) raport, ukuran F4 */
  LOGO_SAMPUL: '', SAMPUL_SEKOLAH: 'SMK MEDIA INFORMATIKA', SAMPUL_NPSN: '20614573',
  SAMPUL_ALAMAT: 'Perum Dasana Indah Blok UF.III, Kel. Bojong Nangka\nKecamatan Kelapa Dua, Kab. Tangerang\nProvinsi Banten 15820',
  SAMPUL_KEMENTERIAN: 'KEMENTERIAN PENDIDIKAN, KEBUDAYAAN, RISET, DAN TEKNOLOGI\nREPUBLIK INDONESIA',
  SAMPUL_KEAHLIAN: '',
  /* raport STS / UTS (Sumatif Tengah Semester) */
  STS_JUDUL: 'HASIL EVALUASI BELAJAR', STS_SUBJUDUL: 'PENILAIAN SUMATIF TENGAH SEMESTER',
  STS_ALAMAT: 'Perum. Dasana Indah Blok UF III Telp. 021-54211832, Fax 021-54211696',
  TGL_RAPORT_STS: '', HARI_EFEKTIF_STS: '55', STS_KERTAS: 'A4',
  /* transkrip nilai kelas XII (kertas F4 215 x 330 mm). TR_BOBOT = bobot semester 1..6, TR_NOMOR = satu nomor untuk semua siswa ({tahun} = tahun lulus) */
  TR_BOBOT: '1|1|1|1|1|1', TR_NOMOR: '400.3.8.1/322-01/SMKMI/VI/{tahun}', TR_TGL_LULUS: '', TR_TGL_CETAK: '', TR_KOTA: 'Tangerang', TR_SATUAN: 'SMKS MEDIA INFORMATIKA',
  TR_KOP: 'YAYASAN PEMBINAAN DAN PENDIDIKAN GENERASI INDONESIA\nSEKOLAH MENENGAH KEJURUAN MEDIA INFORMATIKA\n( SMKS MEDIA INFORMATIKA )',
  TR_ALAMAT: 'Perumahan Dasana Indah Blok UF III, Bojong Nangka, Kecamatan Kelapa Dua - Tangerang 15820\nTelp / Fax : (021) 54211832 / (021) 54211696  Email : smk_midi@yahoo.com',
  TR_LOGO: ''   /* logo kop transkrip (JPEG data URL); kosong = memakai Logo kiri raport */
};
CC.SET_PUBLIK = ['NAMA_YAYASAN', 'NAMA_SEKOLAH', 'NAMA_SINGKAT', 'TAHUN_AKTIF', 'SEMESTER_AKTIF', 'KKM', 'BATAS_INPUT',
  'BOBOT_TUGAS', 'BOBOT_UH', 'BOBOT_UTS', 'BOBOT_UAS', 'JURUSAN_DAFTAR', 'EKSKUL_DAFTAR', 'KERTAS', 'TGL_RAPORT', 'TAMPIL_PERINGKAT', 'HARI_EFEKTIF', 'HARI_EFEKTIF_STS', 'TGL_RAPORT_STS'];
CC.SET_BESAR = ['LOGO_KIRI', 'LOGO_KANAN', 'WATERMARK', 'LOGO_SAMPUL', 'TR_LOGO'];
CC.SESI_JAM = 24;
CC.PERAN = { guru: 'Guru Mapel', wali: 'Wali Kelas', admin: 'Admin' };

/* =====================================================================
   UTILITAS
   ===================================================================== */
CC._m = {};                                              // memo per permintaan
CC.galat = function (code, message, fields) { var e = new Error(message); e.code = code; if (fields) e.fields = fields; return e; };
CC.str = function (v) { return v === null || v === undefined ? '' : String(v).trim(); };
CC.num = function (v) { if (v === null || v === undefined || v === '') return null; var n = Number(String(v).replace(',', '.')); return isNaN(n) ? null : n; };
CC.daftar = function (v) { return CC.str(v).split(/[,;|]/).map(function (x) { return x.trim(); }).filter(Boolean); };
CC.norm = function (v) { return CC.str(v).toLowerCase().replace(/[^a-z0-9]/g, ''); };
CC.benar = function (v) { var s = CC.str(v).toLowerCase(); return s === 'true' || s === 'ya' || s === 'y' || s === '1' || s === 'aktif' || s === 'on'; };
CC.bulat2 = function (n) { return Math.round(n * 100) / 100; };
CC.rata = function (arr) { var a = (arr || []).filter(function (x) { return x !== null && x !== undefined && !isNaN(x); }); return a.length ? a.reduce(function (s, x) { return s + x; }, 0) / a.length : null; };
CC.urutNama = function (a, b) { var na = CC.num(a.no), nb = CC.num(b.no); if (na !== null && nb !== null && na !== nb) return na - nb; return CC.str(a.nama).localeCompare(CC.str(b.nama)); };
CC.sekarang = function () { return CC.env.now(); };
CC.isoTgl = function (d) { d = d || CC.sekarang(); var p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
CC.isoWaktu = function (d) { d = d || CC.sekarang(); var p = function (n) { return (n < 10 ? '0' : '') + n; }; return CC.isoTgl(d) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()); };
CC.wajib = function (p, kunci) { var f = {}; kunci.forEach(function (k) { if (!CC.str(p[k])) f[k] = 'Wajib diisi.'; }); if (Object.keys(f).length) throw CC.galat('VALIDATION', 'Lengkapi isian yang wajib.', f); };
CC.idPendek = function () { return CC.env.uuid().replace(/-/g, '').slice(0, 10); };
CC.json = function (v, def) { if (!v) return def; if (typeof v === 'object') return v; try { return JSON.parse(v); } catch (e) { return def; } };

/* ---------- akses tabel aman */
CC.db = function () { return CC.env.db; };
CC.rows = function (t) { return CC.env.db.ada(t) ? CC.env.db.all(t) : []; };
CC.pastikan = function (t, skema) { CC.env.db.pastikan(t, CC.SKEMA[skema || t], CC.TEKS_KOLOM[skema || t] || []); };
CC.upsert = function (t, id, data) {               // dipakai di dalam kunci
  var ada = CC.env.db.get(t, id);
  if (ada) { CC.env.db.update(t, id, data); return 'ubah'; }
  var r = Object.assign({ id: id }, data); CC.env.db.insert(t, [r]); return 'tambah';
};

/* ---------- pengaturan & periode */
CC.set = function () {
  if (CC._m.set) return CC._m.set;
  var s = Object.assign({}, CC.DEFAULT);
  CC.rows('Pengaturan').forEach(function (r) { if (r.kunci) s[r.kunci] = CC.str(r.nilai); });
  CC._m.set = s; return s;
};
CC.bobot = function () { var s = CC.set(); return { tugas: CC.num(s.BOBOT_TUGAS) || 0, uh: CC.num(s.BOBOT_UH) || 0, uts: CC.num(s.BOBOT_UTS) || 0, uas: CC.num(s.BOBOT_UAS) || 0 }; };
CC.periodeAktif = function () { var s = CC.set(); return { tahun: s.TAHUN_AKTIF, semester: s.SEMESTER_AKTIF }; };
CC.periode = function (p) {
  var a = CC.periodeAktif(), t = CC.str(p && p.tahun) || a.tahun, sm = CC.str(p && p.semester) || a.semester;
  if (!/^\d{4}\/\d{4}$/.test(t)) throw CC.galat('VALIDATION', 'Tahun pelajaran harus berformat 2026/2027.');
  if (sm !== 'Ganjil' && sm !== 'Genap') throw CC.galat('VALIDATION', 'Semester harus Ganjil atau Genap.');
  return { tahun: t, semester: sm, aktif: t === a.tahun && sm === a.semester, kode: t.replace('/', '-') + '_' + sm };
};
CC.tabNilai = function (per) { return 'Nilai_' + per.kode; };
CC.tabRaport = function (per) { return 'Raport_' + per.kode; };
CC.tabSts = function (per) { return 'STS_' + per.kode; };
CC.tabAtur = function (per) { return 'Atur_' + per.kode; };
CC.tabLog = function (d) { d = d || CC.sekarang(); return 'Log_' + CC.isoTgl(d).slice(0, 7); };
/* Semua tahun pelajaran yang dikenal: aktif + yang ditambahkan admin + yang sudah punya kelas/nilai. */
CC.daftarTahun = function () {
  var seen = {}, out = [], ok = /^\d{4}\/\d{4}$/;
  var tambah = function (t) { t = CC.str(t); if (ok.test(t) && !seen[t]) { seen[t] = 1; out.push(t); } };
  var st = CC.set(); tambah(st.TAHUN_AKTIF); CC.str(st.TAHUN_DAFTAR).split(',').forEach(tambah);
  CC.rows('Kelas').forEach(function (k) { tambah(k.tahun); });
  CC.env.db.tabs().forEach(function (n) { var m = n.match(/^(?:Nilai|Raport)_(\d{4})-(\d{4})_/); if (m) tambah(m[1] + '/' + m[2]); });
  return out.sort().reverse();
};
CC.daftarPeriode = function () {
  var a = CC.periodeAktif(), seen = {}, out = [];
  var tambah = function (t, s) { var k = t + '|' + s; if (!seen[k]) { seen[k] = 1; out.push({ tahun: t, semester: s }); } };
  tambah(a.tahun, a.semester);
  CC.daftarTahun().forEach(function (t) { tambah(t, 'Ganjil'); tambah(t, 'Genap'); });
  CC.env.db.tabs().forEach(function (n) { var m = n.match(/^(?:Nilai|Raport)_(\d{4})-(\d{4})_(Ganjil|Genap)$/); if (m) tambah(m[1] + '/' + m[2], m[3]); });
  return out.sort(function (x, y) { return (y.tahun + (y.semester === 'Genap' ? 2 : 1)).localeCompare(x.tahun + (x.semester === 'Genap' ? 2 : 1)); });
};
CC.TINGKAT = ['X', 'XI', 'XII'];
CC.semesterAbs = function (tingkat, smt) { var i = CC.TINGKAT.indexOf(tingkat); return i < 0 ? '' : i * 2 + (smt === 'Genap' ? 2 : 1); };
CC.fase = function (tingkat) { return tingkat === 'X' ? 'E' : 'F'; };
CC.jurusanMap = function () { var m = {}; CC.set().JURUSAN_DAFTAR.split(';').forEach(function (x) { var p = x.split('='); if (p[0] && p[0].trim()) m[p[0].trim()] = (p[1] || p[0]).trim(); }); return m; };

/* ---------- data induk */
CC.kelasTahun = function (tahun) {
  var k = 'kelas_' + tahun; if (CC._m[k]) return CC._m[k];
  var urutT = function (t) { return CC.TINGKAT.indexOf(t); };
  var pm = CC.jurusanMap();
  CC._m[k] = CC.rows('Kelas').filter(function (r) { return r.tahun === tahun; })
    .map(function (r) { var j = CC.jurusanKelas(r, pm); return j === r.jurusan ? r : Object.assign({}, r, { jurusan: j, jurusanAsli: r.jurusan }); })
    .sort(function (a, b) { return urutT(a.tingkat) - urutT(b.tingkat) || CC.str(a.jurusan).localeCompare(CC.str(b.jurusan)) || CC.str(a.nama).localeCompare(CC.str(b.nama), 'id', { numeric: true }); });
  return CC._m[k];
};
CC.kelas = function (tahun, nama) {
  var k = CC.kelasTahun(tahun).filter(function (r) { return r.nama === nama; })[0];
  if (!k) throw CC.galat('NOT_FOUND', 'Kelas "' + nama + '" tidak ditemukan pada tahun ' + tahun + '.');
  return k;
};
CC.semuaMapel = function () {
  if (CC._m.mapel) return CC._m.mapel;
  CC._m.mapel = CC.rows('Mapel').slice().sort(function (a, b) {
    var ka = CC.str(a.kelompok).toLowerCase() === 'umum' ? 0 : 1, kb = CC.str(b.kelompok).toLowerCase() === 'umum' ? 0 : 1;
    return ka - kb || (CC.num(a.urut) || 99) - (CC.num(b.urut) || 99) || CC.str(a.nama).localeCompare(CC.str(b.nama));
  });
  return CC._m.mapel;
};
CC.mapelByKode = function (kode) { return CC.semuaMapel().filter(function (m) { return m.kode === kode; })[0] || null; };
/* ---------- mapel per raport: kolom Mapel.raport menentukan mapel tampil di raport STS, SAS, atau keduanya.
   Kosong (bawaan, termasuk data lama) = keduanya, jadi raport SAS yang sudah benar tidak berubah. */
CC.normRaport = function (v) {
  var s = CC.str(v).toUpperCase(), sts = /STS|UTS|PTS|TENGAH/.test(s), sas = /SAS|UAS|PAS|AKHIR/.test(s);
  return sts && !sas ? 'STS' : sas && !sts ? 'SAS' : '';
};
CC.raportMapel = function (m) { var r = CC.str(m && m.raport).toUpperCase(); return r === 'STS' || r === 'SAS' ? r : ''; };
CC.diSts = function (m) { return CC.raportMapel(m) !== 'SAS'; };
CC.diSas = function (m) { return CC.raportMapel(m) !== 'STS'; };
CC.cocokJenis = function (m, jenis) { return jenis === 'sts' ? CC.diSts(m) : jenis === 'sas' ? CC.diSas(m) : true; };
CC.berlakuKelas = function (m, kls) {
  var j = CC.daftar(m.jurusan), t = CC.daftar(m.tingkat);
  var jOk = !j.length || j.indexOf('Semua') >= 0 || (j.indexOf(kls.jurusan) >= 0 || (kls.jurusanAsli && j.indexOf(kls.jurusanAsli) >= 0));
  return jOk && (!t.length || t.indexOf(kls.tingkat) >= 0);
};
/* jenis: 'sts' = mapel raport STS, 'sas' = mapel raport SAS, kosong = semua mapel kelas itu */
CC.mapelUntukKelas = function (kls, jenis) {
  return CC.semuaMapel().filter(function (m) { return CC.berlakuKelas(m, kls) && CC.cocokJenis(m, jenis); });
};
/* STS dipakai untuk mapel ini di kelas ini? (XII Genap tidak ada STS; mapel "SAS saja" tidak punya STS,
   kecuali mapel induk yang nilai STS-nya rata-rata sub mapel STS, lihat CC.sumberRangkum) */
CC.adaStsMapel = function (per, kode, kls) { var m = CC.mapelByKode(kode); return CC.adaSts(kls.tingkat, per.semester) && (CC.diSts(m) || CC.sumberRangkum(m, kls, per).length > 0); };
CC.alasanJenis = function (m, sts) {
  return sts ? m.nama + ' hanya dinilai di raport SAS. Buka menu SAS / UAS > Input Nilai.' : m.nama + ' hanya dinilai di raport STS. Buka menu STS / UTS > Input Nilai.';
};
/* ---------- mapel induk (rangkuman): mapel "SAS saja" yang di raport STS dipecah menjadi sub mapel "STS saja" dengan judul kelompok sama.
   Contoh X AK: Dasar-dasar Program Keahlian Akuntansi (SAS) = rata-rata Ekonomi Bisnis, Administrasi Umum, Etika Profesi, Akuntansi Dasar,
   dan Perbankan Dasar. Tugas ke-i, UH ke-i, dan STS-nya = rata-rata sub mapel (dibulatkan); jumlah kolomnya ikut kolom STS sub mapel.
   Guru mapel induk cukup mengisi SAS. Sub mapel yang juga ada di raport SAS (Koding dan Kecerdasan Artifisial, PKK) tidak dihitung. */
CC.indukDariNama = function (m) {
  var n = CC.norm(m && m.nama), s = CC.norm(m && m.singkat);
  if (n.indexOf('dasardasar') === 0 || s === 'ddpk') return 'Dasar-dasar Program Keahlian';
  if (n.indexOf('konsentrasikeahlian') === 0 || s === 'kk') return 'Konsentrasi Keahlian';
  return '';
};
CC.indukRangkum = function (m) { return !m || CC.raportMapel(m) !== 'SAS' ? '' : CC.str(m.induk).replace(/\s+/g, ' ').trim() || CC.indukDariNama(m); };
CC.sumberRangkum = function (m, kls, per) {
  var k = CC.norm(CC.indukRangkum(m)); if (!k || !kls || (per && !CC.adaSts(kls.tingkat, per.semester))) return [];
  return CC.mapelUntukKelas(kls, 'sts').filter(function (x) { return x.kode !== m.kode && CC.raportMapel(x) === 'STS' && CC.norm(x.induk) === k; });
};
CC.kolomRangkum = function (per, src, kls) {
  var o = { tugas: 1, uh: 1, per: {} };
  src.forEach(function (x) { var k = CC.stsKolom(per, x.kode, kls.nama); o.per[x.kode] = k; o.tugas = Math.max(o.tugas, k.tugas); o.uh = Math.max(o.uh, k.uh); });
  o.tugas = Math.min(o.tugas, CC.STS_MAKS); o.uh = Math.min(o.uh, CC.STS_MAKS);
  return o;
};
CC.nilaiRangkum = function (idx, nisn, src, kol) {
  var rt = function (a) { a = a.filter(function (x) { return x !== null && x !== undefined; }); return a.length ? Math.round(a.reduce(function (t, x) { return t + x; }, 0) / a.length) : null; };
  var ambil = function (f, i) { return src.map(function (x) { var r = idx[nisn + '|' + x.kode], b = kol.per[x.kode]; if (!r || (b && i >= b[f])) return null; var v = CC.pecah(r[f])[i]; return v === undefined ? null : v; }); };
  var tg = [], uh = [], i;
  for (i = 0; i < kol.tugas; i++) tg.push(rt(ambil('tugas', i)));
  for (i = 0; i < kol.uh; i++) uh.push(rt(ambil('uh', i)));
  return { tugas: tg, uh: uh, uts: rt(src.map(function (x) { var r = idx[nisn + '|' + x.kode]; return r ? CC.num(r.uts) : null; })) };
};
/* Kolom Tugas/UH tambahan dari guru mapel induk (sesudah kolom rata-rata). sk = jumlah kolom rata-rata saat baris itu terakhir
   disusun (Atur_ stsTugas/stsUh mapel induk); belum pernah dicatat = belum ada kolom tambahan. */
CC.ekstraRangkum = function (r, sk) {
  if (!r || !sk || !sk.ada) return { tugas: [], uh: [] };
  return { tugas: CC.pecah(r.tugas).slice(sk.tugas), uh: CC.pecah(r.uh).slice(sk.uh) };
};
/* idx: 'nisn|mapel' -> baris tab Nilai. Baris mapel induk siswa kelas ini diganti salinan berisi rata-rata sub mapel,
   diikuti kolom tambahan guru (nilai SAS tetap milik guru). */
CC.timpaRangkum = function (idx, m, kls, per) {
  var src = CC.sumberRangkum(m, kls, per); if (!src.length) return null;
  var kol = CC.kolomRangkum(per, src, kls), skU = CC.stsKolom(per, m.kode, kls.nama);
  CC.anggota(kls, per).forEach(function (s) {
    var k = s.nisn + '|' + m.kode, h = CC.nilaiRangkum(idx, s.nisn, src, kol), ex = CC.ekstraRangkum(idx[k], skU);
    idx[k] = Object.assign({}, idx[k] || { nisn: s.nisn, mapel: m.kode, kelas: kls.nama }, { tugas: CC.gabung(h.tugas.concat(ex.tugas)), uh: CC.gabung(h.uh.concat(ex.uh)), uts: h.uts === null ? '' : h.uts });
  });
  return { sumber: src, kolom: kol };
};
/* Mapel induk yang memakai sub mapel ini di kelas tersebut (petunjuk di Input Nilai STS). */
CC.rangkumUntuk = function (kode, kls, per) {
  return CC.mapelUntukKelas(kls, 'sas').filter(function (u) { return CC.sumberRangkum(u, kls, per).some(function (x) { return x.kode === kode; }); });
};
/* Tulis ulang baris mapel induk satu kelas (di dalam kunci): Tugas/UH ke-1..n dan STS = rata-rata sub mapel, kolom tambahan guru
   tetap di belakangnya walau jumlah kolom STS sub mapel berubah. ganti = { nisn: { tugas, uh (kolom tambahan saja), uas } } dari
   guru mapel induk; tanpa ganti = hanya menyegarkan salinan rata-rata (setelah nilai sub mapel STS disimpan). */
CC.tulisRangkum = function (per, kls, u, t, ganti, meta) {
  var src = CC.sumberRangkum(u, kls, per); if (!src.length) return 0;
  var kol = CC.kolomRangkum(per, src, kls), skL = CC.stsKolom(per, u.kode, kls.nama), bobot = CC.bobotUntuk(per, u.kode, kls), idx = {}, n = 0, adaEkstra = false;
  var smt = CC.semesterAbs(kls.tingkat, per.semester), teks = function (v) { return v === undefined || v === null ? '' : String(v); };
  CC.rows(t).forEach(function (r) { idx[r.nisn + '|' + r.mapel] = r; });
  CC.anggota(kls, per).forEach(function (s) {
    var own = idx[s.nisn + '|' + u.kode], g = ganti && ganti[s.nisn];
    if (!own && !g) return;
    var ex = g ? { tugas: g.tugas || [], uh: g.uh || [] } : CC.ekstraRangkum(own, skL), h = CC.nilaiRangkum(idx, s.nisn, src, kol);
    var tg = h.tugas.concat(ex.tugas), uh = h.uh.concat(ex.uh);
    if (tg.length > CC.KOLOM_MAKS || uh.length > CC.KOLOM_MAKS) throw CC.galat('VALIDATION', 'Kolom penuh: jumlah kolom UH atau Tugas maksimal ' + CC.KOLOM_MAKS + '. Hapus kolom tambahan yang tidak dipakai.');
    if (CC.gabung(ex.tugas) || CC.gabung(ex.uh)) adaEkstra = true;
    var o = { tugas: CC.gabung(tg), uh: CC.gabung(uh), uts: h.uts === null ? '' : h.uts };
    if (g) Object.assign(o, { nisn: s.nisn, mapel: u.kode, kelas: kls.nama, semester: smt, uas: g.uas === null || g.uas === undefined ? '' : g.uas }, meta || {});
    var na = CC.hitungNA(Object.assign({}, own || {}, o), bobot).na; o.na = na === null ? '' : na;
    if (g || ['tugas', 'uh', 'uts', 'na'].some(function (f) { return teks(own[f]) !== teks(o[f]); })) { CC.upsert(t, s.nisn + '|' + u.kode, o); if (g) n++; }
  });
  if ((adaEkstra || skL.ada) && (!skL.ada || skL.tugas !== kol.tugas || skL.uh !== kol.uh)) {
    var ta = CC.tabAtur(per); CC.pastikan(ta, 'Atur_P');
    CC.upsert(ta, u.kode + '|' + kls.nama, { mapel: u.kode, kelas: kls.nama, stsTugas: kol.tugas, stsUh: kol.uh, diubah: CC.isoWaktu() });
    delete CC._m['atur|' + per.kode];
  }
  return n;
};
/* Setelah nilai sub mapel STS disimpan: salinan rata-rata di baris mapel induk ikut diperbarui, agar isi Google Sheets sama dengan aplikasi. */
CC.segarkanRangkum = function (per, kls, kode, t) {
  var n = 0; CC.rangkumUntuk(kode, kls, per).forEach(function (u) { n += CC.tulisRangkum(per, kls, u, t, null); }); return n;
};
CC.pengguna = function (id) { return CC.env.db.ada('Pengguna') ? CC.env.db.get('Pengguna', id) : null; };
CC.namaPengguna = function (id) { if (id === 'darurat') return 'Akses Darurat'; var u = CC.pengguna(id); return u ? u.nama : ''; };
/* Penugasan satu tahun, hanya untuk kelas yang masih ada. Kelas yang sudah dihapus admin bisa meninggalkan baris
   penugasan yatim (mis. 10 TKJ); baris itu diabaikan agar tidak muncul di pilihan kelas guru. */
CC.penugasan = function (tahun) {
  var k = 'pen_' + tahun; if (CC._m[k]) return CC._m[k];
  var ada = {}; CC.kelasTahun(tahun).forEach(function (x) { ada[x.nama] = 1; });
  return (CC._m[k] = CC.rows('Penugasan').filter(function (r) { return r.tahun === tahun && ada[r.kelas]; }));
};
CC.anggota = function (kls, per) {
  var siswa = CC.rows('Siswa');
  if (per.aktif) return siswa.filter(function (s) { return s.kelas === kls.nama && CC.benar(s.aktif === '' ? 'ya' : s.aktif); }).sort(CC.urutNama);
  var nisn = {};
  CC.rows(CC.tabNilai(per)).concat(CC.rows(CC.tabRaport(per))).forEach(function (r) { if (r.kelas === kls.nama) nisn[r.nisn] = 1; });
  return siswa.filter(function (s) { return nisn[s.nisn]; }).sort(CC.urutNama);
};

/* ---------- hak akses */
CC.punya = function (u, peran) { return u.peran.indexOf(peran) >= 0; };
CC.waliDari = function (u, tahun) { return CC.kelasTahun(tahun).filter(function (k) { return k.wali === u.id; }).map(function (k) { return k.nama; }); };
CC.mengajar = function (u, tahun) { return CC.penugasan(tahun).filter(function (p) { return p.guru === u.id; }); };
CC.bolehKelas = function (u, nama, per, untukNilai) {
  if (CC.punya(u, 'admin')) return true;
  if (CC.waliDari(u, per.tahun).indexOf(nama) >= 0) return true;
  if (untukNilai && CC.mengajar(u, per.tahun).some(function (p) { return p.kelas === nama; })) return true;
  throw CC.galat('FORBIDDEN', 'Anda tidak memiliki akses ke kelas ' + nama + '.');
};
CC.wajibWali = function (u, nama, per) {
  if (CC.waliDari(u, per.tahun).indexOf(nama) < 0) throw CC.galat('FORBIDDEN', 'Hanya wali kelas ' + nama + ' yang dapat mengubah data ini.');
};

/* ---------- nilai akhir */
CC.pecah = function (s) { return CC.str(s) === '' ? [] : CC.str(s).split('|').map(function (x) { return CC.num(x); }); };
CC.gabung = function (arr) { var a = (arr || []).map(function (x) { var n = CC.num(x); return n === null ? '' : n; }); while (a.length && a[a.length - 1] === '') a.pop(); return a.join('|'); };
CC.hitungNA = function (r, bobot) {
  var komp = [[CC.rata(CC.pecah(r.tugas)), bobot.tugas], [CC.rata(CC.pecah(r.uh)), bobot.uh], [CC.num(r.uts), bobot.uts], [CC.num(r.uas), bobot.uas]];
  var s = 0, w = 0, ada = 0, perlu = 0;
  komp.forEach(function (k) { if (k[1] > 0) { perlu++; if (k[0] !== null) { s += k[0] * k[1]; w += k[1]; ada++; } } });
  if (!ada && CC.num(r.manual) !== null) return { na: Math.round(CC.num(r.manual)), lengkap: true, manual: true };
  return { na: w ? Math.round(s / w) : null, lengkap: perlu > 0 && ada === perlu };
};
CC.predikat = function (na, kkm) { if (na === null) return ''; if (na >= 90) return 'A'; if (na >= 80) return 'B'; if (na >= kkm) return 'C'; return 'D'; };
/* Kalimat capaian di raport: deskripsi guru apa adanya; awalan "Peserta didik"/"Siswa" diganti nama siswa yang dicetak. */
CC.kalimatCP = function (na, kkm, desk, nama) {
  desk = CC.str(desk); nama = CC.str(nama); if (!desk) return desk;
  var awal = /^(peserta didik|siswa)\b\s*/i;
  return nama && awal.test(desk) ? (nama + ' ' + desk.replace(awal, '')).trim() : desk;
};
/* ---------- pengaturan nilai per mapel & kelas (tab Atur_<periode>)
   bobot*: persentase dari guru mapel (kosong = bobot bawaan sekolah). sts*: jumlah kolom UH/Tugas milik STS. */
CC.STS_KOLOM = 2; CC.STS_MAKS = 6; CC.KOLOM_MAKS = 12;
CC.aturPeta = function (per) {
  var k = 'atur|' + per.kode; if (CC._m[k]) return CC._m[k];
  var m = {}; CC.rows(CC.tabAtur(per)).forEach(function (r) { m[r.mapel + '|' + r.kelas] = r; });
  return (CC._m[k] = m);
};
/* Bobot satu mapel di satu kelas. Kelas tanpa STS (XII Genap): bobot STS tidak dipakai, nilai akhir dihitung dari komponen lain. */
CC.bobotUntuk = function (per, mapel, kls) {
  var r = CC.aturPeta(per)[mapel + '|' + kls.nama], sendiri = !!(r && CC.str(r.bobotTugas) !== '');
  var b = sendiri ? { tugas: CC.num(r.bobotTugas) || 0, uh: CC.num(r.bobotUh) || 0, uts: CC.num(r.bobotSts) || 0, uas: CC.num(r.bobotSas) || 0 } : CC.bobot();
  b.sendiri = sendiri;
  if (!CC.adaStsMapel(per, mapel, kls)) { b.uts = 0; b.tanpaSts = true; if (CC.adaSts(kls.tingkat, per.semester)) b.sasSaja = true; }
  return b;
};
/* Jumlah kolom UH/Tugas STS. ada=false: guru belum pernah menyimpan nilai STS untuk mapel-kelas ini. */
CC.stsKolom = function (per, mapel, kelasNama) {
  var r = CC.aturPeta(per)[mapel + '|' + kelasNama];
  if (r && CC.str(r.stsTugas) !== '') return { tugas: CC.num(r.stsTugas) || 0, uh: CC.num(r.stsUh) || 0, ada: true };
  return { tugas: CC.STS_KOLOM, uh: CC.STS_KOLOM, ada: false };
};
/* Kolom yang terkunci di Input Nilai SAS karena berasal dari STS: UH/Tugas ke-1..n milik STS (bawaan 2 dan 2 sebelum STS disimpan).
   Mapel induk: semua kolom rata-rata sub mapel. */
CC.kunciSts = function (per, mapel, kls, rows) {
  if (!CC.adaStsMapel(per, mapel, kls)) return { tugas: 0, uh: 0 };
  var src = CC.sumberRangkum(CC.mapelByKode(mapel), kls, per);
  if (src.length) { var kr = CC.kolomRangkum(per, src, kls); return { tugas: kr.tugas, uh: kr.uh, rangkum: true }; }
  var sk = CC.stsKolom(per, mapel, kls.nama);
  return { tugas: sk.tugas, uh: sk.uh };            /* v1.15: terkunci sejak awal, walau nilai STS belum diisi */
};
CC.peringkatSeri = function (list, kunci) {         // peringkat sama untuk nilai sama (1,2,2,4)
  var urut = list.filter(function (x) { return x[kunci] !== null; }).sort(function (a, b) { return b[kunci] - a[kunci]; });
  urut.forEach(function (x, i) { x.peringkat = i > 0 && CC.bulat2(urut[i - 1][kunci]) === CC.bulat2(x[kunci]) ? urut[i - 1].peringkat : i + 1; });
  list.forEach(function (x) { if (x[kunci] === null) x.peringkat = null; });
  return list;
};

/* ---------- log aktivitas (dalam kunci) */
CC.catat = function (ctx, aksi, detail) {
  var t = CC.tabLog(); CC.pastikan(t, 'Log_M');
  CC.env.db.insert(t, [{ id: CC.idPendek(), waktu: CC.isoWaktu(), user: ctx.u ? ctx.u.id : '', nama: ctx.u ? ctx.u.nama : '', aksi: aksi, detail: CC.str(detail).slice(0, 300) }]);
};

/* =====================================================================
   SESI & AUTENTIKASI (token HMAC tanpa penyimpanan)
   ===================================================================== */
CC.buatToken = function (u) {
  var now = CC.sekarang().getTime();
  var body = CC.env.b64(JSON.stringify({ i: u.id, t: now, x: now + CC.SESI_JAM * 3600e3 }));
  return body + '.' + CC.env.hmac(body);
};
CC.samaAman = function (a, b) { a = String(a); b = String(b); if (a.length !== b.length) return false; var r = 0; for (var i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; };
CC.userDari = function (id) {
  if (id === 'darurat') return { id: 'darurat', nama: 'Akses Darurat', username: CC.env.rahasia.get('EMERGENCY_USER') || 'darurat', email: '', peran: ['admin'], darurat: true };
  var r = CC.pengguna(id); if (!r || !CC.benar(r.aktif === '' ? 'ya' : r.aktif)) return null;
  var peran = CC.daftar(r.peran).map(function (x) { return x.toLowerCase(); }).filter(function (x) { return CC.PERAN[x]; });
  return { id: r.id, nama: r.nama, username: r.username, email: r.email, nip: r.nip, peran: peran, darurat: false };
};
CC.verifikasiToken = function (tok, sesi) {
  if (!tok) return null;
  if (CC._m['tok_' + tok] !== undefined) return CC._m['tok_' + tok];
  var hasil = null;
  try {
    var p = String(tok).split('.');
    if (p.length === 2 && CC.samaAman(CC.env.hmac(p[0]), p[1])) {
      var d = JSON.parse(CC.env.unb64(p[0])), now = CC.sekarang().getTime();
      var rev = Number(CC.env.rahasia.get('REV_' + d.i) || 0);
      if (d.x > now && d.t >= rev) {
        hasil = CC.userDari(d.i);
        if (hasil && sesi && now - d.t > CC.SESI_JAM * 1800e3) sesi.tokenBaru = CC.buatToken(hasil);   // sesi bergeser
      }
    }
  } catch (e) { hasil = null; }
  CC._m['tok_' + tok] = hasil; return hasil;
};
CC.cabutSesi = function (id) { CC.env.rahasia.set('REV_' + id, String(CC.sekarang().getTime())); };
CC.cekBatas = function (kunci) {
  var n = Number(CC.env.cache.get('gagal_' + kunci) || 0);
  if (n >= 5) throw CC.galat('RATE_LIMIT', 'Terlalu banyak percobaan gagal. Coba lagi 15 menit lagi.');
  return n;
};
CC.gagalMasuk = function (kunci, n) { CC.env.cache.put('gagal_' + kunci, String(n + 1), 900); };
CC.hasilMasuk = function (u) { return { token: CC.buatToken(u), me: u }; };

CC.A['auth.config'] = { publik: true, fn: function () {
  var s = CC.set();
  return { googleClientId: CC.env.rahasia.get('GOOGLE_CLIENT_ID') || '', namaSekolah: s.NAMA_SEKOLAH, namaSingkat: s.NAMA_SINGKAT, tahun: s.TAHUN_AKTIF, semester: s.SEMESTER_AKTIF, versi: CC.VERSI };
} };

CC.A['auth.login'] = { publik: true, fn: function (ctx, p) {
  var un = CC.str(p.username).toLowerCase(), pw = String(p.password || '');
  if (!un || !pw) throw CC.galat('VALIDATION', 'Isi username dan password.');
  var n = CC.cekBatas(un), R = CC.env.rahasia;
  var tolak = function () { CC.gagalMasuk(un, n); return CC.galat('AUTH_FAILED', 'Username atau password salah. Hubungi admin.'); };
  var eu = (R.get('EMERGENCY_USER') || 'darurat').toLowerCase();
  if (un === eu) {
    var h = R.get('EMERGENCY_PASS_HASH'), salt = R.get('EMERGENCY_SALT');
    if (!h || !CC.samaAman(CC.env.hashPass(pw, salt), h)) throw tolak();
    return CC.hasilMasuk(CC.userDari('darurat'));
  }
  var r = CC.rows('Pengguna').filter(function (x) { return CC.str(x.username).toLowerCase() === un || CC.str(x.email).toLowerCase() === un; })[0];
  var simpan = r ? R.get('PW_' + r.id) : '';
  if (!r || !simpan) throw tolak();
  var bagian = simpan.split('$');
  if (!CC.samaAman(CC.env.hashPass(pw, bagian[0]), bagian[1])) throw tolak();
  var u = CC.userDari(r.id); if (!u) throw CC.galat('AUTH_FAILED', 'Akun Anda dinonaktifkan. Hubungi admin.');
  CC.env.cache.put('gagal_' + un, '0', 1);
  return CC.hasilMasuk(u);
} };

CC.A['auth.google'] = { publik: true, fn: function (ctx, p) {
  var cid = CC.env.rahasia.get('GOOGLE_CLIENT_ID');
  if (!cid) throw CC.galat('VALIDATION', 'Login Google belum diaktifkan oleh admin.');
  var info = CC.env.verifikasiGoogle(String(p.credential || ''));
  if (!info || info.aud !== cid || String(info.email_verified) !== 'true') throw CC.galat('AUTH_FAILED', 'Token Google tidak valid.');
  var email = CC.str(info.email).toLowerCase();
  var r = CC.rows('Pengguna').filter(function (x) { return CC.str(x.email).toLowerCase() === email; })[0];
  var u = r && CC.userDari(r.id);
  if (!u) throw CC.galat('AUTH_FAILED', 'Email ' + email + ' belum terdaftar sebagai pengguna aktif. Hubungi admin.');
  return CC.hasilMasuk(u);
} };

CC.validSandi = function (pw) {
  if (String(pw).length < 8 || !/\d/.test(pw) || !/[A-Za-z]/.test(pw)) throw CC.galat('VALIDATION', 'Password minimal 8 karakter dan memuat huruf serta angka.', { baru: 'Minimal 8 karakter, huruf + angka.' });
};
CC.setSandi = function (id, pw) {
  var salt = CC.env.uuid();
  if (id === 'darurat') { CC.env.rahasia.set('EMERGENCY_SALT', salt); CC.env.rahasia.set('EMERGENCY_PASS_HASH', CC.env.hashPass(pw, salt)); }
  else CC.env.rahasia.set('PW_' + id, salt + '$' + CC.env.hashPass(pw, salt));
};
CC.A['auth.gantiSandi'] = { tulis: true, fn: function (ctx, p) {
  var u = ctx.u, R = CC.env.rahasia, lama = String(p.lama || ''), baru = String(p.baru || '');
  var ok;
  if (u.darurat) ok = CC.samaAman(CC.env.hashPass(lama, R.get('EMERGENCY_SALT')), R.get('EMERGENCY_PASS_HASH'));
  else { var s = (R.get('PW_' + u.id) || '$').split('$'); ok = !!s[1] && CC.samaAman(CC.env.hashPass(lama, s[0]), s[1]); }
  if (!ok) throw CC.galat('VALIDATION', 'Password lama salah.', { lama: 'Password lama salah.' });
  CC.validSandi(baru);
  CC.setSandi(u.id, baru); CC.cabutSesi(u.id);
  return CC.env.kunci(function () { CC.catat(ctx, 'Ganti password', u.nama); return { token: CC.buatToken(u), pesan: 'Password diganti.' }; });
} };

/* ---------- boot: satu panggilan untuk seluruh kerangka */
CC.menuUntuk = function (u) {
  /* label = teks di bawah judul grup (sidebar); judul = nama lengkap untuk judul halaman & pencarian */
  var M = [
    { id: 'dashboard', label: 'Dashboard', ikon: 'dashboard', peran: ['guru', 'wali', 'admin'] },
    { id: 'absen-mapel', label: 'Absensi Mapel', judul: 'Absensi Siswa per Mapel', ikon: 'today', peran: ['guru', 'wali', 'admin'] },
    { id: 'sts-nilai', label: 'Input Nilai', judul: 'Input Nilai STS', ikon: 'edit_note', peran: ['guru', 'wali', 'admin'] },
    { id: 'sts-absensi', label: 'Kehadiran & Ekskul', judul: 'Kehadiran & Ekstrakurikuler STS', ikon: 'event_available', peran: ['wali', 'admin'] },
    { id: 'sts-leger', label: 'Leger Nilai', judul: 'Leger Nilai STS', ikon: 'table_chart', peran: ['wali', 'admin'] },
    { id: 'sts-peringkat', label: 'Peringkat', judul: 'Peringkat STS', ikon: 'leaderboard', peran: ['wali', 'admin'] },
    { id: 'sts-raport', label: 'Cetak Raport', judul: 'Cetak Raport STS', ikon: 'print', peran: ['wali', 'admin'] },
    { id: 'nilai', label: 'Input Nilai', judul: 'Input Nilai SAS', ikon: 'edit_note', peran: ['guru', 'wali', 'admin'] },
    { id: 'capaian', label: 'Capaian Pembelajaran', judul: 'Capaian Pembelajaran SAS', ikon: 'fact_check', peran: ['guru', 'admin'] },
    { id: 'absensi', label: 'Kehadiran & Catatan', judul: 'Input Kehadiran & Catatan SAS', ikon: 'event_available', peran: ['wali', 'admin'] },
    { id: 'leger', label: 'Leger Nilai', judul: 'Leger Nilai SAS', ikon: 'table_chart', peran: ['wali', 'admin'] },
    { id: 'peringkat', label: 'Peringkat', judul: 'Peringkat SAS', ikon: 'leaderboard', peran: ['wali', 'admin'] },
    { id: 'raport', label: 'Cetak Raport', judul: 'Cetak Raport SAS', ikon: 'print', peran: ['wali', 'admin'] },
    { id: 'sampul', label: 'Cetak Cover', judul: 'Cetak Cover Raport', ikon: 'description', peran: ['wali', 'admin'] },
    { id: 'transkrip', label: 'Transkrip Nilai', judul: 'Transkrip Nilai Kelas XII', ikon: 'workspace_premium', peran: ['wali', 'admin'], xii: true },
    { id: 'siswa', label: 'Data Siswa', ikon: 'group', peran: ['admin'] },
    { id: 'kurikulum', label: 'Mapel, Kelas & Pengguna', ikon: 'menu_book', peran: ['admin'] },
    { id: 'pengaturan', label: 'Pengaturan', ikon: 'settings', peran: ['admin'] }
  ];
  return M.filter(function (m) { return m.peran.some(function (r) { return CC.punya(u, r); }) && (!m.xii || CC.punya(u, 'admin') || CC.waliXII(u)); }).map(function (m) { return { id: m.id, label: m.label, judul: m.judul || m.label, ikon: m.ikon }; });
};
CC.A['auth.boot'] = { fn: function (ctx) {
  var u = ctx.u, s = CC.set(), per = CC.periode({}), set = {};
  CC.SET_PUBLIK.forEach(function (k) { set[k] = s[k]; });
  var jml = {}; CC.rows('Siswa').forEach(function (x) { if (x.kelas && CC.benar(x.aktif === '' ? 'ya' : x.aktif)) jml[x.kelas] = (jml[x.kelas] || 0) + 1; });
  var kelas = CC.kelasTahun(per.tahun).map(function (k) { return { nama: k.nama, tingkat: k.tingkat, jurusan: k.jurusan, jurusanAsli: k.jurusanAsli || '', wali: k.wali, waliNama: CC.namaPengguna(k.wali), kunci: CC.benar(k.kunci), kunciSts: CC.benar(k.kunciSts), siswa: jml[k.nama] || 0 }; });
  var mapel = CC.semuaMapel().map(function (m) { return { kode: m.kode, nama: m.nama, singkat: m.singkat, kelompok: m.kelompok, jurusan: m.jurusan, tingkat: m.tingkat, raport: CC.raportMapel(m), induk: CC.str(m.induk) }; });
  var ajar = CC.mengajar(u, per.tahun).map(function (p) { return { mapel: p.mapel, kelas: p.kelas }; });
  var daftarP = CC.daftarPeriode(), kelasLama = {};
  daftarP.forEach(function (x) { if (x.tahun !== per.tahun && !kelasLama[x.tahun]) kelasLama[x.tahun] = CC.kelasTahun(x.tahun).map(function (k) { return k.nama; }); });
  return {
    me: u, menu: CC.menuUntuk(u), set: set, periode: { tahun: per.tahun, semester: per.semester, daftar: daftarP },
    kelas: kelas, kelasLama: kelasLama, mapel: mapel, ajar: ajar, wali: CC.waliDari(u, per.tahun), jurusan: CC.jurusanMap(), tahunDaftar: CC.daftarTahun(), versi: CC.VERSI
  };
} };

/* =====================================================================
   INPUT NILAI
   ===================================================================== */
CC.statusRaport = function (per, kelasNama) {
  var m = {}; CC.rows(CC.tabRaport(per)).forEach(function (r) { if (!kelasNama || r.kelas === kelasNama) m[r.nisn] = r; }); return m;
};
CC.A['nilai.daftar'] = { roles: ['guru', 'wali', 'admin'], fn: function (ctx, p) {
  var per = CC.periode(p), kls = CC.kelas(per.tahun, CC.str(p.kelas)), m = CC.mapelByKode(CC.str(p.mapel));
  if (!m) throw CC.galat('NOT_FOUND', 'Mata pelajaran tidak ditemukan.');
  CC.bolehKelas(ctx.u, kls.nama, per, true);
  if (!CC.cocokJenis(m, p.mode === 'sts' ? 'sts' : 'sas')) throw CC.galat('VALIDATION', CC.alasanJenis(m, p.mode === 'sts'));
  var pen = CC.penugasan(per.tahun).filter(function (x) { return x.mapel === m.kode && x.kelas === kls.nama; });
  var pengajar = pen.map(function (x) { return CC.namaPengguna(x.guru); }).filter(Boolean);
  var bisaUbah = per.aktif && pen.some(function (x) { return x.guru === ctx.u.id; });
  var modeSts = p.mode === 'sts', kunciKelas = CC.benar(modeSts ? kls.kunciSts : kls.kunci), rap = CC.statusRaport(per, kls.nama), t = CC.tabNilai(per), bobot = CC.bobotUntuk(per, m.kode, kls);
  var semua = CC.rows(t), idx = {}; semua.forEach(function (r) { if (r.mapel === m.kode) idx[r.nisn] = r; });
  var adaSts = CC.adaStsMapel(per, m.kode, kls), sk = CC.stsKolom(per, m.kode, kls.nama), kunci = CC.kunciSts(per, m.kode, kls, semua), rk = null, semuaIdx = null, ang = CC.anggota(kls, per);
  if (!modeSts && kunci.rangkum) {                                   /* mapel induk: Tugas/UH/STS = rata-rata sub mapel STS */
    semuaIdx = {}; semua.forEach(function (r) { semuaIdx[r.nisn + '|' + r.mapel] = r; });
    rk = CC.timpaRangkum(semuaIdx, m, kls, per);
    ang.forEach(function (s) { idx[s.nisn] = semuaIdx[s.nisn + '|' + m.kode]; });
    sk = { tugas: kunci.tugas, uh: kunci.uh, ada: true };
  }
  var nT = kunci.tugas || 2, nU = kunci.uh || 2;
  var baris = ang.map(function (s, i) {
    var r = idx[s.nisn] || {}, tg = CC.pecah(r.tugas), uh = CC.pecah(r.uh), h = CC.hitungNA(r, bobot);
    nT = Math.max(nT, tg.length); nU = Math.max(nU, uh.length);
    return { no: i + 1, nisn: s.nisn, nis: s.nis, nama: s.nama, tugas: tg, uh: uh, uts: CC.num(r.uts), uas: CC.num(r.uas), manual: CC.num(r.manual), na: h.na, lengkap: h.lengkap, terbit: rap[s.nisn] && rap[s.nisn].status === 'terbit', diubah: r.diubah || '' };
  });
  return {
    kelas: kls.nama, tingkat: kls.tingkat, mapel: { kode: m.kode, nama: m.nama, kkm: CC.num(m.kkm) || CC.num(CC.set().KKM), raport: CC.raportMapel(m), induk: CC.str(m.induk) }, periode: per, pengajar: pengajar,
    bisaUbah: bisaUbah && !kunciKelas, kunci: kunciKelas, kunciSas: CC.benar(kls.kunci), kunciSts: CC.benar(kls.kunciSts), alasan: !per.aktif ? 'Periode ini bukan periode aktif (hanya lihat).' : kunciKelas ? 'Input nilai ' + (modeSts ? 'STS' : 'SAS') + ' kelas ini dikunci admin.' : !bisaUbah ? 'Anda tidak mengampu mapel ini di kelas ini (hanya lihat).' : '',
    kolom: { tugas: Math.min(nT, CC.KOLOM_MAKS), uh: Math.min(nU, CC.KOLOM_MAKS) }, bobot: bobot, bobotBawaan: CC.bobot(),
    sts: { ada: adaSts, kolom: { tugas: sk.tugas, uh: sk.uh }, disimpan: sk.ada, kunci: kunci, maks: CC.STS_MAKS },
    rangkum: rk ? { kolom: { tugas: rk.kolom.tugas, uh: rk.kolom.uh }, sumber: rk.sumber.map(function (x) {
      var isi = ang.filter(function (s) { var r = semuaIdx[s.nisn + '|' + x.kode]; return r && CC.num(r.uts) !== null; }).length;
      return { kode: x.kode, nama: x.nama, terisi: isi, total: ang.length };
    }) } : null,
    rangkumKe: modeSts && CC.raportMapel(m) === 'STS' ? CC.rangkumUntuk(m.kode, kls, per).map(function (u) { return { kode: u.kode, nama: u.nama }; }) : [],
    baris: baris
  };
} };

/* Input nilai gabungan: satu mapel di semua kelas satu tingkat (X/XI/XII). Simpan tetap per kelas (nilai.simpan). */
CC.A['nilai.tingkat'] = { roles: ['guru', 'wali', 'admin'], fn: function (ctx, p) {
  var per = CC.periode(p), t = CC.str(p.tingkat).toUpperCase(), m = CC.mapelByKode(CC.str(p.mapel));
  if (CC.TINGKAT.indexOf(t) < 0) throw CC.galat('VALIDATION', 'Tingkat harus X, XI, atau XII.');
  if (!m) throw CC.galat('NOT_FOUND', 'Mata pelajaran tidak ditemukan.');
  var daftar = [];
  CC.kelasTahun(per.tahun).filter(function (k) { return k.tingkat === t; }).forEach(function (k) {
    if (!CC.mapelUntukKelas(k, p.mode === 'sts' ? 'sts' : 'sas').some(function (x) { return x.kode === m.kode; })) return;
    try { CC.bolehKelas(ctx.u, k.nama, per, true); } catch (e) { return; }
    daftar.push(CC.A['nilai.daftar'].fn(ctx, { kelas: k.nama, mapel: m.kode, tahun: per.tahun, semester: per.semester, mode: p.mode }));
  });
  return { gabungan: true, kelas: 'Seluruh kelas ' + t, tingkat: t, mapel: { kode: m.kode, nama: m.nama, raport: CC.raportMapel(m) }, periode: per, daftar: daftar };
} };
/* Simpan nilai satu mapel di satu kelas.
   p.mode 'sts': yang diganti hanya kolom milik STS (UH/Tugas ke-1..n dan nilai STS). p.kolom = { tugas, uh } jumlah kolom STS;
     bila berubah, kolom SAS sesudahnya ikut bergeser untuk semua siswa kelas itu.
   Mode SAS: kolom milik STS dan nilai STS dikunci (diabaikan); yang tersimpan hanya UH/Tugas tambahan dan nilai SAS. */
CC.A['nilai.simpan'] = { roles: ['guru'], tulis: true, fn: function (ctx, p) {
  var baris = p.baris || [], sts = p.mode === 'sts', kol = null, maks = CC.KOLOM_MAKS;
  if (!baris.length) throw CC.galat('VALIDATION', 'Tidak ada nilai yang diubah.');
  if (baris.length > 80) throw CC.galat('VALIDATION', 'Maksimal 80 siswa per simpan.');
  if (sts && p.kolom) {
    kol = { tugas: CC.num(p.kolom.tugas), uh: CC.num(p.kolom.uh) };
    if ([kol.tugas, kol.uh].some(function (n) { return n === null || n < 1 || n > CC.STS_MAKS || Math.round(n) !== n; })) throw CC.galat('VALIDATION', 'Jumlah kolom UH dan Tugas STS masing-masing 1–' + CC.STS_MAKS + '.');
  }
  var salah = {};
  var cek = function (v, kunci) { var n = CC.num(v); if (v !== null && v !== undefined && v !== '' && (n === null || n < 0 || n > 100)) salah[kunci] = 'Nilai 0–100.'; return n; };
  var bersih = baris.map(function (b) {
    var tg = (b.tugas || []).slice(0, maks).map(function (v, i) { return cek(v, b.nisn + '.tugas.' + i); });
    var uh = (b.uh || []).slice(0, maks).map(function (v, i) { return cek(v, b.nisn + '.uh.' + i); });
    return { nisn: CC.str(b.nisn), tugas: tg, uh: uh, uts: sts ? cek(b.uts, b.nisn + '.uts') : null, uas: sts ? null : cek(b.uas, b.nisn + '.uas') };
  });
  if (Object.keys(salah).length) throw CC.galat('VALIDATION', 'Ada nilai di luar rentang 0–100.', salah);
  return CC.env.kunci(function () {
    var per = CC.periode({}), kls = CC.kelas(per.tahun, CC.str(p.kelas)), m = CC.mapelByKode(CC.str(p.mapel));
    if (!m) throw CC.galat('NOT_FOUND', 'Mata pelajaran tidak ditemukan.');
    if (!CC.penugasan(per.tahun).some(function (x) { return x.guru === ctx.u.id && x.mapel === m.kode && x.kelas === kls.nama; }))
      throw CC.galat('FORBIDDEN', 'Anda tidak mengampu ' + m.nama + ' di kelas ' + kls.nama + '.');
    if (sts) CC.wajibSts(kls, per);
    if (!CC.cocokJenis(m, sts ? 'sts' : 'sas')) throw CC.galat('VALIDATION', CC.alasanJenis(m, sts));
    if (CC.benar(sts ? kls.kunciSts : kls.kunci)) throw CC.galat('LOCKED', 'Input nilai ' + (sts ? 'STS' : 'SAS') + ' kelas ' + kls.nama + ' sedang dikunci admin.');
    var t = CC.tabNilai(per); CC.pastikan(t, 'Nilai_P');
    var semua = CC.rows(t), lamaIdx = {}; semua.forEach(function (r) { if (r.mapel === m.kode) lamaIdx[r.nisn] = r; });
    var rap = CC.statusRaport(per, kls.nama), anggota = {}, bobot = CC.bobotUntuk(per, m.kode, kls), lewat = [], tulis = [], waktu = CC.isoWaktu(), smt = CC.semesterAbs(kls.tingkat, per.semester), nRk = 0;
    CC.anggota(kls, per).forEach(function (s) { anggota[s.nisn] = s; });
    var pas = function (a, n) { a = (a || []).slice(0, n); while (a.length < n) a.push(null); return a; };
    var terbit = function (nisn) { return rap[nisn] && rap[nisn].status === 'terbit'; };
    if (sts) {
      var sk = CC.stsKolom(per, m.kode, kls.nama), lamaK = { tugas: sk.tugas, uh: sk.uh }, baruK = kol || lamaK;
      var berubah = baruK.tugas !== lamaK.tugas || baruK.uh !== lamaK.uh, kirim = {};
      bersih.forEach(function (b) { kirim[b.nisn] = b; });
      Object.keys(anggota).forEach(function (nisn) {
        var b = kirim[nisn], lama = lamaIdx[nisn];
        if (b && terbit(nisn)) { lewat.push(anggota[nisn].nama); b = null; }
        if (!b && !(berubah && lama)) return;
        var tgL = CC.pecah(lama && lama.tugas), uhL = CC.pecah(lama && lama.uh);
        var tg = (b ? pas(b.tugas, baruK.tugas) : pas(tgL.slice(0, lamaK.tugas), baruK.tugas)).concat(tgL.slice(lamaK.tugas));
        var uh = (b ? pas(b.uh, baruK.uh) : pas(uhL.slice(0, lamaK.uh), baruK.uh)).concat(uhL.slice(lamaK.uh));
        if (tg.length > maks || uh.length > maks) throw CC.galat('VALIDATION', 'Kolom penuh: jumlah kolom UH atau Tugas (STS + SAS) maksimal ' + maks + '. Hapus kolom yang tidak dipakai lebih dulu.');
        var r = { tugas: CC.gabung(tg), uh: CC.gabung(uh) };
        if (b) Object.assign(r, { nisn: nisn, mapel: m.kode, kelas: kls.nama, semester: smt, uts: b.uts === null ? '' : b.uts, guru: ctx.u.id, diubah: waktu });
        tulis.push([nisn, r, !!b]);
      });
      if (berubah || !sk.ada) { var ta = CC.tabAtur(per); CC.pastikan(ta, 'Atur_P'); CC.upsert(ta, m.kode + '|' + kls.nama, { mapel: m.kode, kelas: kls.nama, stsTugas: baruK.tugas, stsUh: baruK.uh, oleh: ctx.u.id, diubah: waktu }); delete CC._m['atur|' + per.kode]; }
    } else {
      var kunci = CC.kunciSts(per, m.kode, kls, semua), src = kunci.rangkum ? CC.sumberRangkum(m, kls, per) : null, kr = src ? CC.kolomRangkum(per, src, kls) : null, gantiRk = {};
      bersih.forEach(function (b) {
        if (!anggota[b.nisn]) return;
        if (terbit(b.nisn)) { lewat.push(anggota[b.nisn].nama); return; }
        if (src) { gantiRk[b.nisn] = { tugas: b.tugas.slice(kr.tugas), uh: b.uh.slice(kr.uh), uas: b.uas }; return; }   /* mapel induk: kolom tambahan + SAS */
        var lama = lamaIdx[b.nisn] || {};
        var tg = pas(CC.pecah(lama.tugas), kunci.tugas).concat(b.tugas.slice(kunci.tugas)), uh = pas(CC.pecah(lama.uh), kunci.uh).concat(b.uh.slice(kunci.uh));
        tulis.push([b.nisn, { nisn: b.nisn, mapel: m.kode, kelas: kls.nama, semester: smt, tugas: CC.gabung(tg), uh: CC.gabung(uh), uas: b.uas === null ? '' : b.uas, guru: ctx.u.id, diubah: waktu }, true]);
      });
      if (src) nRk = CC.tulisRangkum(per, kls, m, t, gantiRk, { guru: ctx.u.id, diubah: waktu });
    }
    var n = nRk;
    tulis.forEach(function (w) {
      var r = w[1], gab = Object.assign({}, lamaIdx[w[0]] || {}, r);
      r.na = CC.hitungNA(gab, bobot).na; if (r.na === null) r.na = '';
      CC.upsert(t, w[0] + '|' + m.kode, r); if (w[2]) n++;
    });
    if (sts && CC.raportMapel(m) === 'STS') CC.segarkanRangkum(per, kls, m.kode, t);
    var rentang = function (l, n) { return l + ' 1' + (n > 1 ? '–' + n : ''); }, ket = sts && berubah ? ' Kolom STS sekarang ' + rentang('UH', baruK.uh) + ' dan ' + rentang('Tugas', baruK.tugas) + '.' : '';
    CC.catat(ctx, sts ? 'Simpan nilai STS' : 'Simpan nilai', m.nama + ' · ' + kls.nama + ' (' + n + ' siswa)' + ket);
    return { disimpan: n, dilewati: lewat, pesan: n + ' nilai siswa tersimpan.' + ket + (lewat.length ? ' ' + lewat.length + ' siswa dilewati karena raport sudah terbit.' : '') };
  });
} };

/* Bobot nilai diatur guru mapel untuk kelas yang diampunya (boleh beberapa kelas sekaligus). p.bawaan: kembali ke bobot sekolah. */
CC.A['bobot.simpan'] = { roles: ['guru'], tulis: true, fn: function (ctx, p) {
  var b = {}, tot = 0, salah = {}, bawaan = !!p.bawaan;
  [['tugas', 'bobotTugas'], ['uh', 'bobotUh'], ['uts', 'bobotSts'], ['uas', 'bobotSas']].forEach(function (k) {
    if (bawaan) { b[k[1]] = ''; return; }
    var n = CC.num(p[k[0]]); if (n === null || n < 0 || n > 100) salah[k[0]] = '0–100'; else { b[k[1]] = n; tot += n; }
  });
  if (Object.keys(salah).length) throw CC.galat('VALIDATION', 'Bobot tiap komponen harus 0–100.', salah);
  if (!bawaan && Math.round(tot * 100) !== 10000) throw CC.galat('VALIDATION', 'Total bobot harus 100% (sekarang ' + CC.bulat2(tot) + '%).');
  var daftar = (Array.isArray(p.kelas) ? p.kelas : [p.kelas]).map(CC.str).filter(Boolean).slice(0, 40);
  if (!daftar.length) throw CC.galat('VALIDATION', 'Pilih kelas.');
  return CC.env.kunci(function () {
    var per = CC.periode({}), m = CC.mapelByKode(CC.str(p.mapel));
    if (!m) throw CC.galat('NOT_FOUND', 'Mata pelajaran tidak ditemukan.');
    var pen = CC.penugasan(per.tahun), t = CC.tabAtur(per), ok = [], lewat = [], waktu = CC.isoWaktu();
    daftar.forEach(function (nama) {
      if (!pen.some(function (x) { return x.guru === ctx.u.id && x.mapel === m.kode && x.kelas === nama; })) { lewat.push(nama + ' (bukan kelas Anda)'); return; }
      var kls = CC.kelas(per.tahun, nama);
      if (CC.benar(kls.kunci)) { lewat.push(nama + ' (input SAS dikunci admin)'); return; }
      ok.push(kls);
    });
    if (!ok.length) throw CC.galat('FORBIDDEN', 'Bobot tidak dapat disimpan: ' + lewat.join(', ') + '.');
    CC.pastikan(t, 'Atur_P');
    ok.forEach(function (kls) { CC.upsert(t, m.kode + '|' + kls.nama, Object.assign({ mapel: m.kode, kelas: kls.nama, oleh: ctx.u.id, diubah: waktu }, b)); });
    delete CC._m['atur|' + per.kode];
    var tn = CC.tabNilai(per), bk = {}; ok.forEach(function (kls) { bk[kls.nama] = CC.bobotUntuk(per, m.kode, kls); });
    CC.rows(tn).forEach(function (r) { if (r.mapel !== m.kode || !bk[r.kelas]) return; var na = CC.hitungNA(r, bk[r.kelas]).na; na = na === null ? '' : na; if (String(r.na) !== String(na)) CC.env.db.update(tn, r.id, { na: na }); });
    var nm = ok.map(function (k) { return k.nama; });
    CC.catat(ctx, 'Atur bobot nilai', m.nama + ' · ' + nm.join(', ') + (bawaan ? ' (bawaan sekolah)' : ' (T' + b.bobotTugas + ' UH' + b.bobotUh + ' STS' + b.bobotSts + ' SAS' + b.bobotSas + ')'));
    return { kelas: nm, dilewati: lewat, pesan: 'Bobot ' + m.nama + ' tersimpan untuk ' + (nm.length === 1 ? 'kelas ' + nm[0] : nm.length + ' kelas') + '.' + (lewat.length ? ' Dilewati: ' + lewat.join(', ') + '.' : '') };
  });
} };

/* =====================================================================
   CAPAIAN PEMBELAJARAN
   ===================================================================== */
CC.idCP = function (kode, tingkat, per) { return kode + '|' + tingkat + '|' + per.tahun + '|' + per.semester; };
CC.A['cp.daftar'] = { roles: ['guru', 'admin'], fn: function (ctx, p) {
  var per = CC.periode(p), admin = CC.punya(ctx.u, 'admin'), cp = {};
  CC.rows('CapaianPembelajaran').forEach(function (r) { if (r.tahun === per.tahun && r.semester === per.semester) cp[r.mapel + '|' + r.tingkat] = r; });
  var aktif = CC.periodeAktif(), kelasAktif = {}; CC.kelasTahun(aktif.tahun).forEach(function (k) { kelasAktif[k.nama] = k; });
  var item = {};
  var tambah = function (m, tingkat, kelasNama) {
    var k = m.kode + '|' + tingkat; if (!item[k]) item[k] = { mapel: m.kode, nama: m.nama, kelompok: m.kelompok, tingkat: tingkat, fase: (cp[k] && cp[k].fase) || CC.fase(tingkat), kelas: [], deskripsi: cp[k] ? cp[k].deskripsi : '', diubah: cp[k] ? cp[k].diubah : '', oleh: cp[k] ? CC.namaPengguna(cp[k].oleh) : '' };
    if (kelasNama && item[k].kelas.indexOf(kelasNama) < 0) item[k].kelas.push(kelasNama);
  };
  if (admin) CC.semuaMapel().filter(CC.diSas).forEach(function (m) { (CC.daftar(m.tingkat).length ? CC.daftar(m.tingkat) : CC.TINGKAT).forEach(function (t) { tambah(m, t); }); });
  CC.mengajar(ctx.u, aktif.tahun).forEach(function (x) { var m = CC.mapelByKode(x.mapel), k = kelasAktif[x.kelas]; if (m && k && CC.diSas(m)) tambah(m, k.tingkat, k.nama); });   /* mapel STS saja tidak punya capaian */
  var list = Object.keys(item).map(function (k) { return item[k]; }).sort(function (a, b) { return CC.TINGKAT.indexOf(a.tingkat) - CC.TINGKAT.indexOf(b.tingkat) || a.nama.localeCompare(b.nama); });
  return { periode: per, bisaUbah: true, item: list };   /* capaian boleh diisi untuk semester/tahun mana pun, tanpa menunggu diaktifkan */
} };
CC.A['cp.simpan'] = { roles: ['guru', 'admin'], tulis: true, fn: function (ctx, p) {
  var desk = CC.str(p.deskripsi);
  if (desk.length > 1000) throw CC.galat('VALIDATION', 'Deskripsi maksimal 1000 karakter.', { deskripsi: 'Maksimal 1000 karakter.' });
  if (CC.TINGKAT.indexOf(p.tingkat) < 0) throw CC.galat('VALIDATION', 'Tingkat tidak valid.');
  return CC.env.kunci(function () {
    var per = CC.periode(p), thAktif = CC.periodeAktif().tahun, m = CC.mapelByKode(CC.str(p.mapel));
    if (!m) throw CC.galat('NOT_FOUND', 'Mata pelajaran tidak ditemukan.');
    /* guru hanya menyimpan capaian semester aktif yang diatur admin; admin tetap bisa menyiapkan semester lain */
    if (!per.aktif && !CC.punya(ctx.u, 'admin')) throw CC.galat('VALIDATION', 'Capaian hanya bisa diisi untuk semester aktif (' + CC.periodeAktif().tahun + ' ' + CC.periodeAktif().semester + '). Semester aktif diatur admin di Pengaturan.');
    if (!CC.punya(ctx.u, 'admin')) {   /* hak guru dicek dari penugasan tahun aktif */
      var kelasT = {}; CC.kelasTahun(thAktif).forEach(function (k) { kelasT[k.nama] = k.tingkat; });
      if (!CC.mengajar(ctx.u, thAktif).some(function (x) { return x.mapel === m.kode && kelasT[x.kelas] === p.tingkat; }))
        throw CC.galat('FORBIDDEN', 'Anda tidak mengampu ' + m.nama + ' di tingkat ' + p.tingkat + '.');
    }
    CC.upsert('CapaianPembelajaran', CC.idCP(m.kode, p.tingkat, per), { mapel: m.kode, tingkat: p.tingkat, tahun: per.tahun, semester: per.semester, fase: CC.str(p.fase).replace(/^fase\s+/i, '').toUpperCase().slice(0, 3) || CC.fase(p.tingkat), deskripsi: desk, diubah: CC.isoWaktu(), oleh: ctx.u.id });
    CC.catat(ctx, 'Simpan capaian', m.nama + ' · ' + p.tingkat);
    return { pesan: 'Capaian pembelajaran tersimpan.' };
  });
} };

/* =====================================================================
   ABSENSI, EKSKUL, PRESTASI, CATATAN (wali kelas)
   ===================================================================== */
CC.A['absensi.daftar'] = { roles: ['wali', 'admin'], fn: function (ctx, p) {
  var per = CC.periode(p), kls = CC.kelas(per.tahun, CC.str(p.kelas));
  CC.bolehKelas(ctx.u, kls.nama, per);
  var rap = CC.statusRaport(per, kls.nama), bisa = per.aktif && CC.waliDari(ctx.u, per.tahun).indexOf(kls.nama) >= 0;
  var baris = CC.anggota(kls, per).map(function (s, i) {
    var r = rap[s.nisn] || {};
    return { no: i + 1, nisn: s.nisn, nis: s.nis, nama: s.nama, jk: s.jk, sakit: CC.num(r.sakit), izin: CC.num(r.izin), alpa: CC.num(r.alpa), terisi: r.sakit !== undefined && r.sakit !== '',
      ekskul: CC.json(r.ekskul, []), prestasi: CC.json(r.prestasi, []), catatan: r.catatan || '', keputusan: r.keputusan || '', status: r.status || 'draft', diubah: r.diubah || '' };
  });
  return { kelas: kls.nama, tingkat: kls.tingkat, periode: per, bisaUbah: bisa, genap: per.semester === 'Genap', ekskulDaftar: CC.daftar(CC.set().EKSKUL_DAFTAR), baris: baris };
} };
CC.rapBaru = function (kls, per, nisn) { return { nisn: nisn, kelas: kls.nama, semester: CC.semesterAbs(kls.tingkat, per.semester), status: 'draft' }; };
CC.A['absensi.simpan'] = { roles: ['wali'], tulis: true, fn: function (ctx, p) {
  var salah = {}, baris = (p.baris || []).map(function (b) {
    var o = { nisn: CC.str(b.nisn) };
    ['sakit', 'izin', 'alpa'].forEach(function (k) { var n = CC.num(b[k]); if (n === null) n = 0; if (n < 0 || n > 200 || Math.round(n) !== n) salah[b.nisn + '.' + k] = 'Bilangan bulat 0–200.'; o[k] = n; });
    return o;
  });
  if (Object.keys(salah).length) throw CC.galat('VALIDATION', 'Periksa jumlah hari ketidakhadiran.', salah);
  return CC.env.kunci(function () {
    var per = CC.periode({}), kls = CC.kelas(per.tahun, CC.str(p.kelas)); CC.wajibWali(ctx.u, kls.nama, per);
    var t = CC.tabRaport(per); CC.pastikan(t, 'Raport_P');
    var ang = {}; CC.anggota(kls, per).forEach(function (s) { ang[s.nisn] = 1; });
    var n = 0;
    baris.forEach(function (b) {
      if (!ang[b.nisn]) return;
      var id = b.nisn, ada = CC.env.db.get(t, id);
      if (ada && ada.status === 'terbit') return;
      var d = { sakit: b.sakit, izin: b.izin, alpa: b.alpa, diubah: CC.isoWaktu() };
      if (!ada) d = Object.assign(CC.rapBaru(kls, per, b.nisn), d);
      CC.upsert(t, id, d); n++;
    });
    CC.catat(ctx, 'Simpan absensi', kls.nama + ' (' + n + ' siswa)');
    return { disimpan: n, pesan: 'Absensi ' + n + ' siswa tersimpan.' };
  });
} };
CC.A['catatan.simpan'] = { roles: ['wali'], tulis: true, fn: function (ctx, p) {
  var ek = (p.ekskul || []).slice(0, 6).map(function (e) { return { nama: CC.str(e.nama).slice(0, 60), predikat: CC.str(e.predikat).slice(0, 20), ket: CC.str(e.ket).slice(0, 160) }; }).filter(function (e) { return e.nama; });
  var pr = (p.prestasi || []).slice(0, 6).map(function (e) { return { jenis: CC.str(e.jenis).slice(0, 80), ket: CC.str(e.ket).slice(0, 160) }; }).filter(function (e) { return e.jenis; });
  var cat = CC.str(p.catatan);
  if (cat.length > 600) throw CC.galat('VALIDATION', 'Catatan maksimal 600 karakter.', { catatan: 'Maksimal 600 karakter.' });
  return CC.env.kunci(function () {
    var per = CC.periode({}), kls = CC.kelas(per.tahun, CC.str(p.kelas)); CC.wajibWali(ctx.u, kls.nama, per);
    var s = CC.anggota(kls, per).filter(function (x) { return x.nisn === CC.str(p.nisn); })[0];
    if (!s) throw CC.galat('NOT_FOUND', 'Siswa tidak ada di kelas ini.');
    var t = CC.tabRaport(per); CC.pastikan(t, 'Raport_P');
    var ada = CC.env.db.get(t, s.nisn);
    if (ada && ada.status === 'terbit') throw CC.galat('LOCKED', 'Raport ' + s.nama + ' sudah terbit. Minta admin membuka kunci.');
    var d = { ekskul: JSON.stringify(ek), prestasi: JSON.stringify(pr), catatan: cat, keputusan: CC.str(p.keputusan).slice(0, 120), diubah: CC.isoWaktu() };
    if (!ada) d = Object.assign(CC.rapBaru(kls, per, s.nisn), d);
    CC.upsert(t, s.nisn, d);
    CC.catat(ctx, 'Simpan catatan raport', s.nama + ' · ' + kls.nama);
    return { pesan: 'Catatan ' + s.nama + ' tersimpan.' };
  });
} };

/* =====================================================================
   ABSENSI MAPEL · kehadiran siswa per pertemuan, dicatat guru pengampu
   Satu tab per semester (Absen_2026-2027_Ganjil, Absen_2026-2027_Genap), jadi Ganjil dan Genap terpisah.
   Satu baris = satu pertemuan satu mapel di satu kelas · hadir = JSON { nisn: 'H' | 'S' | 'I' | 'A' }.
   Pertemuan gabungan satu tingkat (Kelas X semua jurusan) = beberapa baris dengan kolom grup yang sama,
   jadi rekap per kelas tetap utuh. Nomor pertemuan tidak disimpan: dihitung dari urutan tanggal.
   ===================================================================== */
CC.BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
CC.tglPanjang = function (iso) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(CC.str(iso)); return m ? Number(m[3]) + ' ' + CC.BULAN[Number(m[2]) - 1] + ' ' + m[1] : CC.str(iso); };
CC.tglValid = function (s) { if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false; var d = new Date(s + 'T00:00:00Z'); return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s; };
CC.tabAbsen = function (per) { return 'Absen_' + per.kode; };
CC.STATUS_ABSEN = ['H', 'S', 'I', 'A'];
CC.BATAS_HADIR = 75;                                   /* persen kehadiran minimal; di bawahnya ditandai perlu perhatian */
/* Rentang tanggal tiap semester (longgar beberapa hari di ujung agar kalender sekolah yang mundur tetap muat). */
CC.rentangSemester = function (per) {
  var y = String(per.tahun).split('/');
  return per.semester === 'Genap' ? { mulai: y[1] + '-01-01', akhir: y[1] + '-07-14' } : { mulai: y[0] + '-06-15', akhir: y[0] + '-12-31' };
};
CC.grupAbsen = function (r) { return CC.str(r.grup) || CC.str(r.id); };
CC.urutPertemuan = function (rows) {
  return rows.slice().sort(function (a, b) { return CC.str(a.tanggal).localeCompare(CC.str(b.tanggal)) || CC.str(a.dibuat).localeCompare(CC.str(b.dibuat)) || CC.str(a.id).localeCompare(CC.str(b.id)); });
};
/* Daftar siswa absensi satu kelas: tahun pelajaran aktif = siswa aktif kelas itu sekarang;
   tahun lalu = anggota dari nilai/raport. Siswa yang sudah pindah tetapi punya catatan tetap tampil (keluar: true). */
CC.anggotaAbsen = function (kls, per, rows) {
  var daftar = per.tahun === CC.periodeAktif().tahun ? CC.anggota(kls, { aktif: true }) : CC.anggota(kls, per), ada = {}, lain = {};
  daftar.forEach(function (s) { ada[s.nisn] = 1; });
  (rows || []).forEach(function (r) { Object.keys(CC.json(r.hadir, {})).forEach(function (n) { if (!ada[n]) lain[n] = 1; }); });
  var idx = {}; if (Object.keys(lain).length) CC.rows('Siswa').forEach(function (s) { idx[s.nisn] = s; });
  var keluar = Object.keys(lain).map(function (n) { var s = idx[n]; return { nisn: n, nis: s ? CC.str(s.nis) : '', nama: s ? s.nama : 'NISN ' + n, jk: s ? s.jk : '', keluar: true }; })
    .sort(function (a, b) { return CC.str(a.nama).localeCompare(CC.str(b.nama)); });
  return daftar.map(function (s) { return { nisn: s.nisn, nis: CC.str(s.nis), nama: s.nama, jk: s.jk }; }).concat(keluar);
};
/* Kelas yang dibuka: satu kelas (p.kelas) atau seluruh kelas satu tingkat (p.tingkat = X/XI/XII).
   Guru pengampu: kelas yang dia ampu untuk mapel itu. Wali: kelas perwaliannya. Admin: semua kelas yang memakai mapel itu.
   Mengisi hanya guru pengampu, hanya di semester aktif yang diatur admin. */
CC.sasaranAbsen = function (u, p, per, m) {
  var pen = CC.penugasan(per.tahun).filter(function (x) { return x.mapel === m.kode; }), wali = CC.waliDari(u, per.tahun), admin = CC.punya(u, 'admin');
  var ampuDi = function (k) { return CC.punya(u, 'guru') && pen.some(function (x) { return x.kelas === k.nama && x.guru === u.id; }); };
  var lihatDi = function (k) { return admin || wali.indexOf(k.nama) >= 0; };
  var daftar, t = CC.str(p.tingkat).toUpperCase();
  if (t) {
    if (CC.TINGKAT.indexOf(t) < 0) throw CC.galat('VALIDATION', 'Tingkat harus X, XI, atau XII.');
    var diT = CC.kelasTahun(per.tahun).filter(function (k) { return k.tingkat === t; });
    daftar = diT.filter(ampuDi);
    if (!daftar.length) daftar = diT.filter(function (k) { return lihatDi(k) && (CC.berlakuKelas(m, k) || pen.some(function (x) { return x.kelas === k.nama; })); });
    if (!daftar.length) throw CC.galat('FORBIDDEN', 'Tidak ada kelas ' + t + ' dengan mapel ' + m.nama + ' yang bisa Anda buka.');
  } else {
    var k1 = CC.kelas(per.tahun, CC.str(p.kelas));
    if (!ampuDi(k1) && !lihatDi(k1)) throw CC.galat('FORBIDDEN', 'Absensi ' + m.nama + ' di ' + k1.nama + ' hanya untuk guru pengampunya.');
    daftar = [k1];
  }
  var kelas = daftar.map(function (k) { return { k: k, ampu: ampuDi(k), pengajar: pen.filter(function (x) { return x.kelas === k.nama; }).map(function (x) { return CC.namaPengguna(x.guru); }).filter(Boolean) }; });
  var ampu = kelas.some(function (x) { return x.ampu; }), nama = [];
  kelas.forEach(function (x) { x.pengajar.forEach(function (n) { if (nama.indexOf(n) < 0) nama.push(n); }); });
  var a = CC.periodeAktif(), alasan = '';
  if (!ampu) alasan = nama.length ? 'Absensi ini diisi oleh guru pengampu (' + nama.join(', ') + '). Anda hanya dapat melihat.' : 'Mapel ini belum punya guru pengampu di kelas tersebut. Atur di menu Mapel, Kelas & Pengguna > Penugasan.';
  else if (per.tahun !== a.tahun) alasan = 'Absensi tahun pelajaran lalu hanya bisa dilihat.';
  else if (!per.aktif) alasan = 'Semester ' + per.semester + ' tidak aktif. Absensi hanya bisa diisi pada semester aktif (' + a.semester + ') yang diatur admin.';
  return { tingkat: t, kelas: kelas, pengajar: nama, bisaUbah: ampu && per.aktif, alasan: alasan };
};
CC.hitungHadir = function (h) { var j = { H: 0, S: 0, I: 0, A: 0 }; Object.keys(h || {}).forEach(function (n) { if (j[h[n]] !== undefined) j[h[n]]++; }); return j; };
/* Baris tab absensi untuk mapel & kelas sasaran, digabung per grup menjadi daftar pertemuan berurutan. */
CC.pertemuanAbsen = function (per, m, namaK) {
  var rows = CC.rows(CC.tabAbsen(per)).filter(function (r) { return r.mapel === m.kode && namaK.indexOf(r.kelas) >= 0; }), g = {}, urut = [];
  CC.urutPertemuan(rows).forEach(function (r) {
    var key = CC.grupAbsen(r), o = g[key];
    if (!o) { o = g[key] = { id: key, tanggal: CC.str(r.tanggal).slice(0, 10), materi: CC.str(r.materi), hadir: {}, kelas: [], baris: [], guru: r.guru, dibuat: CC.str(r.dibuat), diubah: '' }; urut.push(o); }
    var h = CC.json(r.hadir, {}); Object.keys(h).forEach(function (n) { o.hadir[n] = h[n]; });
    o.kelas.push(r.kelas); o.baris.push(r); if (!o.materi) o.materi = CC.str(r.materi);
    var w = CC.str(r.diubah || r.dibuat); if (w > o.diubah) o.diubah = w;
  });
  urut.forEach(function (o) { o.kelas.sort(function (a, b) { return namaK.indexOf(a) - namaK.indexOf(b); }); });
  return urut;
};
CC.A['absen.daftar'] = { roles: ['guru', 'wali', 'admin'], fn: function (ctx, p) {
  var per = CC.periode(p), m = CC.mapelByKode(CC.str(p.mapel));
  if (!m) throw CC.galat('NOT_FOUND', 'Mata pelajaran tidak ditemukan.');
  var sa = CC.sasaranAbsen(ctx.u, p, per, m), namaK = sa.kelas.map(function (x) { return x.k.nama; });
  var grup = CC.pertemuanAbsen(per, m, namaK), siswa = [], rekap = {};
  /* siswa aktif per kelas lebih dulu (urut kelas lalu nama), siswa yang sudah pindah di paling bawah.
     Siswa yang pindah antarkelas dalam satu tingkat cukup tampil sekali, di kelas barunya. */
  var keluar = [];
  sa.kelas.forEach(function (x) {
    var rowsK = []; grup.forEach(function (g) { g.baris.forEach(function (r) { if (r.kelas === x.k.nama) rowsK.push(r); }); });
    var ang = CC.anggotaAbsen(x.k, per, rowsK); x.jumlah = ang.filter(function (s) { return !s.keluar; }).length; x.catatan = rowsK.length;
    ang.forEach(function (s) { s.kelas = x.k.nama; if (s.keluar) keluar.push(s); else if (!rekap[s.nisn]) { rekap[s.nisn] = { H: 0, S: 0, I: 0, A: 0 }; siswa.push(s); } });
  });
  keluar.forEach(function (s) { if (!rekap[s.nisn]) { rekap[s.nisn] = { H: 0, S: 0, I: 0, A: 0 }; siswa.push(s); } });
  if (sa.tingkat) sa.kelas = sa.kelas.filter(function (x) { return x.jumlah || x.catatan; });    /* rombel tanpa siswa & tanpa catatan tidak ditampilkan */
  if (!sa.kelas.length) throw CC.galat('NOT_FOUND', 'Belum ada siswa di kelas ' + sa.tingkat + ' untuk mapel ' + m.nama + '.');
  var pertemuan = grup.map(function (g, i) {
    Object.keys(g.hadir).forEach(function (n) { if (rekap[n] && rekap[n][g.hadir[n]] !== undefined) rekap[n][g.hadir[n]]++; });
    return { id: g.id, ke: i + 1, tanggal: g.tanggal, materi: g.materi, hadir: g.hadir, kelas: g.kelas, jumlah: CC.hitungHadir(g.hadir), guru: CC.namaPengguna(g.guru), diubah: g.diubah };
  });
  var tH = 0, tN = 0, rendah = 0, no = 0;
  var baris = siswa.map(function (s) {
    var r = rekap[s.nisn], n = r.H + r.S + r.I + r.A, pr = n ? Math.round(r.H / n * 100) : null;
    if (!s.keluar) { tH += r.H; tN += n; if (pr !== null && pr < CC.BATAS_HADIR) rendah++; }
    return { no: s.keluar ? '' : ++no, nisn: s.nisn, nis: s.nis, nama: s.nama, jk: s.jk, kelas: s.kelas, keluar: !!s.keluar, rekap: r, tercatat: n, persen: pr };
  });
  var k0 = sa.kelas[0].k;
  return { tingkat: sa.tingkat || k0.tingkat, gabungan: !!sa.tingkat, kelas: sa.tingkat ? 'Kelas ' + sa.tingkat : k0.nama,
    kelasDaftar: sa.kelas.map(function (x) { return { nama: x.k.nama, jurusan: x.k.jurusan, siswa: x.jumlah, ampu: x.ampu, pengajar: x.pengajar }; }),
    mapel: { kode: m.kode, nama: m.nama }, periode: per, rentang: CC.rentangSemester(per), hariIni: CC.isoTgl(),
    bisaUbah: sa.bisaUbah, alasan: sa.alasan, pengajar: sa.pengajar, batas: CC.BATAS_HADIR, pertemuan: pertemuan, siswa: baris,
    ringkas: { pertemuan: pertemuan.length, persen: tN ? Math.round(tH / tN * 100) : null, rendah: rendah, terakhir: pertemuan.length ? pertemuan[pertemuan.length - 1].tanggal : '' } };
} };
/* Tambah (tanpa id) atau ubah (id = id pertemuan dari absen.daftar) satu pertemuan untuk p.kelas atau p.tingkat.
   p.hadir = { nisn: 'H'|'S'|'I'|'A' }. Kelas yang tidak satu pun siswanya dikirim dianggap tidak ikut pertemuan itu. */
CC.A['absen.simpan'] = { roles: ['guru'], tulis: true, fn: function (ctx, p) {
  var tgl = CC.str(p.tanggal), materi = CC.str(p.materi).replace(/\s+/g, ' ').slice(0, 200), masuk = p.hadir && typeof p.hadir === 'object' ? p.hadir : {}, salah = {};
  if (!CC.tglValid(tgl)) throw CC.galat('VALIDATION', 'Isi tanggal pertemuan dengan benar.', { tanggal: 'Tanggal tidak valid.' });
  Object.keys(masuk).forEach(function (n) { masuk[n] = CC.str(masuk[n]).toUpperCase(); if (CC.STATUS_ABSEN.indexOf(masuk[n]) < 0) salah[n] = 'Pilih H, S, I, atau A.'; });
  if (Object.keys(salah).length) throw CC.galat('VALIDATION', 'Status kehadiran hanya H (hadir), S (sakit), I (izin), atau A (alpa).', salah);
  return CC.env.kunci(function () {
    var per = CC.periode(p), m = CC.mapelByKode(CC.str(p.mapel));
    if (!m) throw CC.galat('NOT_FOUND', 'Mata pelajaran tidak ditemukan.');
    var sa = CC.sasaranAbsen(ctx.u, p, per, m);
    if (!sa.bisaUbah) throw CC.galat('FORBIDDEN', sa.alasan || 'Anda tidak dapat mengubah absensi ini.');
    var rg = CC.rentangSemester(per);
    if (tgl < rg.mulai || tgl > rg.akhir) throw CC.galat('VALIDATION', 'Tanggal pertemuan semester ' + per.semester + ' ' + per.tahun + ' harus antara ' + CC.tglPanjang(rg.mulai) + ' dan ' + CC.tglPanjang(rg.akhir) + '.', { tanggal: 'Di luar semester ' + per.semester + '.' });
    if (tgl > CC.isoTgl(new Date(CC.sekarang().getTime() + 864e5))) throw CC.galat('VALIDATION', 'Tanggal pertemuan tidak boleh melewati hari ini.', { tanggal: 'Tanggal belum terjadi.' });
    var t = CC.tabAbsen(per); CC.pastikan(t, 'Absen_P');
    var key = CC.str(p.id), namaK = sa.kelas.map(function (x) { return x.k.nama; }), lama = [];
    if (key) {
      lama = CC.rows(t).filter(function (r) { return r.mapel === m.kode && namaK.indexOf(r.kelas) >= 0 && CC.grupAbsen(r) === key; });
      if (!lama.length) throw CC.galat('NOT_FOUND', 'Pertemuan tidak ditemukan. Muat ulang halaman.');
    } else key = CC.idPendek();
    var w = CC.isoWaktu(), total = {}, ikut = [], ubah = 0;
    sa.kelas.forEach(function (x) {
      if (!x.ampu) return;                                            /* kelas yang bukan ampuan guru ini tidak disentuh */
      var row = lama.filter(function (r) { return r.kelas === x.k.nama; })[0], lamaH = row ? CC.json(row.hadir, {}) : {};
      var ang = CC.anggotaAbsen(x.k, per, row ? [row] : []), dikirim = ang.some(function (s) { return masuk[s.nisn]; }), h = {}, n = 0;
      if (dikirim) ang.forEach(function (s) { var v = masuk[s.nisn] || lamaH[s.nisn] || ''; if (v) { h[s.nisn] = v; n++; } });
      if (!n) { if (row) { CC.env.db.hapus(t, row.id); ubah++; } return; }      /* kelas tidak ikut pertemuan ini */
      var d = { mapel: m.kode, kelas: x.k.nama, tanggal: tgl, materi: materi, hadir: JSON.stringify(h), grup: key, diubah: w };
      if (row) CC.env.db.update(t, row.id, d); else CC.env.db.insert(t, [Object.assign({ id: CC.idPendek(), guru: ctx.u.id, dibuat: w }, d)]);
      Object.keys(h).forEach(function (n2) { total[n2] = h[n2]; }); ikut.push(x.k.nama); ubah++;
    });
    if (!ikut.length) throw CC.galat('VALIDATION', 'Belum ada siswa yang dicatat kehadirannya.');
    var ke = 0; CC.pertemuanAbsen(per, m, namaK).forEach(function (g, i) { if (g.id === key) ke = i + 1; });
    var j = CC.hitungHadir(total), tdk = [['S', 'sakit'], ['I', 'izin'], ['A', 'alpa']].filter(function (x) { return j[x[0]]; }).map(function (x) { return j[x[0]] + ' ' + x[1]; });
    CC.catat(ctx, lama.length ? 'Ubah absensi mapel' : 'Tambah pertemuan', m.kode + ' ' + ikut.join(', ') + ' ' + tgl);
    return { id: key, ke: ke, kelas: ikut, pesan: 'Pertemuan ke-' + ke + ' (' + CC.tglPanjang(tgl) + ')' + (namaK.length > 1 ? ' untuk ' + ikut.join(', ') : '') + ' tersimpan: ' + j.H + ' hadir' + (tdk.length ? ', ' + tdk.join(', ') : '') + '.' };
  });
} };
/* Hapus satu pertemuan (p.id dari absen.daftar). Pertemuan gabungan: hanya baris kelas yang diampu guru ini yang dihapus. */
CC.A['absen.hapus'] = { roles: ['guru'], tulis: true, fn: function (ctx, p) {
  return CC.env.kunci(function () {
    var per = CC.periode(p), t = CC.tabAbsen(per), key = CC.str(p.id);
    var kls = CC.str(p.kelas), tk = CC.str(p.tingkat).toUpperCase(), tkOf = {};
    if (tk) CC.kelasTahun(per.tahun).forEach(function (k) { tkOf[k.nama] = k.tingkat; });
    var rows = key && CC.env.db.ada(t) ? CC.rows(t).filter(function (r) { return CC.grupAbsen(r) === key && (!kls || r.kelas === kls) && (!tk || tkOf[r.kelas] === tk); }) : [];
    if (!rows.length) throw CC.galat('NOT_FOUND', 'Pertemuan tidak ditemukan atau sudah dihapus.');
    var tgl = CC.str(rows[0].tanggal).slice(0, 10), m = CC.mapelByKode(rows[0].mapel) || { kode: rows[0].mapel, nama: rows[0].mapel }, alasan = '', hapus = [];
    rows.forEach(function (r) {
      var sa; try { sa = CC.sasaranAbsen(ctx.u, { kelas: r.kelas }, per, m); } catch (e) { alasan = alasan || e.message; return; }
      if (sa.bisaUbah && sa.kelas[0].ampu) hapus.push(r); else alasan = alasan || sa.alasan;
    });
    if (!hapus.length) throw CC.galat('FORBIDDEN', alasan || 'Anda tidak dapat menghapus pertemuan ini.');
    var nama = hapus.map(function (r) { return r.kelas; });               /* db.hapus mengosongkan objek baris: catat dulu */
    hapus.forEach(function (r) { CC.env.db.hapus(t, r.id); });
    CC.catat(ctx, 'Hapus pertemuan', m.kode + ' ' + nama.join(', ') + ' ' + tgl);
    return { pesan: 'Pertemuan ' + CC.tglPanjang(tgl) + (rows.length > 1 ? ' (' + nama.join(', ') + ')' : '') + ' dihapus.' };
  });
} };

/* =====================================================================
   LEGER & PERINGKAT
   ===================================================================== */
CC.leger = function (kls, per) {
  var mapel = CC.mapelUntukKelas(kls, 'sas'), bobot = {}, kkmUmum = CC.num(CC.set().KKM) || 75, idx = {};
  mapel.forEach(function (m) { bobot[m.kode] = CC.bobotUntuk(per, m.kode, kls); });
  CC.rows(CC.tabNilai(per)).forEach(function (r) { idx[r.nisn + '|' + r.mapel] = r; });
  mapel.forEach(function (m) { CC.timpaRangkum(idx, m, kls, per); });
  var stat = { bawahKKM: 0, kosong: 0 };
  var baris = CC.anggota(kls, per).map(function (s, i) {
    var nilai = {}, selesai = {}, jml = 0, n = 0, lengkap = true, kurang = [];
    mapel.forEach(function (m) {
      var r = idx[s.nisn + '|' + m.kode], h = r ? CC.hitungNA(r, bobot[m.kode]) : { na: null, lengkap: false };
      nilai[m.kode] = h.na; selesai[m.kode] = h.na !== null && !!h.lengkap;
      if (h.na !== null) { jml += h.na; n++; if (h.na < (CC.num(m.kkm) || kkmUmum)) stat.bawahKKM++; }
      if (h.na === null || !h.lengkap) { lengkap = false; kurang.push(m.nama); if (h.na === null) stat.kosong++; }
    });
    return { no: i + 1, nisn: s.nisn, nis: s.nis, nama: s.nama, jk: s.jk, nilai: nilai, selesai: selesai, jumlah: n ? jml : null, rata: n ? CC.bulat2(jml / n) : null, lengkap: lengkap, kurang: kurang };
  });
  CC.peringkatSeri(baris, 'rata');
  var rataList = baris.map(function (b) { return b.rata; }).filter(function (x) { return x !== null; });
  var rataMapel = {}; mapel.forEach(function (m) { rataMapel[m.kode] = CC.rata(baris.map(function (b) { return b.nilai[m.kode]; })); if (rataMapel[m.kode] !== null) rataMapel[m.kode] = CC.bulat2(rataMapel[m.kode]); });
  return {
    kelas: kls.nama, tingkat: kls.tingkat, jurusan: kls.jurusan, wali: CC.namaPengguna(kls.wali), periode: per, semester: CC.semesterAbs(kls.tingkat, per.semester),
    mapel: mapel.map(function (m) { return { kode: m.kode, nama: m.nama, singkat: m.singkat || m.nama, kelompok: CC.str(m.kelompok).toLowerCase() === 'umum' ? 'Umum' : 'Kejuruan', kkm: CC.num(m.kkm) || kkmUmum }; }),
    baris: baris, rataMapel: rataMapel,
    stat: { total: baris.length, rataKelas: rataList.length ? CC.bulat2(CC.rata(rataList)) : null, tertinggi: rataList.length ? Math.max.apply(null, rataList) : null, bawahKKM: stat.bawahKKM, kosong: stat.kosong, lengkap: baris.filter(function (b) { return b.lengkap; }).length, kkm: kkmUmum }
  };
};
/* Peringkat gabungan seluruh kelas satu tingkat (X, XI, atau XII), semua jurusan sekaligus. */
CC.A['peringkat.tingkat'] = { roles: ['wali', 'admin'], fn: function (ctx, p) {
  var per = CC.periode(p), t = CC.str(p.tingkat).toUpperCase();
  if (CC.TINGKAT.indexOf(t) < 0) throw CC.galat('VALIDATION', 'Tingkat harus X, XI, atau XII.');
  var semua = CC.kelasTahun(per.tahun).filter(function (k) { return k.tingkat === t; });
  if (!CC.punya(ctx.u, 'admin')) { var mine = CC.waliDari(ctx.u, per.tahun); if (!semua.some(function (k) { return mine.indexOf(k.nama) >= 0; })) throw CC.galat('FORBIDDEN', 'Anda bukan wali kelas ' + t + '.'); }
  var baris = [], lengkap = 0;
  semua.forEach(function (k) { CC.leger(k, per).baris.forEach(function (b) { b.kelas = k.nama; b.jurusan = k.jurusan; baris.push(b); }); });
  CC.peringkatSeri(baris, 'rata'); baris.forEach(function (b, i) { b.no = i + 1; });
  return { kelas: 'Seluruh kelas ' + t, tingkat: t, gabungan: true, daftarKelas: semua.map(function (k) { return k.nama; }), periode: per, semester: semua.length ? CC.semesterAbs(t, per.semester) : '', baris: baris };
} };
CC.A['leger.tingkat'] = { roles: ['wali', 'admin'], fn: function (ctx, p) {
  var per = CC.periode(p), t = CC.str(p.tingkat).toUpperCase();
  if (CC.TINGKAT.indexOf(t) < 0) throw CC.galat('VALIDATION', 'Tingkat harus X, XI, atau XII.');
  var semua = CC.kelasTahun(per.tahun).filter(function (k) { return k.tingkat === t; });
  if (!CC.punya(ctx.u, 'admin')) { var mine = CC.waliDari(ctx.u, per.tahun); if (!semua.some(function (k) { return mine.indexOf(k.nama) >= 0; })) throw CC.galat('FORBIDDEN', 'Anda bukan wali kelas ' + t + '.'); }
  return { gabungan: true, kelas: 'Seluruh kelas ' + t, tingkat: t, periode: per, daftar: semua.map(function (k) { return CC.leger(k, per); }) };
} };
CC.A['leger.data'] = { roles: ['wali', 'admin'], fn: function (ctx, p) {
  var per = CC.periode(p), kls = CC.kelas(per.tahun, CC.str(p.kelas)); CC.bolehKelas(ctx.u, kls.nama, per);
  return CC.leger(kls, per);
} };

/* =====================================================================
   RAPORT
   ===================================================================== */
CC.kop = function () {
  var s = CC.set();
  return { yayasan: s.NAMA_YAYASAN, sekolah: s.NAMA_SEKOLAH, alamat: s.ALAMAT, telp: s.TELP, web: s.WEBSITE, email: s.EMAIL_SEKOLAH, npsn: s.NPSN,
    logoKiri: s.LOGO_KIRI, logoKanan: s.LOGO_KANAN, watermark: s.WATERMARK, judul: s.JUDUL_RAPORT, subjudul: s.SUBJUDUL_RAPORT, kertas: s.KERTAS, kota: s.KOTA_TTD,
    kepsek: s.KEPSEK, nipKepsek: s.NIP_KEPSEK, tglRaport: s.TGL_RAPORT, tampilPeringkat: s.TAMPIL_PERINGKAT === 'on' };
};
CC.raportKelas = function (kls, per) {
  var lg = CC.leger(kls, per), rap = CC.statusRaport(per, kls.nama), cp = {}, s = CC.set(), faseCP = '';
  CC.rows('CapaianPembelajaran').forEach(function (r) { if (r.tahun === per.tahun && r.semester === per.semester && r.tingkat === kls.tingkat) { cp[r.mapel] = r.deskripsi; if (!faseCP && r.fase) faseCP = r.fase; } });
  var jm = CC.jurusanMap(), wali = CC.pengguna(kls.wali) || {}, sis = {};
  CC.anggota(kls, per).forEach(function (x) { sis[x.nisn] = x; });
  var cpKosong = lg.mapel.filter(function (m) { return !cp[m.kode]; }).map(function (m) { return m.nama; });
  var siswa = lg.baris.map(function (b) {
    var r = rap[b.nisn] || {}, kel = {};
    lg.mapel.forEach(function (m) {
      var g = m.kelompok === 'Umum' ? 'A. Kelompok Mata Pelajaran Umum' : 'B. Kelompok Mata Pelajaran Kejuruan';
      (kel[g] = kel[g] || []).push({ nama: m.nama, na: b.nilai[m.kode], capaian: CC.kalimatCP(b.nilai[m.kode], m.kkm, cp[m.kode], b.nama) });
    });
    var kurang = b.kurang.slice(); /* absensi yang belum diisi dianggap 0 (hadir penuh), tidak menghalangi cetak */ if (cpKosong.length) kurang.push('Capaian: ' + cpKosong.join(', '));
    return {
      nisn: b.nisn, nis: b.nis, nama: b.nama, kelas: kls.nama, tingkat: kls.tingkat, fase: faseCP || CC.fase(kls.tingkat), semester: lg.semester, semesterLabel: per.semester,
      tahun: per.tahun, jurusan: kls.jurusan, keahlian: jm[kls.jurusan] || kls.jurusan,
      kelompok: Object.keys(kel).sort().map(function (k) { return { nama: k, mapel: kel[k] }; }),
      jumlah: b.jumlah, rata: b.rata, peringkat: b.peringkat, jumlahSiswa: lg.baris.length,
      ekskul: CC.json(r.ekskul, []), prestasi: CC.json(r.prestasi, []),
      absen: { sakit: CC.num(r.sakit) || 0, izin: CC.num(r.izin) || 0, alpa: CC.num(r.alpa) || 0 },
      catatan: r.catatan || '', keputusan: r.keputusan || '', status: r.status || 'draft', terbit: r.terbit || '', pdf: r.pdf || '',
      siap: kurang.length === 0, kurang: kurang
    };
  });
  return { kop: CC.kop(), kelas: kls.nama, periode: per, wali: { nama: wali.nama || CC.namaPengguna(kls.wali) || '', nip: wali.nip || '' }, genap: per.semester === 'Genap', siswa: siswa, bisaTerbit: per.aktif };
};
/* ---------- SAMPUL (cover) RAPORT */
/* Bidang, program, dan konsentrasi keahlian per kode jurusan (Spektrum Keahlian SMK). Admin bisa mengubahnya di Pengaturan > Raport. */
CC.KEAHLIAN_BAWAAN = {
  DKV: ['Seni dan Ekonomi Kreatif', 'Desain Komunikasi Visual', 'Desain Komunikasi Visual ( DKV )'],
  TKJ: ['Teknologi Informasi', 'Teknik Jaringan Komputer dan Telekomunikasi', 'Teknik Komputer dan Jaringan ( TKJ )'],
  AKL: ['Bisnis dan Manajemen', 'Akuntansi dan Keuangan Lembaga', 'Akuntansi Keuangan Lembaga ( AKL )'],
  AK: ['Bisnis dan Manajemen', 'Akuntansi dan Keuangan Lembaga', 'Akuntansi ( AK )']
};
CC.keahlianSampul = function (kode, asli) {
  var jm = CC.jurusanMap(), simpan = CC.json(CC.set().SAMPUL_KEAHLIAN, {}) || {}, k = CC.str(kode), x = simpan[k] || (asli && simpan[asli]) || null;
  if (x && (x.bidang || x.program || x.konsentrasi)) return { kode: k, nama: jm[k] || k, bidang: CC.str(x.bidang), program: CC.str(x.program), konsentrasi: CC.str(x.konsentrasi) };
  var b = CC.KEAHLIAN_BAWAAN[k] || (asli && CC.KEAHLIAN_BAWAAN[asli]), nm = jm[k] || (asli && jm[asli]) || k;
  return { kode: k, nama: nm, bidang: b ? b[0] : '', program: b ? b[1] : nm, konsentrasi: b ? b[2] : (nm + (k && k !== nm ? ' ( ' + k + ' )' : '')) };
};
CC.keahlianSemua = function () { return Object.keys(CC.jurusanMap()).map(function (k) { return CC.keahlianSampul(k); }); };
CC.A['sampul.kelas'] = { roles: ['wali', 'admin'], fn: function (ctx, p) {
  var per = CC.periode(p), kls = CC.kelas(per.tahun, CC.str(p.kelas)); CC.bolehKelas(ctx.u, kls.nama, per);
  var s = CC.set();
  return {
    sampul: { logo: s.LOGO_SAMPUL || s.LOGO_KIRI, logoSendiri: !!s.LOGO_SAMPUL, sekolah: s.SAMPUL_SEKOLAH || s.NAMA_SEKOLAH, npsn: s.SAMPUL_NPSN || s.NPSN, alamat: s.SAMPUL_ALAMAT || s.ALAMAT, kementerian: s.SAMPUL_KEMENTERIAN },
    kelas: kls.nama, periode: per, keahlian: CC.keahlianSampul(kls.jurusan, kls.jurusanAsli),
    siswa: CC.anggota(kls, per).map(function (x) { return { nisn: CC.str(x.nisn), nis: CC.str(x.nis), nama: CC.str(x.nama), kelas: kls.nama }; })
  };
} };
CC.A['raport.kelas'] = { roles: ['wali', 'admin'], fn: function (ctx, p) {
  var per = CC.periode(p), kls = CC.kelas(per.tahun, CC.str(p.kelas)); CC.bolehKelas(ctx.u, kls.nama, per);
  return CC.raportKelas(kls, per);
} };
CC.A['raport.terbit'] = { roles: ['wali', 'admin'], tulis: true, fn: function (ctx, p) {
  var daftar = (p.nisn || []).map(CC.str).filter(Boolean);
  if (!daftar.length) throw CC.galat('VALIDATION', 'Pilih siswa yang raportnya akan diterbitkan.');
  return CC.env.kunci(function () {
    var per = CC.periode({}), kls = CC.kelas(per.tahun, CC.str(p.kelas)); CC.bolehKelas(ctx.u, kls.nama, per);
    var t = CC.tabRaport(per); CC.pastikan(t, 'Raport_P');
    var data = CC.raportKelas(kls, per), siap = {}, n = 0, belum = [];
    data.siswa.forEach(function (s) { siap[s.nisn] = s; });
    daftar.forEach(function (nisn) {
      var s = siap[nisn]; if (!s) return;
      if (!s.siap && !p.paksa) { belum.push(s.nama); return; }
      var ada = CC.env.db.get(t, nisn), d = { status: 'terbit', terbit: CC.isoWaktu(), oleh: ctx.u.id, diubah: CC.isoWaktu() };
      if (!ada) d = Object.assign(CC.rapBaru(kls, per, nisn), d);
      CC.upsert(t, nisn, d); n++;
    });
    CC.catat(ctx, 'Terbitkan raport', kls.nama + ' (' + n + ' siswa)');
    return { diterbitkan: n, belum: belum, pesan: n + ' raport diterbitkan.' + (belum.length ? ' ' + belum.length + ' belum lengkap.' : '') };
  });
} };
CC.A['raport.bukaKunci'] = { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  return CC.env.kunci(function () {
    var per = CC.periode({}), t = CC.tabRaport(per); if (!CC.env.db.ada(t)) return { dibuka: 0 };
    var n = 0;
    (p.nisn || []).forEach(function (nisn) { var r = CC.env.db.get(t, CC.str(nisn)); if (r && r.status === 'terbit' && r.kelas === p.kelas) { CC.env.db.update(t, r.id, { status: 'draft', diubah: CC.isoWaktu() }); n++; } });
    CC.catat(ctx, 'Buka kunci raport', p.kelas + ' (' + n + ' siswa)');
    return { dibuka: n, pesan: n + ' raport dibuka kembali untuk perbaikan.' };
  });
} };
CC.A['raport.arsip'] = { roles: ['wali', 'admin'], tulis: true, fn: function (ctx, p) {
  var per = CC.periode({}), kls = CC.kelas(per.tahun, CC.str(p.kelas)); CC.bolehKelas(ctx.u, kls.nama, per);
  var berkas = (p.berkas || []).slice(0, 8), hasil = {};
  berkas.forEach(function (b) {                              // tulis Drive DI LUAR kunci
    if (!/^[A-Za-z0-9+/=]+$/.test(String(b.b64 || '')) || String(b.b64).length > 2e6) return;
    hasil[b.nisn] = CC.env.simpanBerkas(['Raport', per.tahun.replace('/', '-') + ' ' + per.semester, kls.nama], CC.str(b.nama).replace(/[^\w .()-]/g, '') || (b.nisn + '.pdf'), b.b64, 'application/pdf');
  });
  return CC.env.kunci(function () {
    var t = CC.tabRaport(per); CC.pastikan(t, 'Raport_P');
    Object.keys(hasil).forEach(function (nisn) { if (hasil[nisn] && CC.env.db.get(t, nisn)) CC.env.db.update(t, nisn, { pdf: hasil[nisn] }); });
    return { diarsip: Object.keys(hasil).length };
  });
} };

/* =====================================================================
   STS / UTS (Sumatif Tengah Semester)
   Nilai STS memakai baris nilai yang sama dengan SAS: UH/Tugas ke-1..n (n diatur guru, tab Atur_) dan kolom uts (= STS),
   sehingga nilai yang sudah diisi saat STS langsung terbawa, dan terkunci, di Input Nilai SAS.
   Kehadiran STS disimpan terpisah di tab STS_<periode>. Kelas XII tidak memiliki STS semester Genap.
   ===================================================================== */
CC.adaSts = function (tingkat, semester) { return !(tingkat === 'XII' && semester === 'Genap'); };
CC.wajibSts = function (kls, per) { if (!CC.adaSts(kls.tingkat, per.semester)) throw CC.galat('VALIDATION', 'Kelas XII tidak memiliki STS di semester Genap.'); };
/* Ekstrakurikuler raport STS: diisi wali di STS › Kehadiran & Ekskul (kolom ekskul tab STS_).
   Selama belum pernah diisi di STS, memakai ekskul dari Kehadiran & Catatan SAS (bila ada). */
CC.EKSKUL_STS_MAKS = 6;
CC.ekskulSts = function (a, rap) {
  var sendiri = !!a && CC.str(a.ekskul) !== '', l = sendiri ? CC.json(a.ekskul, []) : CC.json((rap || {}).ekskul, []);
  return { sendiri: sendiri, list: (Array.isArray(l) ? l : []).map(function (e) { return { nama: CC.str(e && e.nama), ket: sendiri ? CC.str(e.ket) : '' }; }).filter(function (e) { return e.nama; }) };
};
CC.A['sts.absensi.daftar'] = { roles: ['wali', 'admin'], fn: function (ctx, p) {
  var per = CC.periode(p), kls = CC.kelas(per.tahun, CC.str(p.kelas));
  CC.bolehKelas(ctx.u, kls.nama, per);
  var ada = CC.adaSts(kls.tingkat, per.semester), idx = {}, rap = CC.statusRaport(per, kls.nama);
  CC.rows(CC.tabSts(per)).forEach(function (r) { if (r.kelas === kls.nama) idx[r.nisn] = r; });
  var bisa = ada && per.aktif && CC.waliDari(ctx.u, per.tahun).indexOf(kls.nama) >= 0;
  var baris = CC.anggota(kls, per).map(function (s, i) {
    var r = idx[s.nisn] || {}, ek = CC.ekskulSts(idx[s.nisn], rap[s.nisn]);
    return { no: i + 1, nisn: s.nisn, nis: s.nis, nama: s.nama, jk: s.jk, sakit: CC.num(r.sakit), izin: CC.num(r.izin), alpa: CC.num(r.alpa), terisi: r.sakit !== undefined && r.sakit !== '',
      ekskul: ek.list, ekskulSts: ek.sendiri, diubah: r.diubah || '' };
  });
  return { kelas: kls.nama, tingkat: kls.tingkat, periode: per, sts: true, adaSts: ada, bisaUbah: bisa, ekskulDaftar: CC.daftar(CC.set().EKSKUL_DAFTAR), baris: baris };
} };
/* Simpan ekstrakurikuler STS satu siswa (p.nisn), atau p.semua: tambahkan daftar ekskul ini ke seluruh siswa kelas
   (ekskul lain yang sudah diisi tetap; ekskul bernama sama diperbarui keterangannya). */
CC.A['sts.ekskul.simpan'] = { roles: ['wali'], tulis: true, fn: function (ctx, p) {
  var lihat = {}, ek = (p.ekskul || []).slice(0, CC.EKSKUL_STS_MAKS).map(function (e) { return { nama: CC.str(e && e.nama).slice(0, 60), ket: CC.str(e && e.ket).slice(0, 40) }; })
    .filter(function (e) { if (!e.nama || lihat[e.nama.toLowerCase()]) return false; lihat[e.nama.toLowerCase()] = 1; return true; });
  var semua = !!p.semua;
  if (semua && !ek.length) throw CC.galat('VALIDATION', 'Pilih minimal satu ekstrakurikuler untuk diterapkan ke seluruh siswa.');
  return CC.env.kunci(function () {
    var per = CC.periode({}), kls = CC.kelas(per.tahun, CC.str(p.kelas)); CC.wajibWali(ctx.u, kls.nama, per); CC.wajibSts(kls, per);
    var t = CC.tabSts(per); CC.pastikan(t, 'STS_P');
    var ang = CC.anggota(kls, per), target = semua ? ang : ang.filter(function (x) { return x.nisn === CC.str(p.nisn); });
    if (!target.length) throw CC.galat('NOT_FOUND', 'Siswa tidak ada di kelas ini.');
    var rap = CC.statusRaport(per, kls.nama), waktu = CC.isoWaktu(), smt = CC.semesterAbs(kls.tingkat, per.semester);
    target.forEach(function (x) {
      var list = ek;
      if (semua) {
        list = CC.ekskulSts(CC.env.db.get(t, x.nisn), rap[x.nisn]).list;
        ek.forEach(function (e) { var i = 0; while (i < list.length && list[i].nama.toLowerCase() !== e.nama.toLowerCase()) i++; if (i < list.length) list[i] = e; else if (list.length < CC.EKSKUL_STS_MAKS) list.push(e); });
      }
      CC.upsert(t, x.nisn, { nisn: x.nisn, kelas: kls.nama, semester: smt, ekskul: JSON.stringify(list), oleh: ctx.u.id, diubah: waktu });
    });
    CC.catat(ctx, 'Simpan ekskul STS', semua ? kls.nama + ' (' + target.length + ' siswa: ' + ek.map(function (e) { return e.nama; }).join(', ') + ')' : target[0].nama + ' · ' + kls.nama);
    return { disimpan: target.length, pesan: semua ? 'Ekstrakurikuler ditambahkan ke ' + target.length + ' siswa ' + kls.nama + '.' : 'Ekstrakurikuler STS ' + target[0].nama + ' tersimpan.' };
  });
} };
CC.A['sts.absensi.simpan'] = { roles: ['wali'], tulis: true, fn: function (ctx, p) {
  var salah = {}, baris = (p.baris || []).slice(0, 80).map(function (b) {
    var o = { nisn: CC.str(b.nisn) };
    ['sakit', 'izin', 'alpa'].forEach(function (k) { var n = CC.num(b[k]); if (n === null) n = 0; if (n < 0 || n > 200 || Math.round(n) !== n) salah[b.nisn + '.' + k] = 'Bilangan bulat 0–200.'; o[k] = n; });
    return o;
  });
  if (!baris.length) throw CC.galat('VALIDATION', 'Tidak ada data kehadiran yang diubah.');
  if (Object.keys(salah).length) throw CC.galat('VALIDATION', 'Periksa jumlah hari ketidakhadiran.', salah);
  return CC.env.kunci(function () {
    var per = CC.periode({}), kls = CC.kelas(per.tahun, CC.str(p.kelas)); CC.wajibWali(ctx.u, kls.nama, per); CC.wajibSts(kls, per);
    var t = CC.tabSts(per); CC.pastikan(t, 'STS_P');
    var ang = {}; CC.anggota(kls, per).forEach(function (s) { ang[s.nisn] = 1; });
    var n = 0;
    baris.forEach(function (b) {
      if (!ang[b.nisn]) return;
      CC.upsert(t, b.nisn, { nisn: b.nisn, kelas: kls.nama, semester: CC.semesterAbs(kls.tingkat, per.semester), sakit: b.sakit, izin: b.izin, alpa: b.alpa, oleh: ctx.u.id, diubah: CC.isoWaktu() }); n++;
    });
    CC.catat(ctx, 'Simpan kehadiran STS', kls.nama + ' (' + n + ' siswa)');
    return { disimpan: n, pesan: 'Kehadiran STS ' + n + ' siswa tersimpan.' };
  });
} };
/* ---------- susunan mapel raport STS
   Judul kelompok (kolom Mapel.induk) yang berakhir "Keahlian", mis. "Konsentrasi Keahlian", otomatis ditambah nama keahlian
   kelas: "Konsentrasi Keahlian Akuntansi". Judul lain dicetak apa adanya. */
CC.namaKeahlianSts = function (kls) {
  var kh = CC.keahlianSampul(kls.jurusan, kls.jurusanAsli);
  return CC.str(kh.konsentrasi).replace(/\s*\([^)]*\)\s*$/, '').trim() || kh.nama || kls.jurusan;
};
CC.judulInduk = function (induk, kls) {
  var t = CC.str(induk).replace(/\s+/g, ' ').trim(); if (!t) return '';
  return kls && /keahlian$/i.test(t) ? t + ' ' + CC.namaKeahlianSts(kls) : t;
};
/* Per kelompok (Umum, Kejuruan): mapel dengan judul induk yang sama dikumpulkan di posisi anggota pertamanya
   → "5. Dasar-dasar Program Keahlian Akuntansi" lalu "a. Ekonomi Bisnis", "b. …". Judul induk yang hanya punya
   satu anggota di kelas itu tampil sebagai mapel biasa. Hasil: salinan mapel + kelompokSts, noSts, subSts, indukSts. */
CC.susunSts = function (mapel, kls) {
  var out = [];
  ['Umum', 'Kejuruan'].forEach(function (g) {
    var isi = mapel.filter(function (m) { return (CC.str(m.kelompok).toLowerCase() === 'umum' ? 'Umum' : 'Kejuruan') === g; })
      .map(function (m) { var j = CC.judulInduk(m.induk, kls); return Object.assign({}, m, { kelompokSts: g, indukSts: j, _k: CC.norm(j) }); });
    var hit = {}; isi.forEach(function (m) { if (m._k) hit[m._k] = (hit[m._k] || 0) + 1; });
    isi.forEach(function (m) { if (m._k && hit[m._k] < 2) { m.indukSts = ''; m._k = ''; } });
    var sudah = {}, no = 0;
    isi.forEach(function (m) {
      if (!m._k) { no++; m.noSts = no; m.subSts = ''; out.push(m); return; }
      if (sudah[m._k]) return;
      sudah[m._k] = 1; no++;
      var judul = m.indukSts, k = m._k;
      isi.filter(function (x) { return x._k === k; }).forEach(function (x, i) { x.noSts = no; x.subSts = String.fromCharCode(97 + i); x.indukSts = judul; out.push(x); });
    });
  });
  out.forEach(function (m) { delete m._k; });
  return out;
};
/* Data satu kelas untuk Leger Nilai STS dan Cetak Raport STS */
CC.stsKelas = function (kls, per) {
  var s = CC.set(), kkmUmum = CC.num(s.KKM) || 75, idx = {}, abs = {}, rap = CC.statusRaport(per, kls.nama);
  CC.rows(CC.tabNilai(per)).forEach(function (r) { idx[r.nisn + '|' + r.mapel] = r; });
  CC.rows(CC.tabSts(per)).forEach(function (r) { if (r.kelas === kls.nama) abs[r.nisn] = r; });
  var pas = function (a, n) { a = a.slice(0, n); while (a.length < n) a.push(null); return a; };
  var mapel = CC.susunSts(CC.mapelUntukKelas(kls, 'sts'), kls).map(function (m) { var sk = CC.stsKolom(per, m.kode, kls.nama); return { kode: m.kode, nama: m.nama, singkat: m.singkat || m.nama, kelompok: m.kelompokSts, kkm: CC.num(m.kkm) || kkmUmum, nUh: sk.uh, nTugas: sk.tugas, no: m.noSts, sub: m.subSts, induk: m.indukSts }; });
  var kolom = { uh: 1, tugas: 1 }; mapel.forEach(function (m) { kolom.uh = Math.max(kolom.uh, m.nUh); kolom.tugas = Math.max(kolom.tugas, m.nTugas); });
  var stat = { bawahKKM: 0, kosong: 0, lengkap: 0 }, semuaSts = [];
  var siswa = CC.anggota(kls, per).map(function (x, i) {
    var nilai = {}, kurang = [], jml = 0, n = 0;
    mapel.forEach(function (m) {
      var r = idx[x.nisn + '|' + m.kode] || {}, v = { uh: pas(CC.pecah(r.uh), m.nUh), tugas: pas(CC.pecah(r.tugas), m.nTugas), sts: CC.num(r.uts) };
      var isi = v.uh.concat(v.tugas, [v.sts]).filter(function (z) { return z !== null; });
      v.rata = isi.length ? Math.round(CC.rata(isi)) : null;          /* sama dengan kolom Rata-rata di Input Nilai STS */
      nilai[m.kode] = v; if (v.rata !== null) { jml += v.rata; n++; }
      if (v.sts === null) { kurang.push(m.nama); stat.kosong++; } else { semuaSts.push(v.sts); if (v.sts < m.kkm) stat.bawahKKM++; }
    });
    if (!kurang.length) stat.lengkap++;
    var a = abs[x.nisn] || {};
    return { no: i + 1, nisn: CC.str(x.nisn), nis: CC.str(x.nis), nama: x.nama, jk: x.jk, nilai: nilai,
      absen: { sakit: CC.num(a.sakit) || 0, izin: CC.num(a.izin) || 0, alpa: CC.num(a.alpa) || 0 }, absenTerisi: a.sakit !== undefined && a.sakit !== '',
      ekskul: CC.ekskulSts(abs[x.nisn], rap[x.nisn]).list, jumlah: n ? jml : null, rata: n ? CC.bulat2(jml / n) : null, lengkap: !kurang.length, kurang: kurang };
  });
  CC.peringkatSeri(siswa, 'rata');
  var wali = CC.pengguna(kls.wali) || {};
  return {
    kelas: kls.nama, tingkat: kls.tingkat, jurusan: kls.jurusan, periode: per, semester: CC.semesterAbs(kls.tingkat, per.semester), fase: CC.fase(kls.tingkat), adaSts: CC.adaSts(kls.tingkat, per.semester),
    kop: { sekolah: s.NAMA_SEKOLAH, alamat: s.STS_ALAMAT, judul: s.STS_JUDUL, subjudul: s.STS_SUBJUDUL, kota: s.KOTA_TTD, tglRaport: s.TGL_RAPORT_STS, kepsek: s.KEPSEK, nipKepsek: s.NIP_KEPSEK, kertas: s.STS_KERTAS },
    keahlian: CC.keahlianSampul(kls.jurusan, kls.jurusanAsli), wali: { nama: wali.nama || CC.namaPengguna(kls.wali) || '', nip: wali.nip || '' },
    mapel: mapel, kolom: kolom, siswa: siswa,
    stat: { total: siswa.length, lengkap: stat.lengkap, kosong: stat.kosong, bawahKKM: stat.bawahKKM, kkm: kkmUmum, rataSts: semuaSts.length ? CC.bulat2(CC.rata(semuaSts)) : null }
  };
};
CC.A['sts.kelas'] = { roles: ['wali', 'admin'], fn: function (ctx, p) {
  var per = CC.periode(p), kls = CC.kelas(per.tahun, CC.str(p.kelas)); CC.bolehKelas(ctx.u, kls.nama, per);
  return CC.stsKelas(kls, per);
} };
/* Peringkat STS satu kelas (p.kelas) atau gabungan satu tingkat (p.tingkat).
   Dasar: rata-rata nilai STS per mapel (rata-rata UH, Tugas, dan STS yang terisi), lalu dirata-rata untuk semua mapel. */
CC.A['sts.peringkat'] = { roles: ['wali', 'admin'], fn: function (ctx, p) {
  var per = CC.periode(p), t = CC.str(p.tingkat).toUpperCase(), gab = !!t, semua;
  if (gab) {
    if (CC.TINGKAT.indexOf(t) < 0) throw CC.galat('VALIDATION', 'Tingkat harus X, XI, atau XII.');
    semua = CC.kelasTahun(per.tahun).filter(function (k) { return k.tingkat === t; });
    if (!CC.punya(ctx.u, 'admin')) { var mine = CC.waliDari(ctx.u, per.tahun); if (!semua.some(function (k) { return mine.indexOf(k.nama) >= 0; })) throw CC.galat('FORBIDDEN', 'Anda bukan wali kelas ' + t + '.'); }
  } else { var kls = CC.kelas(per.tahun, CC.str(p.kelas)); CC.bolehKelas(ctx.u, kls.nama, per); semua = [kls]; t = kls.tingkat; }
  if (!CC.adaSts(t, per.semester)) throw CC.galat('VALIDATION', 'Kelas XII tidak memiliki STS di semester Genap.');
  var baris = [];
  semua.forEach(function (k) { CC.stsKelas(k, per).siswa.forEach(function (x) { baris.push({ nisn: x.nisn, nis: x.nis, nama: x.nama, kelas: k.nama, jurusan: k.jurusan, jumlah: x.jumlah, rata: x.rata, lengkap: x.lengkap, kurang: x.kurang, peringkat: x.peringkat }); }); });
  if (gab) CC.peringkatSeri(baris, 'rata');
  baris.forEach(function (b, i) { b.no = i + 1; });
  return { sts: true, gabungan: gab, kelas: gab ? 'Seluruh kelas ' + t : semua[0].nama, tingkat: t, daftarKelas: semua.map(function (k) { return k.nama; }), periode: per, semester: CC.semesterAbs(t, per.semester), baris: baris };
} };
CC.A['sts.tingkat'] = { roles: ['wali', 'admin'], fn: function (ctx, p) {
  var per = CC.periode(p), t = CC.str(p.tingkat).toUpperCase();
  if (CC.TINGKAT.indexOf(t) < 0) throw CC.galat('VALIDATION', 'Tingkat harus X, XI, atau XII.');
  if (!CC.adaSts(t, per.semester)) throw CC.galat('VALIDATION', 'Kelas XII tidak memiliki STS di semester Genap.');
  var semua = CC.kelasTahun(per.tahun).filter(function (k) { return k.tingkat === t; });
  if (!CC.punya(ctx.u, 'admin')) { var mine = CC.waliDari(ctx.u, per.tahun); if (!semua.some(function (k) { return mine.indexOf(k.nama) >= 0; })) throw CC.galat('FORBIDDEN', 'Anda bukan wali kelas ' + t + '.'); }
  return { gabungan: true, kelas: 'Seluruh kelas ' + t, tingkat: t, periode: per, adaSts: true, daftar: semua.map(function (k) { return CC.stsKelas(k, per); }) };
} };

/* =====================================================================
   DASHBOARD
   ===================================================================== */
CC.agenda = function (u) {
  var hari = CC.isoTgl(), list = CC.rows('Agenda').filter(function (a) { var x = CC.daftar(a.untuk); return !x.length || x.indexOf('semua') >= 0 || u.peran.some(function (r) { return x.indexOf(r) >= 0; }); })
    .map(function (a) { return { tanggal: a.tanggal, jam: a.jam, judul: a.judul, tempat: a.tempat, hariIni: a.tanggal === hari }; })
    .sort(function (a, b) { return (a.tanggal + a.jam).localeCompare(b.tanggal + b.jam); });
  var s = CC.set(); if (s.BATAS_INPUT) list.push({ tanggal: s.BATAS_INPUT, jam: '23:59', judul: 'Batas akhir input nilai', tempat: 'E-Raport', hariIni: s.BATAS_INPUT === hari, batas: true });
  return list;
};
CC.A['dash.guru'] = { roles: ['guru'], fn: function (ctx) {
  var per = CC.periode({}), idx = {};
  CC.rows(CC.tabNilai(per)).forEach(function (r) { idx[r.nisn + '|' + r.mapel] = r; });
  var cp = {}; CC.rows('CapaianPembelajaran').forEach(function (r) { if (r.tahun === per.tahun && r.semester === per.semester && CC.str(r.deskripsi)) cp[r.mapel + '|' + r.tingkat] = 1; });
  var kelasT = {}; CC.kelasTahun(per.tahun).forEach(function (k) { kelasT[k.nama] = k; });
  var siswaUnik = {}, belum = 0, total = 0, dinilai = 0, cpBelum = {}, abN = {};
  CC.rows(CC.tabAbsen(per)).forEach(function (r) { var o = abN[r.mapel + '|' + r.kelas] = abN[r.mapel + '|' + r.kelas] || { n: 0, t: '' }; o.n++; if (CC.str(r.tanggal) > o.t) o.t = CC.str(r.tanggal).slice(0, 10); });
  var tugas = CC.mengajar(ctx.u, per.tahun).map(function (x) {
    var k = kelasT[x.kelas], m = CC.mapelByKode(x.mapel); if (!k || !m) return null;
    var ang = CC.anggota(k, per), nil = [], lengkap = 0, bobot = CC.bobotUntuk(per, m.kode, k), stsSaja = !CC.diSas(m), rk = stsSaja ? null : CC.timpaRangkum(idx, m, k, per);
    ang.forEach(function (s) {
      siswaUnik[s.nisn] = 1; var r = idx[s.nisn + '|' + m.kode], h;
      if (stsSaja) { var isi = r ? CC.pecah(r.uh).concat(CC.pecah(r.tugas), [CC.num(r.uts)]).filter(function (z) { return z !== null; }) : []; h = { na: isi.length ? Math.round(CC.rata(isi)) : null, lengkap: !!r && CC.num(r.uts) !== null }; }   /* mapel STS saja: lengkap = nilai STS terisi */
      else h = r ? CC.hitungNA(r, bobot) : { na: null };
      if (h.na !== null) nil.push(h.na); if (h.lengkap) lengkap++;
    });
    total += ang.length; dinilai += lengkap; belum += ang.length - lengkap;
    if (!stsSaja && !cp[m.kode + '|' + k.tingkat]) cpBelum[m.kode + '|' + k.tingkat] = m.nama + ' (' + k.tingkat + ')';
    var ab = abN[m.kode + '|' + k.nama] || { n: 0, t: '' };
    return { mapel: m.kode, mapelNama: m.nama, kelas: k.nama, siswa: ang.length, pertemuan: ab.n, absenTerakhir: ab.t, lengkap: lengkap, rata: nil.length ? CC.bulat2(CC.rata(nil)) : null, tertinggi: nil.length ? Math.max.apply(null, nil) : null, kunci: CC.benar(k.kunci), kunciSts: CC.benar(k.kunciSts), raport: CC.raportMapel(m), induk: CC.str(m.induk), rangkum: rk ? rk.sumber.length : 0 };
  }).filter(Boolean);
  var kelasN = {}; tugas.forEach(function (t) { kelasN[t.kelas] = 1; });
  return { periode: per, kartu: { kelas: Object.keys(kelasN).length, siswa: Object.keys(siswaUnik).length, belum: belum, cpBelum: Object.keys(cpBelum).length }, tugas: tugas,
    progres: { dinilai: dinilai, total: total }, cpBelum: Object.keys(cpBelum).map(function (k) { return cpBelum[k]; }), agenda: CC.agenda(ctx.u) };
} };
CC.A['dash.wali'] = { roles: ['wali'], fn: function (ctx, p) {
  var per = CC.periode({}), daftar = CC.waliDari(ctx.u, per.tahun);
  if (!daftar.length) return { periode: per, kelas: null, daftar: [] };
  var nama = daftar.indexOf(p.kelas) >= 0 ? p.kelas : daftar[0], kls = CC.kelas(per.tahun, nama);
  var lg = CC.leger(kls, per), rap = CC.statusRaport(per, kls.nama), pen = CC.penugasan(per.tahun);
  var guruDari = function (kode) { return pen.filter(function (x) { return x.mapel === kode && x.kelas === kls.nama; }).map(function (x) { return CC.namaPengguna(x.guru); }).join(', ') || 'Belum ada pengampu'; };
  var mapel = lg.mapel.map(function (m) {                /* terisi = siswa yang nilainya lengkap (Tugas, UH, STS, SAS), sama dengan syarat raport siap cetak */
    var lengkap = lg.baris.filter(function (b) { return b.selesai[m.kode]; }).length, ada = lg.baris.filter(function (b) { return b.nilai[m.kode] !== null; }).length;
    return { kode: m.kode, nama: m.nama, guru: guruDari(m.kode), terisi: lengkap, sebagian: ada - lengkap, total: lg.baris.length };
  });
  var sts = null;
  if (CC.adaSts(kls.tingkat, per.semester)) {              /* status nilai STS per mapel raport STS (nilai STS terisi) */
    var sk = CC.stsKelas(kls, per);
    sts = { lengkap: sk.stat.lengkap, total: sk.siswa.length, absen: sk.siswa.filter(function (x) { return x.absenTerisi; }).length,
      mapel: sk.mapel.map(function (m) { return { kode: m.kode, nama: m.nama, sub: m.sub ? m.no + m.sub : '', induk: m.sub ? m.induk : '', guru: guruDari(m.kode), terisi: sk.siswa.filter(function (x) { return x.nilai[m.kode].sts !== null; }).length, total: sk.siswa.length }; }) };
  }
  var absen = lg.baris.length;
  var terbit = lg.baris.filter(function (b) { var r = rap[b.nisn]; return r && r.status === 'terbit'; }).length;
  var data = CC.raportKelas(kls, per), siap = data.siswa.filter(function (s) { return s.siap; }).length;
  return { periode: per, kelas: kls.nama, daftar: daftar, kartu: { siswa: lg.baris.length, mapelLengkap: mapel.filter(function (m) { return m.total && m.terisi === m.total; }).length, mapel: mapel.length, absen: absen, siap: siap, terbit: terbit },
    mapel: mapel, sts: sts, rataKelas: lg.stat.rataKelas, agenda: CC.agenda(ctx.u) };
} };
CC.A['dash.admin'] = { roles: ['admin'], fn: function (ctx) {
  var per = CC.periode({}), siswa = CC.rows('Siswa').filter(function (s) { return CC.benar(s.aktif === '' ? 'ya' : s.aktif); });
  var jurK = {}; var pj = CC.jurusanMap(); CC.kelasTahun(per.tahun).forEach(function (k) { jurK[k.nama] = CC.jurusanKelas(k, pj); });
  var perJur = {}, perKelas = {}; siswa.forEach(function (s) { var jr = jurK[s.kelas] || s.jurusan; perJur[jr] = (perJur[jr] || 0) + 1; perKelas[s.kelas] = (perKelas[s.kelas] || 0) + 1; });
  var rap = CC.rows(CC.tabRaport(per)), terbit = rap.filter(function (r) { return r.status === 'terbit'; }).length;
  var cp = {}; CC.rows('CapaianPembelajaran').forEach(function (r) { if (r.tahun === per.tahun && r.semester === per.semester && CC.str(r.deskripsi)) cp[r.mapel + '|' + r.tingkat] = 1; });
  var kelas = CC.kelasTahun(per.tahun), butuhCP = {};
  kelas.forEach(function (k) { CC.mapelUntukKelas(k, 'sas').forEach(function (m) { if (!cp[m.kode + '|' + k.tingkat]) butuhCP[m.kode + '|' + k.tingkat] = 1; }); });
  var idx = {}; CC.rows(CC.tabNilai(per)).forEach(function (r) { idx[r.nisn + '|' + r.mapel] = r; });
  var stat = {};
  kelas.forEach(function (k) {
    var ang = siswa.filter(function (s) { return s.kelas === k.nama; });
    CC.mapelUntukKelas(k).forEach(function (m) {
      var st = stat[m.kode] = stat[m.kode] || { kode: m.kode, nama: m.nama, total: 0, lengkap: 0, guru: {} }, bobot = CC.bobotUntuk(per, m.kode, k);
      CC.timpaRangkum(idx, m, k, per);
      ang.forEach(function (s) { st.total++; var r = idx[s.nisn + '|' + m.kode]; if (r && (CC.diSas(m) ? CC.hitungNA(r, bobot).lengkap : CC.num(r.uts) !== null)) st.lengkap++; });
      CC.penugasan(per.tahun).forEach(function (x) { if (x.mapel === m.kode && x.kelas === k.nama) st.guru[CC.namaPengguna(x.guru)] = 1; });
    });
  });
  var status = Object.keys(stat).map(function (k) { var s = stat[k]; return { kode: s.kode, nama: s.nama, guru: Object.keys(s.guru).join(', ') || 'Belum ada pengampu', belum: s.total ? Math.round((s.total - s.lengkap) / s.total * 100) : 0, total: s.total }; })
    .filter(function (s) { return s.total; }).sort(function (a, b) { return b.belum - a.belum; });
  var log = CC.rows(CC.tabLog()).slice(-8).reverse().map(function (l) { return { waktu: l.waktu, nama: l.nama, aksi: l.aksi, detail: l.detail }; });
  return { periode: per, kartu: { siswa: siswa.length, kelas: kelas.length, terbit: terbit, cpBelum: Object.keys(butuhCP).length }, perJurusan: perJur, perKelas: perKelas,
    status: status.slice(0, 12), statusPerlu: status.filter(function (s) { return s.belum > 0; }).length, log: log, agenda: CC.agenda(ctx.u) };
} };

/* ---------- pencarian global */
CC.A['cari.indeks'] = { fn: function (ctx) {
  var per = CC.periode({}), u = ctx.u, boleh = {};
  if (CC.punya(u, 'admin')) boleh = null;
  else { CC.waliDari(u, per.tahun).forEach(function (k) { boleh[k] = 'wali'; }); CC.mengajar(u, per.tahun).forEach(function (x) { if (!boleh[x.kelas]) boleh[x.kelas] = 'guru'; }); }
  var siswa = CC.rows('Siswa').filter(function (s) { return CC.benar(s.aktif === '' ? 'ya' : s.aktif) && (!boleh || boleh[s.kelas]); })
    .map(function (s) { return { n: s.nama, s: s.nisn, k: s.kelas, a: boleh ? boleh[s.kelas] : 'admin' }; });
  return { siswa: siswa };
} };

/* =====================================================================
   ADMIN: DATA INDUK
   ===================================================================== */
/* Keputusan akhir tahun terbaru tiap siswa ('lulus' / 'tidak lulus'), dibaca dari semua tab Raport_*. */
CC.keputusanTerbaru = function () {
  var out = {}, urut = CC.daftarTahun().slice().sort();
  urut.forEach(function (t) { ['Ganjil', 'Genap'].forEach(function (sm) {
    CC.rows(CC.tabRaport(CC.periode({ tahun: t, semester: sm }))).forEach(function (r) { var k = CC.str(r.keputusan).toLowerCase().trim(); if (k === 'lulus' || k === 'tidak lulus') out[CC.str(r.nisn)] = k; });
  }); });
  return out;
};
CC.tingkatDariNama = function (n) { var a = CC.str(n).trim().split(/[\s\-_]+/)[0].toUpperCase(); return { '10': 'X', 'X': 'X', '11': 'XI', 'XI': 'XI', '12': 'XII', 'XII': 'XII' }[a] || ''; };
/* Kode jurusan sebuah kelas. Bila kode lama (mis. AKL) sudah tidak ada di daftar jurusan, ambil dari nama kelas ("10 AK" → AK). */
CC.jurusanKelas = function (k, peta) {
  peta = peta || CC.jurusanMap(); if (peta[k.jurusan]) return k.jurusan;
  var t = CC.str(k.nama).toUpperCase().split(/[\s\-_]+/).filter(function (x) { return peta[x]; })[0];
  return t || k.jurusan;
};
CC.A['siswa.daftar'] = { roles: ['admin'], fn: function () {
  var ada = {}; CC.kelasTahun(CC.periodeAktif().tahun).forEach(function (k) { ada[k.nama] = 1; });
  var jurKelas = {}; var pj = CC.jurusanMap(); CC.kelasTahun(CC.periodeAktif().tahun).forEach(function (k) { jurKelas[k.nama] = CC.jurusanKelas(k, pj); });
  var siswa = CC.rows('Siswa').slice().map(function (s) { return jurKelas[s.kelas] ? Object.assign({}, s, { jurusan: jurKelas[s.kelas] }) : s; }).sort(function (a, b) { return CC.str(a.kelas).localeCompare(CC.str(b.kelas), 'id', { numeric: true }) || CC.urutNama(a, b); });
  var yatim = {}, lulusIds = [], kep = CC.keputusanTerbaru();
  siswa.forEach(function (s) {
    if ((s.aktif || 'Aktif') !== 'Aktif' || !s.kelas || ada[s.kelas]) return;
    if (CC.tingkatDariNama(s.kelas) === 'XII' && kep[CC.str(s.nisn)] === 'lulus') { lulusIds.push(s.id); return; }   /* kelas 12 yang lulus: bukan yatim, otomatis berstatus Lulus */
    yatim[s.kelas] = (yatim[s.kelas] || 0) + 1;
  });   /* siswa di kelas yang namanya sudah tidak ada */
  return { siswa: siswa, lulusIds: lulusIds, yatim: Object.keys(yatim).map(function (k) { return { kelas: k, jumlah: yatim[k] }; }) };
} };
CC.A['siswa.luluskan'] = { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  var ids = (p.ids || []).map(String), kep = CC.keputusanTerbaru(), n = 0;
  return CC.env.kunci(function () {
    ids.forEach(function (id) { var s = CC.env.db.get('Siswa', id); if (s && (s.aktif || 'Aktif') === 'Aktif' && CC.tingkatDariNama(s.kelas) === 'XII' && kep[CC.str(s.nisn)] === 'lulus') { CC.env.db.update('Siswa', id, { aktif: 'Lulus' }); n++; } });
    if (n) CC.catat(ctx, 'Luluskan siswa kelas XII', n + ' siswa berstatus Lulus');
    return { jumlah: n, pesan: n + ' siswa kelas XII yang lulus kini berstatus Lulus.' };
  });
} };
CC.A['siswa.pindahKelas'] = { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  var dari = CC.str(p.dari), ke = CC.str(p.ke), tahun = CC.periodeAktif().tahun;
  return CC.env.kunci(function () {
    if (!CC.kelasTahun(tahun).some(function (k) { return k.nama === ke; })) throw CC.galat('VALIDATION', 'Kelas tujuan tidak ditemukan.');
    var n = CC.rows('Siswa').filter(function (x) { return x.kelas === dari; }).length;
    CC.gantiNamaKelas(tahun, dari, ke); CC.catat(ctx, 'Pindahkan siswa kelas', dari + ' → ' + ke + ' (' + n + ')');
    return { pesan: n + ' siswa dipindahkan dari ' + dari + ' ke ' + ke + '.' };
  });
} };
CC.normSiswa = function (d, tahun) {
  var o = { no: CC.str(d.no), nis: CC.str(d.nis), nisn: CC.str(d.nisn), nama: CC.str(d.nama), jk: CC.str(d.jk).toUpperCase().charAt(0), jurusan: CC.str(d.jurusan).toUpperCase(), kelas: CC.str(d.kelas), tahun: CC.str(d.tahun) || tahun, aktif: d.aktif === undefined || d.aktif === '' ? 'Aktif' : (CC.benar(d.aktif) ? 'Aktif' : CC.str(d.aktif)) };
  if (o.jk && o.jk !== 'L' && o.jk !== 'P') o.jk = '';
  if (!o.nisn) o.nisn = o.nis;   /* NISN opsional: kunci internal siswa = NISN, atau NIS bila NISN kosong */
  return o;
};
/* NISN diisi/diganti setelah siswa punya nilai: pindahkan baris nilai & raport ke kunci baru. */
CC.pindahKunciSiswa = function (lama, baru) {
  CC.env.db.tabs().forEach(function (t) {
    if (/^Absen_/.test(t)) { CC.rows(t).forEach(function (r) { var h = CC.json(r.hadir, {}); if (h[lama] === undefined) return; h[baru] = h[lama]; delete h[lama]; CC.env.db.update(t, r.id, { hadir: JSON.stringify(h) }); }); return; }
    if (t === 'Transkrip') {   /* transkrip kelas XII: 1 baris per siswa, id = kunci siswa */
      CC.rows(t).filter(function (r) { return r.nisn === lama; }).forEach(function (r) {
        var o = {}; CC.SKEMA.Transkrip.forEach(function (h) { o[h] = r[h] === undefined ? '' : r[h]; }); o.id = baru; o.nisn = baru;
        CC.env.db.hapus(t, r.id); if (!CC.env.db.get(t, baru)) CC.env.db.insert(t, [o]);
      });
      return;
    }
    var m = t.match(/^(Nilai|Raport|STS)_/); if (!m) return;
    var head = CC.SKEMA[m[1] + '_P'], pindah = CC.rows(t).filter(function (r) { return r.nisn === lama; });
    pindah.forEach(function (r) {
      var o = {}; head.forEach(function (h) { o[h] = r[h] === undefined ? '' : r[h]; });
      o.id = baru + String(r.id).slice(lama.length); o.nisn = baru;
      CC.env.db.hapus(t, r.id); CC.env.db.insert(t, [o]);
    });
  });
};
CC.A['siswa.simpan'] = { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  var raw = p.data || {}, d = CC.normSiswa(raw, CC.periodeAktif().tahun), adaNisn = !!CC.str(raw.nisn);
  if (raw.no === undefined) delete d.no;   /* No. absen tidak lagi diisi lewat form: jangan menimpa nilai lama */
  CC.wajib(d, ['nis', 'nama', 'kelas']);
  var rx = /^[0-9A-Za-z.\-]{3,20}$/;
  if (!rx.test(d.nis)) throw CC.galat('VALIDATION', 'NIS hanya angka/huruf 3–20 karakter.', { nis: 'Format tidak valid.' });
  if (adaNisn && !rx.test(d.nisn)) throw CC.galat('VALIDATION', 'NISN hanya angka/huruf 3–20 karakter.', { nisn: 'Format tidak valid.' });
  return CC.env.kunci(function () {
    var lama = CC.str(p.id), lamaRow0 = lama ? CC.env.db.get('Siswa', lama) : null;
    if (lamaRow0 && CC.str(lamaRow0.nis)) { d.nis = CC.str(lamaRow0.nis); if (!adaNisn) d.nisn = d.nis; }   /* NIS tidak boleh diubah saat mengedit */
    var ada = CC.env.db.get('Siswa', d.nisn);
    if (ada && lama !== d.nisn) throw CC.galat('VALIDATION', (adaNisn ? 'NISN ' : 'NIS ') + d.nisn + ' sudah dipakai ' + ada.nama + '.', (function () { var f = {}; f[adaNisn ? 'nisn' : 'nis'] = 'Sudah dipakai.'; return f; })());
    var kembar = CC.rows('Siswa').filter(function (x) { return CC.str(x.nis) === d.nis && CC.str(x.id) !== lama && CC.str(x.id) !== d.nisn; })[0];
    if (kembar) throw CC.galat('VALIDATION', 'NIS ' + d.nis + ' sudah dipakai ' + kembar.nama + '.', { nis: 'Sudah dipakai.' });
    var k = CC.kelasTahun(CC.periodeAktif().tahun).filter(function (x) { return x.nama === d.kelas; })[0];
    if (!k) throw CC.galat('VALIDATION', 'Kelas ' + d.kelas + ' belum dibuat di menu Kelas.', { kelas: 'Kelas belum ada.' });
    if (!d.jurusan) d.jurusan = k.jurusan;
    if (lama && lama !== d.nisn && CC.env.db.get('Siswa', lama)) { CC.env.db.hapus('Siswa', lama); CC.pindahKunciSiswa(lama, d.nisn); }
    var lamaRow = lama ? CC.env.db.get('Siswa', lama) : null;
    d.tahun = (lamaRow && lamaRow.tahun) || CC.periodeAktif().tahun;   /* tahun pelajaran mengikuti pengaturan admin, tidak dipilih manual */
    var h = CC.upsert('Siswa', d.nisn, d);
    CC.catat(ctx, h === 'tambah' ? 'Tambah siswa' : 'Ubah siswa', d.nama + ' · ' + d.kelas);
    return { pesan: 'Data ' + d.nama + ' tersimpan.' };
  });
} };
CC.A['siswa.hapusBanyak'] = { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  var ids = (p.ids || []).slice(0, 3000).map(CC.str);
  return CC.env.kunci(function () {
    var n = 0; ids.forEach(function (id) { var r = CC.env.db.get('Siswa', id); if (r) { CC.env.db.hapus('Siswa', r.id); n++; } });
    CC.catat(ctx, 'Hapus banyak siswa', n + ' siswa'); return { pesan: n + ' siswa dihapus. Nilai lama tetap tersimpan di sheet nilai.', jumlah: n };
  });
} };
CC.A['siswa.hapus'] = { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  return CC.env.kunci(function () {
    var r = CC.env.db.get('Siswa', CC.str(p.id)); if (!r) throw CC.galat('NOT_FOUND', 'Siswa tidak ditemukan.');
    var nm = r.nama; CC.env.db.hapus('Siswa', r.id); CC.catat(ctx, 'Hapus siswa', nm);
    return { pesan: nm + ' dihapus. Nilai lama tetap tersimpan di sheet nilai.' };
  });
} };

CC.A['kurikulum.data'] = { roles: ['admin'], fn: function () {
  var per = CC.periodeAktif();
  var pengguna = CC.rows('Pengguna').map(function (r) { return { id: r.id, username: r.username, email: r.email, nama: r.nama, nip: r.nip, peran: CC.daftar(r.peran), aktif: CC.benar(r.aktif === '' ? 'ya' : r.aktif), punyaSandi: !!CC.env.rahasia.get('PW_' + r.id) }; })
    .sort(function (a, b) { return a.nama.localeCompare(b.nama); });
  return { tahun: per.tahun, mapel: CC.semuaMapel(), kelas: CC.kelasTahun(per.tahun).map(function (k) { return Object.assign({}, k, { kunci: CC.benar(k.kunci), kunciSts: CC.benar(k.kunciSts), waliNama: CC.namaPengguna(k.wali) }); }),
    pengguna: pengguna, penugasan: CC.penugasan(per.tahun) };
} };
CC.A['mapel.simpan'] = { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  var d = p.data || {}, o = { kode: CC.str(d.kode).toUpperCase(), nama: CC.str(d.nama), singkat: CC.str(d.singkat), kelompok: /umum/i.test(d.kelompok) ? 'Umum' : 'Kejuruan',
    jurusan: CC.daftar(d.jurusan).join(','), tingkat: CC.daftar(d.tingkat).filter(function (t) { return CC.TINGKAT.indexOf(t) >= 0; }).join(','), urut: CC.num(d.urut) === null ? '' : CC.num(d.urut), kkm: CC.num(d.kkm) === null ? '' : CC.num(d.kkm),
    raport: CC.normRaport(d.raport), induk: CC.str(d.induk).replace(/\s+/g, ' ').slice(0, 120) };
  CC.wajib(o, ['kode', 'nama']);
  if (!/^[A-Z0-9._\-]{2,20}$/.test(o.kode)) throw CC.galat('VALIDATION', 'Kode 2–20 karakter: huruf, angka, titik, strip.', { kode: 'Format tidak valid.' });
  return CC.env.kunci(function () {
    var lama = CC.str(p.id);
    if (CC.env.db.get('Mapel', o.kode) && lama !== o.kode) throw CC.galat('VALIDATION', 'Kode ' + o.kode + ' sudah dipakai.', { kode: 'Sudah dipakai.' });
    if (lama && lama !== o.kode) throw CC.galat('VALIDATION', 'Kode mapel tidak bisa diganti karena terhubung ke nilai. Buat mapel baru bila perlu.', { kode: 'Tidak bisa diganti.' });
    CC.pastikan('Mapel'); CC.upsert('Mapel', o.kode, o); CC.catat(ctx, 'Simpan mapel', o.kode + ' ' + o.nama);
    return { pesan: 'Mapel ' + o.nama + ' tersimpan.' };
  });
} };
CC.A['mapel.hapusBanyak'] = { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  var ids = (p.ids || []).slice(0, 500).map(CC.str);
  return CC.env.kunci(function () {
    var n = 0, kode = {};
    ids.forEach(function (id) { var r = CC.env.db.get('Mapel', id); if (r) { kode[r.kode] = 1; CC.env.db.hapus('Mapel', r.id); n++; } });
    CC.rows('Penugasan').filter(function (x) { return kode[x.mapel]; }).forEach(function (x) { CC.env.db.hapus('Penugasan', x.id); });
    CC.catat(ctx, 'Hapus banyak mapel', n + ' mapel'); return { pesan: n + ' mata pelajaran dihapus.', jumlah: n };
  });
} };
CC.A['mapel.hapus'] = { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  return CC.env.kunci(function () {
    var r = CC.env.db.get('Mapel', CC.str(p.id)); if (!r) throw CC.galat('NOT_FOUND', 'Mapel tidak ditemukan.');
    CC.env.db.hapus('Mapel', r.id);
    CC.rows('Penugasan').filter(function (x) { return x.mapel === r.kode; }).forEach(function (x) { CC.env.db.hapus('Penugasan', x.id); });
    CC.catat(ctx, 'Hapus mapel', r.kode + ' ' + r.nama); return { pesan: r.nama + ' dihapus.' };
  });
} };
/* =====================================================================
   FORMAT MAPEL STS SEKOLAH (diedit admin di Mapel > Format STS)
   Bawaan: lampiran raport STS kelas X, XI, XII Akuntansi (AK/AKL) dan DKV. Admin bisa mengubah susunan,
   menambah kelas/jurusan baru (mis. XII TKJ), lalu Terapkan: format disimpan di Pengaturan (FORMAT_STS),
   mapel yang belum ada dibuat, mapel yang sudah ada disesuaikan (jenis raport, judul kelompok, urutan).
   Tidak ada mapel atau nilai yang dihapus; nama mapel lama tidak diganti (raport periode lalu tetap sama).
   ===================================================================== */
CC.FORMAT_STS = (function () {
  var DD = 'Dasar-dasar Program Keahlian', KK = 'Konsentrasi Keahlian', U = 'Umum', K = 'Kejuruan';
  var b = {
    agama: { k: U, n: 'Pendidikan Agama dan Budi Pekerti', cari: /agama/ },
    pp: { k: U, n: 'Pendidikan Pancasila', cari: /pancasila|^ppkn$|^pkn$/ },
    bind: { k: U, n: 'Bahasa Indonesia', cari: /bahasa indonesia|^b\. ?ind(o)?$|^bind$/ },
    pjok: { k: U, n: 'Pendidikan Jasmani, Olahraga dan Kesehatan', cari: /jasmani|olahraga|^pjok$/ },
    sej: { k: U, n: 'Sejarah', cari: /sejarah/ },
    seni: { k: U, n: 'Seni Rupa', cari: /^seni|seni budaya|seni rupa/ },
    mtk: { k: K, n: 'Matematika', cari: /matematika|^mtk$/ },
    bing: { k: K, n: 'Bahasa Inggris', cari: /inggris|^b\. ?ing$|^bing$/ },
    inf: { k: K, n: 'Informatika', cari: /^informatika$|^inf$/ },
    ipas: { k: K, n: 'Projek Ilmu Pengetahuan Alam dan Sosial', cari: /ipas|ilmu pengetahuan alam/ },
    pkk: { k: K, n: 'Projek Kreatif dan Kewirausahaan', cari: /kreatif.*kewirausahaan|^pkk$/, induk: KK, kode: 'KK-PKK', s: 'PKK', sas: true },
    ekb: { k: K, n: 'Ekonomi Bisnis', kode: 'DD-EKB', s: 'EKBIS', induk: DD, cari: /^ekonomi bisnis$/ },
    adu: { k: K, n: 'Administrasi Umum', kode: 'DD-ADU', s: 'ADM UMUM', induk: DD, cari: /^administrasi umum$/ },
    etp: { k: K, n: 'Etika Profesi', kode: 'DD-ETP', s: 'ETIKA', induk: DD, cari: /^etika profesi$/ },
    akd: { k: K, n: 'Akuntansi Dasar', kode: 'DD-AKD', s: 'AKD', induk: DD, cari: /^akuntansi dasar$/ },
    pbd: { k: K, n: 'Perbankan Dasar', kode: 'DD-PBD', s: 'BANK', induk: DD, cari: /^perbankan dasar$/ },
    kka: { k: K, n: 'Koding dan Kecerdasan Artifisial (Mapel Pilihan)', kode: 'DD-KKA', s: 'KKA', induk: DD, sas: true, cari: /koding|kecerdasan artifisial/ },
    pgd: { k: K, n: 'Pemrograman Dasar', kode: 'DD-PGD', s: 'PEMDAS', induk: DD, cari: /^pem(r)?ograman dasar$/ },
    ddg: { k: K, n: 'Dasar Desain Grafis', kode: 'DD-DDG', s: 'DDG', induk: DD, cari: /^dasar desain grafis$/ },
    sik: { k: K, n: 'Siklus Akuntansi Perusahaan Jasa, Dagang & Manufaktur', kode: 'KK-SIK', s: 'SIKLUS', induk: KK, cari: /siklus akuntansi/ },
    aki: { k: K, n: 'Akuntansi Keuangan Lembaga / Instansi Pemerintahan', kode: 'KK-AKI', s: 'AKL INST', induk: KK, cari: /instansi pemerintah/ },
    akk: { k: K, n: 'Akuntansi Keuangan', kode: 'KK-AKK', s: 'AK KEU', induk: KK, cari: /^akuntansi keuangan$/ },
    kom: { k: K, n: 'Komputer Akuntansi', kode: 'KK-KOM', s: 'KOMAK', induk: KK, cari: /^komputer akuntansi$/ },
    pjk: { k: K, n: 'Administrasi Perpajakan', kode: 'KK-PJK', s: 'PAJAK', induk: KK, cari: /perpajakan/ },
    anm: { k: K, n: 'Animasi 2 Dimensi dan 3 Dimensi', kode: 'KK-ANM', s: 'ANIMASI', induk: KK, cari: /^animasi/ },
    dgp: { k: K, n: 'Desain Grafis Percetakan', kode: 'KK-DGP', s: 'DGP', induk: KK, cari: /grafis percetakan/ },
    dmi: { k: K, n: 'Desain Media Interaktif', kode: 'KK-DMI', s: 'DMI', induk: KK, cari: /media interaktif/ },
    ftv: { k: K, n: 'Fotografi dan Videografi', kode: 'KK-FTV', s: 'FOTVID', induk: KK, cari: /^fotografi/ }
  };
  var L = function (s) { return s.split(' ').map(function (x) { return b[x]; }); };
  return {
    X: { AK: L('agama pp bind pjok sej seni mtk bing inf ipas ekb adu etp akd pbd kka'), DKV: L('agama pp bind pjok sej seni mtk bing inf ipas pgd ddg kka') },
    XI: { AK: L('agama pp bind pjok sej mtk bing sik aki pjk pkk'), DKV: L('agama pp bind pjok sej mtk bing anm dgp pkk') },
    XII: { AK: L('agama pp bind pjok mtk bing sik aki akk kom pjk pkk'), DKV: L('agama pp bind pjok mtk bing dmi ftv pkk') }
  };
})();
CC.NAMA_JENIS_STS = { AK: 'Akuntansi', DKV: 'Desain Komunikasi Visual' };
CC.INDUK_STS = ['Dasar-dasar Program Keahlian', 'Konsentrasi Keahlian'];
/* pencarian longgar & kode usulan untuk nama mapel bawaan (dipakai juga oleh format yang sudah diedit) */
CC.CARI_STS = {}; CC.KODE_STS = {};
Object.keys(CC.FORMAT_STS).forEach(function (t) { Object.keys(CC.FORMAT_STS[t]).forEach(function (j) { CC.FORMAT_STS[t][j].forEach(function (it) { var k = CC.norm(it.n); if (it.cari) CC.CARI_STS[k] = it.cari; if (it.kode) CC.KODE_STS[k] = it.kode; }); }); });
CC.jenisKeahlian = function (k, jm) {
  var kode = CC.str(k.jurusan), asli = CC.str(k.jurusanAsli), nm = (CC.str(jm[kode]) + ' ' + CC.str(jm[asli])).toLowerCase();
  if (/^AK/i.test(kode) || /^AK/i.test(asli) || /akuntansi/.test(nm)) return 'AK';
  if (/DKV/i.test(kode) || /DKV/i.test(asli) || /desain komunikasi/.test(nm)) return 'DKV';
  return '';
};
CC.jenisKode = function (kode, jm) {
  var nm = CC.str(jm && jm[kode]).toLowerCase();
  if (/^AK/i.test(kode) || /akuntansi/.test(nm)) return 'AK';
  if (/DKV/i.test(kode) || /desain komunikasi/.test(nm)) return 'DKV';
  return '';
};
/* AK/DKV bawaan → kode jurusan yang dipakai sekolah (mis. AKL) */
CC.kodeJurusanFormat = function (j, jm) {
  if (jm[j]) return j;
  var jen = CC.jenisKode(j, jm), x = jen ? Object.keys(jm).filter(function (k) { return CC.jenisKode(k, jm) === jen; })[0] : '';
  return x || j;
};
CC.namaJurusanFormat = function (j, jm) { return CC.str(jm[j]) || CC.NAMA_JENIS_STS[CC.jenisKode(j, jm)] || j; };
CC.formatBawaan = function (jm) {
  var g = [];
  CC.TINGKAT.forEach(function (t) {
    ['AK', 'DKV'].forEach(function (j) {
      g.push({ tingkat: t, jurusan: CC.kodeJurusanFormat(j, jm), isi: CC.FORMAT_STS[t][j].map(function (it) { return { kelompok: it.k, nama: it.n, induk: it.induk || '', kode: '', singkat: it.s || '', raport: it.induk && !it.sas ? 'STS' : '' }; }) });
    });
  });
  return { grup: g };
};
/* Periksa & rapikan format kiriman editor. Galat VALIDATION berisi kelas & baris yang salah. */
CC.bacaFormatSts = function (f, jm) {
  var grup = f && Array.isArray(f.grup) ? f.grup : null, gal = function (m) { return CC.galat('VALIDATION', m); };
  if (!grup) throw gal('Format STS tidak valid.');
  if (grup.length > 60) throw gal('Format STS paling banyak 60 kelas/jurusan.');
  var seen = {}, out = [];
  grup.forEach(function (g) {
    var t = CC.str(g && g.tingkat).toUpperCase(), j0 = CC.str(g && g.jurusan).toUpperCase().replace(/\s+/g, '');
    if (CC.TINGKAT.indexOf(t) < 0) throw gal('Format STS: tingkat kelas harus X, XI, atau XII.');
    if (!/^[A-Z0-9]{1,12}$/.test(j0)) throw gal('Format STS kelas ' + t + ': kode jurusan wajib diisi (1–12 huruf/angka, mis. TKJ).');
    var j = CC.kodeJurusanFormat(j0, jm), nmG = 'kelas ' + t + ' ' + j, id = t + ' ' + j;
    if (seen[id]) throw gal('Format STS ' + nmG + ' dibuat dua kali. Hapus salah satunya.');
    seen[id] = 1;
    var raw = Array.isArray(g.isi) ? g.isi : [], isi = [], nm = {}, kd = {};
    if (raw.length > 60) throw gal('Format STS ' + nmG + ' paling banyak 60 mapel.');
    raw.forEach(function (it) {
      it = it || {};
      var n = CC.str(it.nama).replace(/\s+/g, ' ').trim().slice(0, 120); if (!n) return;   /* baris kosong dilewati */
      var kode = CC.str(it.kode).toUpperCase().replace(/\s+/g, '');
      if (kode && !/^[A-Z0-9._\-]{2,20}$/.test(kode)) throw gal('Format STS ' + nmG + ': kode "' + kode + '" (' + n + ') hanya boleh huruf, angka, titik, strip, 2–20 karakter. Kosongkan agar dibuat otomatis.');
      var kn = CC.norm(n); if (nm[kn]) throw gal('Format STS ' + nmG + ': "' + n + '" tercantum dua kali.');
      nm[kn] = 1;
      if (kode) { if (kd[kode]) throw gal('Format STS ' + nmG + ': kode ' + kode + ' dipakai dua mapel.'); kd[kode] = 1; }
      isi.push({ kelompok: /umum/i.test(it.kelompok) ? 'Umum' : 'Kejuruan', nama: n, induk: CC.str(it.induk).replace(/\s+/g, ' ').trim().slice(0, 120), kode: kode,
        singkat: CC.str(it.singkat).replace(/\s+/g, ' ').trim().slice(0, 20), raport: CC.str(it.raport).toUpperCase() === 'STS' ? 'STS' : '' });
    });
    out.push({ tingkat: t, jurusan: j, isi: isi });
  });
  out.sort(function (a, b) { return CC.TINGKAT.indexOf(a.tingkat) - CC.TINGKAT.indexOf(b.tingkat) || (a.jurusan < b.jurusan ? -1 : a.jurusan > b.jurusan ? 1 : 0); });
  return { grup: out };
};
CC.padatFormat = function (f) {
  return JSON.stringify({ v: 1, g: f.grup.map(function (g) { return [g.tingkat, g.jurusan, g.isi.map(function (it) { return [it.kelompok === 'Umum' ? 'U' : 'K', it.nama, it.induk, it.kode, it.singkat, it.raport === 'STS' ? 'S' : '']; })]; }) });
};
CC.bukaFormat = function (s) {
  var o = CC.json(s, null); if (!o || !Array.isArray(o.g)) return null;
  return { grup: o.g.map(function (g) { return { tingkat: g[0], jurusan: g[1], isi: (g[2] || []).map(function (x) { return { kelompok: x[0] === 'U' ? 'Umum' : 'Kejuruan', nama: x[1], induk: x[2] || '', kode: x[3] || '', singkat: x[4] || '', raport: x[5] === 'S' ? 'STS' : '' }; }) }; }) };
};
/* Format yang berlaku: tersimpan (Pengaturan FORMAT_STS) atau bawaan */
CC.formatSts = function (jm) {
  var s = CC.bukaFormat(CC.set().FORMAT_STS);
  if (s) { try { return { f: CC.bacaFormatSts(s, jm), tersimpan: true }; } catch (e) { } }
  return { f: CC.bacaFormatSts(CC.formatBawaan(jm), jm), tersimpan: false };
};
CC.singkatan = function (nama, maks) {
  var kata = CC.str(nama).replace(/\(.*?\)/g, ' ').split(/[^A-Za-z0-9]+/).filter(function (w) { return w && !/^(dan|di|ke|dari|yang|untuk|serta|atau|dengan|pada)$/i.test(w); });
  var s = kata.length > 1 ? kata.map(function (w) { return /^\d+$/.test(w) ? w : w.charAt(0); }).join('') : (kata[0] || 'MAPEL').slice(0, 4);
  return s.toUpperCase().slice(0, maks || 5);
};
CC.kodeOtomatis = function (it) {
  var ind = CC.norm(it.induk), pre = ind.indexOf('dasardasar') === 0 ? 'DD-' : ind.indexOf('konsentrasi') === 0 ? 'KK-' : it.kelompok === 'Umum' ? 'UM-' : 'KJ-';
  return pre + CC.singkatan(it.nama, 5);
};
CC.urutMapel = function (a, b) {
  var ka = CC.str(a.kelompok).toLowerCase() === 'umum' ? 0 : 1, kb = CC.str(b.kelompok).toLowerCase() === 'umum' ? 0 : 1;
  return ka - kb || (CC.num(a.urut) || 99) - (CC.num(b.urut) || 99) || CC.str(a.nama).localeCompare(CC.str(b.nama));
};
/* Rencana (murni, tanpa menulis): mapel baru, perubahan, saran "SAS saja", kelas tanpa format, dan format terisi kode.
   Tiap baris format dicari: kode (tautan pasti) → nama/singkatan/pola nama bawaan. Mapel yang belum berlaku untuk kelas itu
   diperluas jurusan/tingkatnya bila tidak ikut muncul di kelas lain; bila ikut muncul, dibuat mapel baru khusus kelas itu. */
CC.rencanaFormatSts = function (mapel, kelas, jm, format) {
  format = format || CC.formatSts(jm).f;
  var daftar = mapel.map(function (m) { return Object.assign({}, m); }), baru = [], ubah = {}, lain = {}, dipakai = {}, kodeAda = {}, indukSas = {};
  var isBaru = {}, klaim = {}, kunciUrut = {}, tercakup = {}, lepas = {};
  daftar.forEach(function (m) { kodeAda[m.kode] = 1; });
  var byKode = function (k) { return daftar.filter(function (m) { return m.kode === k; })[0]; };
  var teks = function (m) { return [m.nama, m.singkat, m.kode].map(function (x) { return CC.str(x).toLowerCase().replace(/\s+/g, ' ').trim(); }); };
  var cocok = function (m, it) {
    var c = CC.CARI_STS[CC.norm(it.nama)];
    return CC.norm(m.nama) === CC.norm(it.nama) || (!!CC.str(m.singkat) && CC.norm(m.singkat) === CC.norm(it.nama)) || (!!c && teks(m).some(function (x) { return c.test(x); }));
  };
  var patch = function (m, o) { var p = ubah[m.kode] = ubah[m.kode] || { id: m.id || m.kode, kode: m.kode, nama: m.nama, ubah: {} }; Object.keys(o).forEach(function (k) { p.ubah[k] = o[k]; m[k] = o[k]; }); };
  var tambahDaftar = function (a, v) { var x = CC.daftar(a); if (x.indexOf(v) < 0 && x.indexOf('Semua') < 0) x.push(v); return x.join(','); };
  var kelompokM = function (m) { return CC.str(m.kelompok).toLowerCase() === 'umum' ? 'Umum' : 'Kejuruan'; };
  var up = function (x) { return CC.str(x).toUpperCase(); };
  /* 1. kelas → grup format (kode jurusan sama, lalu jenis AK/DKV, lalu nama jurusan sama) */
  var G = format.grup.map(function (f) { return { f: f, tingkat: f.tingkat, jurusan: f.jurusan, kelas: [] }; }), tanpa = {}, urutTanpa = [];
  kelas.forEach(function (k) {
    if (CC.TINGKAT.indexOf(k.tingkat) < 0) return;
    var cal = G.filter(function (g) { return g.tingkat === k.tingkat; }), jen = CC.jenisKeahlian(k, jm), nmJ = CC.norm(jm[k.jurusan]);
    var g = cal.filter(function (g) { return up(k.jurusan) === g.jurusan || (k.jurusanAsli && up(k.jurusanAsli) === g.jurusan); })[0] ||
      cal.filter(function (g) { return jen && jen === CC.jenisKode(g.jurusan, jm); })[0] || cal.filter(function (g) { return nmJ && nmJ === CC.norm(jm[g.jurusan]); })[0];
    if (g) { g.kelas.push(k); tercakup[k.nama] = 1; return; }
    var id = k.tingkat + '|' + k.jurusan;
    if (!tanpa[id]) { tanpa[id] = { tingkat: k.tingkat, jurusan: k.jurusan, kelas: [] }; urutTanpa.push(id); }
    tanpa[id].kelas.push(k);
  });
  /* 2. tiap grup: cari / perluas / buat mapel, sesuaikan jenis raport, judul kelompok, lalu urutan */
  var H = G.map(function (g) {
    var maya = !g.kelas.length, kk = maya ? [{ nama: '', tingkat: g.tingkat, jurusan: g.jurusan }] : g.kelas, k0 = kk[0];
    var h = { g: g, maya: maya, kk: kk, k0: k0, kodeIsi: [], st: {}, ket: {}, catatan: [], pakai: {} };
    var berlaku = function (m) { return kk.some(function (k) { return CC.berlakuKelas(m, k); }); };
    var tandai = function (m, st, t) {
      var lama = h.st[m.kode]; h.st[m.kode] = lama === 'baru' || st === 'baru' ? 'baru' : st === 'ubah' || lama === 'ubah' ? 'ubah' : 'ada';
      if (t) { var a = h.ket[m.kode] = h.ket[m.kode] || []; if (a.indexOf(t) < 0) a.push(t); }
    };
    var catat = function (t) { if (h.catatan.indexOf(t) < 0) h.catatan.push(t); };
    var setel = function (m, kol, nilai, t) {                  /* grup pertama yang memakai mapel menentukan nilainya */
      var key = m.kode + '|' + kol, v = CC.str(nilai), kl = klaim[key];
      if (kl && kl.h !== h && kl.v !== v) { catat('"' + m.nama + '" dipakai juga ' + kl.h.judul + ', jadi ' + (kol === 'raport' ? 'jenis raportnya' : 'datanya') + ' mengikuti kelas itu.'); return; }
      klaim[key] = { v: v, h: h };
      if (CC.str(m[kol]) === v) return;
      if (isBaru[m.kode]) { m[kol] = nilai; return; }
      var o = {}; o[kol] = nilai; patch(m, o); tandai(m, 'ubah', t);
    };
    var perluasan = function (m) {
      var j = CC.str(m.jurusan), t = CC.str(m.tingkat);
      kk.forEach(function (k) {
        var jl = CC.daftar(j), tl = CC.daftar(t);
        if (!(!jl.length || jl.indexOf('Semua') >= 0 || jl.indexOf(k.jurusan) >= 0 || (k.jurusanAsli && jl.indexOf(k.jurusanAsli) >= 0))) j = tambahDaftar(j, k.jurusan);
        if (!(!tl.length || tl.indexOf(k.tingkat) >= 0)) t = tambahDaftar(t, k.tingkat);
      });
      return { jurusan: j, tingkat: t };
    };
    var bisaPerluas = function (m, it) {
      var rp = CC.raportMapel(m); if (rp === 'SAS' || (it.raport === 'STS') !== (rp === 'STS')) return false;
      var m2 = Object.assign({}, m, perluasan(m));
      return !kelas.some(function (k) { return kk.indexOf(k) < 0 && !CC.berlakuKelas(m, k) && CC.berlakuKelas(m2, k); });
    };
    var buat = function (it, asal) {
      var dasar = it.kode && !kodeAda[it.kode] ? it.kode : asal ? asal.kode + '-' + g.jurusan : CC.KODE_STS[CC.norm(it.nama)] || CC.kodeOtomatis(it);
      dasar = dasar.slice(0, 18);
      var kode = dasar, n = 2; while (kodeAda[kode]) kode = dasar + n++;
      kodeAda[kode] = 1;
      var jur = [], tk = []; kk.forEach(function (k) { if (jur.indexOf(k.jurusan) < 0) jur.push(k.jurusan); if (tk.indexOf(k.tingkat) < 0) tk.push(k.tingkat); });
      var nb = { id: kode, kode: kode, nama: it.nama, singkat: it.singkat || (it.nama.length <= 14 ? it.nama.toUpperCase() : CC.singkatan(it.nama, 8)), kelompok: it.kelompok,
        jurusan: jur.join(','), tingkat: tk.join(','), urut: '', kkm: asal ? CC.str(asal.kkm) : '', raport: it.raport, induk: it.induk };
      baru.push(nb); daftar.push(nb); isBaru[kode] = 1;
      tandai(nb, 'baru', asal ? 'mapel baru khusus kelas ini, karena ' + asal.kode + ' juga dipakai kelas lain' : '');
      return nb;
    };
    h.judul = 'Kelas ' + g.tingkat + ' ' + CC.namaJurusanFormat(g.jurusan, jm);
    h.berlaku = berlaku; h.tandai = tandai; h.setel = setel; h.catat = catat;
    g.f.isi.forEach(function (it, i) {
      var adaKode = !!(it.kode && kodeAda[it.kode]), cc = function (m) { return adaKode ? m.kode === it.kode : cocok(m, it); };
      var m = daftar.filter(function (x) { return !h.pakai[x.kode] && berlaku(x) && cc(x); })[0];
      if (!m) {
        var cal = daftar.filter(function (x) { return !h.pakai[x.kode] && cc(x); }).sort(function (a, b) { return (isBaru[b.kode] ? 1 : 0) - (isBaru[a.kode] ? 1 : 0); });
        var m2 = cal.filter(function (x) { return bisaPerluas(x, it); })[0];
        if (m2) {
          var o = perluasan(m2), nmK = kk.map(function (k) { return k.nama; }).filter(Boolean).join(', ');
          if (isBaru[m2.kode]) { m2.jurusan = o.jurusan; m2.tingkat = o.tingkat; } else { patch(m2, o); tandai(m2, 'ubah', nmK ? 'ditambahkan untuk kelas ' + nmK : 'ditambahkan untuk ' + h.judul); }
          m = m2;
        } else m = buat(it, cal[0]);
      }
      h.pakai[m.kode] = 1; dipakai[m.kode] = 1; h.kodeIsi[i] = m.kode;
      if (!h.st[m.kode]) h.st[m.kode] = isBaru[m.kode] ? 'baru' : 'ada';
      var rp = CC.raportMapel(m), mau = it.raport === 'STS' && rp === 'STS' ? 'STS' : '';
      setel(m, 'raport', mau, rp === 'SAS' ? 'ditampilkan juga di raport STS' : 'ditampilkan juga di raport SAS');
      if (it.induk) {                                        /* judul kelompok dibandingkan seperti tampil di kelas ini (… Keahlian + nama keahlian) */
        var kI = m.kode + '|induk', kl = klaim[kI], sama = CC.norm(CC.judulInduk(m.induk, k0)) === CC.norm(CC.judulInduk(it.induk, k0));
        if (!sama && kl && kl.h !== h) catat('"' + m.nama + '" dipakai juga ' + kl.h.judul + ', jadi judul kelompoknya mengikuti kelas itu.');
        else {
          if (!kl) klaim[kI] = { v: CC.norm(it.induk), h: h };
          if (!sama) { if (isBaru[m.kode]) m.induk = it.induk; else { patch(m, { induk: it.induk }); tandai(m, 'ubah', 'masuk kelompok "' + CC.judulInduk(it.induk, k0) + '"'); } }
        }
      }
      if (CC.raportMapel(m) === 'STS' && kelompokM(m) !== it.kelompok) setel(m, 'kelompok', it.kelompok, 'pindah ke kelompok ' + (it.kelompok === 'Umum' ? 'A. Umum' : 'B. Kejuruan'));
      if (it.singkat && !CC.str(m.singkat)) setel(m, 'singkat', it.singkat, '');
    });
    /* urutan raport STS = nomor urut mapel. Mapel baru & mapel yang hanya dipakai kelas ber-format digeser seperlunya. */
    var uN = function (m) { return CC.num(m.urut) || 99; };
    var sebelum = function (a, b) { var x = uN(a), y = uN(b); return x < y || (x === y && CC.str(a.nama).localeCompare(CC.str(b.nama)) < 0); };
    var geser = function (m) { return !kunciUrut[m.kode] && (!!isBaru[m.kode] || kelas.every(function (k) { return !CC.berlakuKelas(m, k) || tercakup[k.nama]; })); };
    ['Umum', 'Kejuruan'].forEach(function (kel) {
      var it = g.f.isi.map(function (x, i) { return byKode(h.kodeIsi[i]); }).filter(function (m) { return m && kelompokM(m) === kel; });
      /* slot = mapel biasa atau satu judul kelompok (posisinya = anggota pertama, seperti CC.susunSts) */
      var kunci = function (m) { return CC.norm(CC.judulInduk(m.induk, k0)); }, hit = {}, sudah = {}, slot = [];
      it.forEach(function (m) { var k = kunci(m); if (k) hit[k] = (hit[k] || 0) + 1; });
      it.forEach(function (m) {
        var k = kunci(m); if (!k || hit[k] < 2) { slot.push([m]); return; }
        if (sudah[k]) return; sudah[k] = 1;
        slot.push(it.filter(function (y) { return kunci(y) === k; }));
      });
      var atur = function (E, kepalaTetap) {                  /* nomor urut naik mengikuti E; kembalikan true bila bentrok */
        var tetap = function (m, i) { return (kepalaTetap && i === 0) || !geser(m); };
        var perlu = E.some(function (m, i) { return (isBaru[m.kode] && CC.num(m.urut) === null) || (i > 0 && !sebelum(E[i - 1], m)); });
        if (!perlu) return false;
        var cur = null, bentrok = false;
        E.forEach(function (m, i) {
          if (tetap(m, i)) { var v0 = uN(m); if (cur !== null && v0 <= cur) bentrok = true; cur = cur === null ? v0 : Math.max(cur, v0); return; }
          var nf = Infinity, r = 1;
          for (var j = i + 1; j < E.length; j++) { if (tetap(E[j], j)) { nf = uN(E[j]); break; } r++; }
          var lama = isBaru[m.kode] && CC.num(m.urut) === null ? null : uN(m);
          if (lama !== null && (cur === null || lama > cur) && lama < nf) { cur = lama; return; }
          var lo = cur !== null ? cur : nf === Infinity ? 0 : nf - 1, hi = nf > lo ? nf : Infinity;
          var d = Math.min(0.1, (hi === Infinity ? 1 : hi - lo) / (r + 1)), v = Math.round((lo + d) * 10000) / 10000;
          if (!(v > lo && v < hi)) v = lo + d;
          if (isBaru[m.kode]) m.urut = v; else { patch(m, { urut: v }); tandai(m, 'ubah', 'urutan disesuaikan'); }
          cur = v;
        });
        return bentrok;
      };
      var bentrok = atur(slot.map(function (x) { return x[0]; }), false);
      slot.forEach(function (x) { if (x.length > 1 && atur(x, true)) bentrok = true; });
      if (bentrok) catat('Urutan sebagian mapel mengikuti nomor urut mapel yang juga dipakai kelas lain. Ubah No. urut di daftar mapel bila perlu.');
      it.forEach(function (m) { kunciUrut[m.kode] = 1; });
    });
    return h;
  });
  /* 3. hasil per grup (keadaan akhir), mapel induk SAS, dan mapel kelas yang tidak ada di format */
  var grup = H.map(function (h) {
    var g = h.g, k0 = h.k0, set = {}; h.kodeIsi.forEach(function (k) { set[k] = 1; });
    var isi = daftar.filter(function (m) { return set[m.kode] && CC.diSts(m); }).sort(CC.urutMapel);
    var baris = CC.susunSts(isi, k0).map(function (r) { return { no: r.noSts, sub: r.subSts, induk: r.indukSts, nama: r.nama, kode: r.kode, status: h.st[r.kode] || 'ada', ket: (h.ket[r.kode] || []).join('; '), kelompok: r.kelompokSts }; });
    var rk = [];
    if (!h.maya) daftar.forEach(function (m) {
      if (h.pakai[m.kode] || !h.berlaku(m)) return;
      var rp = CC.raportMapel(m), ind = rp === 'SAS' ? (CC.str(m.induk) || CC.indukDariNama(m)) : rp === '' && !CC.str(m.induk) ? CC.indukDariNama(m) : '';
      var src = ind ? daftar.filter(function (x) { return x.kode !== m.kode && CC.raportMapel(x) === 'STS' && CC.norm(x.induk) === CC.norm(ind) && h.berlaku(x); }) : [];
      if (src.length) {                                                     /* mapel induk: nilai SAS = rata-rata sub mapel STS */
        if (rp === 'SAS' && !CC.str(m.induk)) patch(m, { induk: ind });
        if (rp !== 'SAS') indukSas[m.kode] = ind;
        rk.push({ kode: m.kode, nama: m.nama, induk: ind, sumber: src.map(function (x) { return x.nama; }), status: rp !== 'SAS' ? 'saran' : ubah[m.kode] && ubah[m.kode].ubah.induk !== undefined ? 'ubah' : 'ada' });
      }
      if (!CC.diSts(m)) return;
      var nmK = h.kk.filter(function (k) { return CC.berlakuKelas(m, k); }).map(function (k) { return k.nama; });
      if (rp === 'STS') { var lp = lepas[m.kode] = lepas[m.kode] || { kode: m.kode, nama: m.nama, kelas: [] }; nmK.forEach(function (n) { if (lp.kelas.indexOf(n) < 0) lp.kelas.push(n); }); return; }
      var x = lain[m.kode] = lain[m.kode] || { kode: m.kode, nama: m.nama, kelas: [] };
      nmK.forEach(function (n) { if (x.kelas.indexOf(n) < 0) x.kelas.push(n); });
    });
    return { tingkat: g.tingkat, jurusan: g.jurusan, jurusanNama: CC.namaJurusanFormat(g.jurusan, jm), judul: 'Kelas ' + g.tingkat + ' · ' + CC.namaJurusanFormat(g.jurusan, jm),
      kelas: g.kelas.map(function (k) { return k.nama; }), kosong: h.maya, baris: baris, rangkum: rk, catatan: h.catatan, kurang: [] };
  });
  var sas = Object.keys(lain).map(function (k) {
    var x = lain[k], m = byKode(k);
    x.saran = !dipakai[k]; x.induk = indukSas[k] || ''; x.rangkum = !!indukSas[k];
    x.jugaUntuk = kelas.filter(function (kk) { return !tercakup[kk.nama] && CC.berlakuKelas(m, kk); }).map(function (kk) { return kk.nama; });
    return x;
  });
  var tanpaFormat = urutTanpa.map(function (id) {
    var x = tanpa[id], k0 = x.kelas[0], isi = daftar.filter(function (m) { return CC.berlakuKelas(m, k0) && CC.diSts(m); }).sort(CC.urutMapel);
    return { tingkat: x.tingkat, jurusan: x.jurusan, jurusanNama: CC.namaJurusanFormat(x.jurusan, jm), judul: 'Kelas ' + x.tingkat + ' · ' + CC.namaJurusanFormat(x.jurusan, jm), kelas: x.kelas.map(function (k) { return k.nama; }),
      isi: CC.susunSts(isi, k0).map(function (m) { return { kelompok: m.kelompokSts, nama: m.nama, induk: CC.str(m.induk), kode: m.kode, singkat: '', raport: CC.raportMapel(m) === 'STS' ? 'STS' : '' }; }) };
  });
  var terisi = { grup: H.map(function (h) { return { tingkat: h.g.tingkat, jurusan: h.g.jurusan, isi: h.g.f.isi.map(function (it, i) { var m = byKode(h.kodeIsi[i]); return Object.assign({}, it, m ? { kode: m.kode, nama: m.nama } : {}); }) }; }) };
  return { grup: grup, baru: baru, ubah: Object.keys(ubah).map(function (k) { return ubah[k]; }), sasSaja: sas, tanpaFormat: tanpaFormat, lepas: Object.keys(lepas).map(function (k) { return lepas[k]; }), format: terisi };
};
/* Terapkan rencana. arr = daftar mapel di memori (data contoh); tanpa arr = tulis ke tab Mapel (di dalam kunci).
   pilih = daftar kode yang dijadikan "SAS saja" (null = ikuti saran). */
CC.terapkanFormatSts = function (arr, r, pilih) {
  var sas = {}, ind = {}; r.sasSaja.forEach(function (x) { if (pilih ? pilih.indexOf(x.kode) >= 0 : x.saran) { sas[x.kode] = 1; if (x.induk) ind[x.kode] = x.induk; } });
  var n = { baru: r.baru.length, ubah: 0, sas: 0 };
  if (arr) {
    arr.forEach(function (m) { var p = r.ubah.filter(function (u) { return u.kode === m.kode; })[0]; if (p) Object.assign(m, p.ubah); if (sas[m.kode]) { m.raport = 'SAS'; if (ind[m.kode] && !CC.str(m.induk)) m.induk = ind[m.kode]; } });
    r.baru.forEach(function (b) { if (!arr.some(function (m) { return m.kode === b.kode; })) arr.push(Object.assign({}, b)); });
    return n;
  }
  CC.pastikan('Mapel');
  var baris = function (id, kode) { var b = CC.env.db.get('Mapel', id); if (b) return b; return CC.rows('Mapel').filter(function (x) { return x.kode === kode && x.id && CC.env.db.get('Mapel', x.id); })[0] || null; };
  r.ubah.forEach(function (u) { var o = Object.assign({}, u.ubah); if (sas[u.kode]) { o.raport = 'SAS'; if (ind[u.kode] && !o.induk) o.induk = ind[u.kode]; delete sas[u.kode]; n.sas++; } var b = baris(u.id, u.kode); if (b) { CC.env.db.update('Mapel', b.id, o); n.ubah++; } });
  Object.keys(sas).forEach(function (k) { var m = CC.mapelByKode(k), b = m && baris(m.id, k); if (b) { CC.env.db.update('Mapel', b.id, Object.assign({ raport: 'SAS' }, ind[k] && !CC.str(m.induk) ? { induk: ind[k] } : {})); n.sas++; } });
  r.baru.forEach(function (b) { CC.upsert('Mapel', b.kode, b); });
  return n;
};
/* jurusan baru dari editor format: { KODE: 'Nama Jurusan' } */
CC.jurusanBaruDari = function (o) {
  var out = {}; if (!o || typeof o !== 'object') return out;
  Object.keys(o).slice(0, 20).forEach(function (k) { var kode = CC.str(k).toUpperCase().replace(/\s+/g, ''), nm = CC.str(o[k]).replace(/[;=]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80); if (/^[A-Z0-9]{1,12}$/.test(kode)) out[kode] = nm || kode; });
  return out;
};
CC.ringkasRencana = function (r, per, fs, jm) {
  var induk = CC.INDUK_STS.slice(); CC.semuaMapel().forEach(function (m) { var t = CC.str(m.induk).trim(); if (t && !induk.some(function (x) { return CC.norm(x) === CC.norm(t); })) induk.push(t); });
  return { tahun: per.tahun, grup: r.grup, baru: r.baru.map(function (b) { return { kode: b.kode, nama: b.nama, induk: b.induk, jurusan: b.jurusan, tingkat: b.tingkat }; }),
    ubah: r.ubah.map(function (u) { return { kode: u.kode, nama: u.nama, ubah: u.ubah }; }), sasSaja: r.sasSaja, tanpaFormat: r.tanpaFormat, lepas: r.lepas, format: r.format,
    tersimpan: fs.tersimpan, jurusan: jm, induk: induk.slice(0, 40), mapel: CC.semuaMapel().map(function (m) { return { kode: m.kode, nama: m.nama }; }) };
};
CC.A['mapel.rencanaSts'] = { roles: ['admin'], fn: function (ctx, p) {
  p = p || {};
  var per = CC.periodeAktif(), jm = Object.assign({}, CC.jurusanMap(), CC.jurusanBaruDari(p.jurusanBaru)), fs = CC.formatSts(jm);
  var f = p.bawaan ? CC.bacaFormatSts(CC.formatBawaan(jm), jm) : p.format ? CC.bacaFormatSts(p.format, jm) : fs.f;
  return CC.ringkasRencana(CC.rencanaFormatSts(CC.semuaMapel(), CC.kelasTahun(per.tahun), jm, f), per, fs, jm);
} };
CC.A['mapel.terapkanSts'] = { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  var pilih = (p.sasSaja || []).slice(0, 200).map(CC.str);
  return CC.env.kunci(function () {
    var per = CC.periodeAktif(), jb = CC.jurusanBaruDari(p.jurusanBaru), jm0 = CC.jurusanMap(), jm = Object.assign({}, jm0, jb);
    var f = p.format ? CC.bacaFormatSts(p.format, jm) : CC.formatSts(jm).f;
    if (!f.grup.length) throw CC.galat('VALIDATION', 'Format STS masih kosong. Tambahkan minimal satu kelas.');
    var r = CC.rencanaFormatSts(CC.semuaMapel(), CC.kelasTahun(per.tahun), jm, f), s = p.format ? CC.padatFormat(r.format) : '';
    if (s.length > 45000) throw CC.galat('VALIDATION', 'Format STS terlalu panjang untuk disimpan. Kurangi jumlah kelas atau mapel.');
    var n = CC.terapkanFormatSts(null, r, pilih);
    if (s) {
      CC.upsert('Pengaturan', 'FORMAT_STS', { kunci: 'FORMAT_STS', nilai: s, keterangan: 'Format mapel raport STS (diatur dari Mapel > Format STS)' });
      var tb = f.grup.map(function (g) { return g.jurusan; }).filter(function (j, i, a) { return !jm0[j] && a.indexOf(j) === i; });
      if (tb.length) {
        var dj = CC.str(CC.set().JURUSAN_DAFTAR).replace(/\s*;\s*$/, '');
        CC.upsert('Pengaturan', 'JURUSAN_DAFTAR', { kunci: 'JURUSAN_DAFTAR', nilai: (dj ? dj + '; ' : '') + tb.map(function (j) { return j + '=' + CC.namaJurusanFormat(j, jm); }).join('; ') });
      }
    }
    CC._m = {};
    CC.catat(ctx, 'Format mapel STS', (s ? 'format disimpan, ' : '') + n.baru + ' baru, ' + n.ubah + ' diperbarui, ' + n.sas + ' SAS saja');
    return { pesan: (s ? 'Format STS disimpan. ' : 'Mapel STS disesuaikan: ') + n.baru + ' mapel baru, ' + n.ubah + ' diperbarui, ' + n.sas + ' dijadikan SAS saja.' + (n.baru ? ' Atur guru pengampu mapel baru di tab Pengguna.' : ''), jumlah: n };
  });
} };
/* Jurusan baru otomatis masuk daftar (Pengaturan > JURUSAN_DAFTAR) bila kodenya belum ada. */
CC.tambahJurusan = function (kode, nama) {
  var peta = CC.jurusanMap(); if (peta[kode]) return false;
  var daftar = CC.str(CC.set().JURUSAN_DAFTAR).replace(/\s*;\s*$/, '');
  CC.upsert('Pengaturan', 'JURUSAN_DAFTAR', { kunci: 'JURUSAN_DAFTAR', nilai: (daftar ? daftar + '; ' : '') + kode + '=' + (CC.str(nama).replace(/[;=]/g, ' ').trim() || kode) });
  return true;
};
/* Ganti nama kelas: siswa, penugasan guru, dan baris nilai/raport tahun itu ikut berpindah ke nama baru. */
CC.gantiNamaKelas = function (tahun, lama, baru) {
  CC.rows('Siswa').filter(function (x) { return x.kelas === lama; }).forEach(function (x) { CC.env.db.update('Siswa', x.id, { kelas: baru }); });
  CC.rows('Penugasan').filter(function (x) { return x.tahun === tahun && x.kelas === lama; }).forEach(function (x) { CC.env.db.update('Penugasan', x.id, { kelas: baru }); });
  var th = tahun.replace('/', '-');
  CC.env.db.tabs().forEach(function (t) {
    if (t.indexOf('_' + th + '_') < 0) return;
    if (/^Atur_/.test(t)) {                                    /* kunci baris = mapel|kelas: tulis ulang dengan kunci baru */
      CC.rows(t).filter(function (x) { return x.kelas === lama; }).forEach(function (x) { var o = {}; CC.SKEMA.Atur_P.forEach(function (h) { o[h] = x[h] === undefined ? '' : x[h]; }); o.kelas = baru; o.id = x.mapel + '|' + baru; CC.env.db.hapus(t, x.id); CC.env.db.insert(t, [o]); });
      return;
    }
    if (!/^(Nilai|Raport|STS|Absen)_/.test(t)) return;
    CC.rows(t).filter(function (x) { return x.kelas === lama; }).forEach(function (x) { CC.env.db.update(t, x.id, { kelas: baru }); });
  });
  CC._m = {};
};
CC.A['kelas.simpan'] = { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  var d = p.data || {}, tahun = CC.periodeAktif().tahun;
  var o = { tahun: tahun, nama: CC.str(d.nama).replace(/\s+/g, ' '), tingkat: CC.str(d.tingkat).toUpperCase(), jurusan: CC.str(d.jurusan).toUpperCase(), wali: CC.str(d.wali), kunci: d.kunci ? 'TRUE' : 'FALSE', kunciSts: d.kunciSts ? 'TRUE' : 'FALSE' };
  CC.wajib(o, ['nama', 'tingkat', 'jurusan']);
  if (!/^[A-Z0-9]{2,10}$/.test(o.jurusan)) throw CC.galat('VALIDATION', 'Kode jurusan 2–10 huruf/angka tanpa spasi, mis. TKJ.', { jurusan: 'Mis. TKJ, AKL, DKV' });
  if (CC.TINGKAT.indexOf(o.tingkat) < 0) throw CC.galat('VALIDATION', 'Tingkat harus X, XI, atau XII.', { tingkat: 'Pilih X, XI, atau XII.' });
  return CC.env.kunci(function () {
    var id = tahun + '|' + o.nama, lama = CC.str(p.id); CC.pastikan('Kelas');
    if (CC.env.db.get('Kelas', id) && lama !== id) throw CC.galat('VALIDATION', 'Kelas ' + o.nama + ' sudah ada.', { nama: 'Sudah ada.' });
    if (lama && lama !== id) {
      var old = CC.env.db.get('Kelas', lama);
      if (old) { var namaLama = old.nama; CC.env.db.hapus('Kelas', lama); CC.gantiNamaKelas(tahun, namaLama, o.nama); }   /* nama dicatat sebelum baris dikosongkan */
    }
    if (o.wali && !CC.pengguna(o.wali)) throw CC.galat('VALIDATION', 'Wali kelas tidak ditemukan.', { wali: 'Pilih dari daftar pengguna.' });
    CC.tambahJurusan(o.jurusan, d.jurusanNama);
    CC.upsert('Kelas', id, o);
    if (o.wali && d.waliSemuaTingkat) CC.kelasTahun(tahun).forEach(function (x) { if (x.tingkat === o.tingkat && x.id !== id && x.wali !== o.wali) CC.env.db.update('Kelas', x.id, { wali: o.wali }); });   /* satu wali untuk seluruh kelas satu tingkat */
    CC._m = {};
    if (o.wali) { var w = CC.pengguna(o.wali), pr = CC.daftar(w.peran); if (pr.indexOf('wali') < 0) { pr.push('wali'); CC.env.db.update('Pengguna', w.id, { peran: pr.join(',') }); } }
    CC.catat(ctx, 'Simpan kelas', o.nama); return { pesan: 'Kelas ' + o.nama + ' tersimpan.' };
  });
} };
CC.A['kelas.hapus'] = { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  return CC.env.kunci(function () {
    var r = CC.env.db.get('Kelas', CC.str(p.id)); if (!r) throw CC.galat('NOT_FOUND', 'Kelas tidak ditemukan.');
    var n = CC.rows('Siswa').filter(function (s) { return s.kelas === r.nama && CC.benar(s.aktif === '' ? 'ya' : s.aktif); }).length;
    if (n) throw CC.galat('VALIDATION', 'Kelas ' + r.nama + ' masih berisi ' + n + ' siswa aktif. Pindahkan dulu siswanya.');
    var nama = r.nama, tahun = CC.str(r.tahun) || CC.str(r.id).split('|')[0], np = 0;     /* db.hapus mengosongkan objek baris */
    CC.env.db.hapus('Kelas', r.id);
    /* penugasan guru di kelas itu ikut dihapus, agar kelasnya tidak lagi muncul di menu guru */
    CC.rows('Penugasan').filter(function (x) { return x.tahun === tahun && x.kelas === nama; }).forEach(function (x) { CC.env.db.hapus('Penugasan', x.id); np++; });
    CC.catat(ctx, 'Hapus kelas', nama + (np ? ' (' + np + ' penugasan)' : ''));
    return { pesan: 'Kelas ' + nama + ' dihapus' + (np ? ' beserta ' + np + ' penugasan guru' : '') + '.' };
  });
} };
/* p.kunci = { namaKelas: bool } untuk input nilai SAS, p.kunciSts = { namaKelas: bool } untuk input nilai STS. */
CC.A['kelas.kunci'] = { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  return CC.env.kunci(function () {
    var tahun = CC.periodeAktif().tahun, ubah = {}, nSts = 0, nSas = 0;
    if (p.kunciSts && Object.keys(p.kunciSts).length) CC.pastikan('Kelas');
    [['kunci', p.kunci || {}], ['kunciSts', p.kunciSts || {}]].forEach(function (x) {
      Object.keys(x[1]).forEach(function (nama) {
        var id = tahun + '|' + nama, r = CC.env.db.get('Kelas', id); if (!r) return;
        var v = x[1][nama] ? 'TRUE' : 'FALSE'; if (CC.benar(r[x[0]]) === CC.benar(v)) return;
        var o = {}; o[x[0]] = v; CC.env.db.update('Kelas', id, o); ubah[nama] = 1; if (x[0] === 'kunci') nSas++; else nSts++;
      });
    });
    var n = Object.keys(ubah).length, rinci = [nSts ? 'STS ' + nSts : '', nSas ? 'SAS ' + nSas : ''].filter(Boolean).join(', ');
    CC.catat(ctx, 'Ubah kunci nilai', n + ' kelas' + (rinci ? ' (' + rinci + ')' : ''));
    return { pesan: 'Kunci input nilai diperbarui (' + n + ' kelas' + (rinci ? ': ' + rinci : '') + ').' };
  });
} };
CC.A['pengguna.simpan'] = { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  var d = p.data || {};
  var o = { username: CC.str(d.username).toLowerCase(), email: CC.str(d.email).toLowerCase(), nama: CC.str(d.nama), nip: CC.str(d.nip),
    peran: CC.daftar(d.peran).map(function (x) { return x.toLowerCase(); }).filter(function (x) { return CC.PERAN[x]; }).join(','), aktif: d.aktif === false ? 'Nonaktif' : 'Aktif' };
  CC.wajib(o, ['username', 'nama', 'peran']);
  if (!/^[a-z0-9._@\-]{3,60}$/.test(o.username)) throw CC.galat('VALIDATION', 'Username 3–60 karakter: huruf kecil, angka, titik, strip.', { username: 'Format tidak valid.' });
  if (o.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(o.email)) throw CC.galat('VALIDATION', 'Format email tidak valid.', { email: 'Format tidak valid.' });
  var sandi = String(d.sandi || ''); if (sandi) CC.validSandi(sandi);
  var hasil = CC.env.kunci(function () {
    var id = CC.str(p.id) || CC.idPendek();
    var bentrok = CC.rows('Pengguna').filter(function (x) { return x.id !== id && (x.username === o.username || (o.email && x.email === o.email)); })[0];
    if (bentrok) throw CC.galat('VALIDATION', 'Username/email sudah dipakai ' + bentrok.nama + '.', { username: 'Sudah dipakai.' });
    var baru = !CC.env.db.get('Pengguna', id);
    if (baru) o.dibuat = CC.isoWaktu();
    CC.upsert('Pengguna', id, o);
    CC.catat(ctx, baru ? 'Tambah pengguna' : 'Ubah pengguna', o.nama + ' (' + o.peran + ')');
    return { id: id, baru: baru };
  });
  if (sandi) CC.setSandi(hasil.id, sandi);
  if (o.aktif !== 'Aktif' || sandi) CC.cabutSesi(hasil.id);
  return { id: hasil.id, pesan: 'Pengguna ' + o.nama + ' tersimpan.' + (sandi ? ' Password diperbarui.' : '') };
} };
CC.A['pengguna.hapus'] = { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  var id = CC.str(p.id); if (id === ctx.u.id) throw CC.galat('VALIDATION', 'Tidak bisa menghapus akun sendiri.');
  var hasil = CC.env.kunci(function () {
    var r = CC.env.db.get('Pengguna', id); if (!r) throw CC.galat('NOT_FOUND', 'Pengguna tidak ditemukan.');
    CC.env.db.hapus('Pengguna', id);
    CC.rows('Penugasan').filter(function (x) { return x.guru === id; }).forEach(function (x) { CC.env.db.hapus('Penugasan', x.id); });
    CC.rows('Kelas').filter(function (k) { return k.wali === id; }).forEach(function (k) { CC.env.db.update('Kelas', k.id, { wali: '' }); });
    CC.catat(ctx, 'Hapus pengguna', r.nama); return { pesan: r.nama + ' dihapus.' };
  });
  CC.env.rahasia.del('PW_' + id); CC.cabutSesi(id);
  return hasil;
} };
CC.A['pengguna.hapusBanyak'] = { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  var semua = (p.ids || []).slice(0, 500).map(CC.str), ids = semua.filter(function (id) { return id && id !== ctx.u.id; }), hapus = [];
  var hasil = CC.env.kunci(function () {
    ids.forEach(function (id) {
      var r = CC.env.db.get('Pengguna', id); if (!r) return; hapus.push(id); CC.env.db.hapus('Pengguna', id);
      CC.rows('Penugasan').filter(function (x) { return x.guru === id; }).forEach(function (x) { CC.env.db.hapus('Penugasan', x.id); });
      CC.rows('Kelas').filter(function (k) { return k.wali === id; }).forEach(function (k) { CC.env.db.update('Kelas', k.id, { wali: '' }); });
    });
    CC.catat(ctx, 'Hapus banyak pengguna', hapus.length + ' akun');
    return { pesan: hapus.length + ' pengguna dihapus.' + (semua.indexOf(ctx.u.id) >= 0 ? ' Akun Anda sendiri tidak dihapus.' : ''), jumlah: hapus.length };
  });
  hapus.forEach(function (id) { CC.env.rahasia.del('PW_' + id); CC.cabutSesi(id); });
  return hasil;
} };
CC.A['penugasan.simpan'] = { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  var guru = CC.str(p.guru), items = (p.items || []).slice(0, 60);
  return CC.env.kunci(function () {
    var tahun = CC.periodeAktif().tahun, u = CC.pengguna(guru); if (!u) throw CC.galat('NOT_FOUND', 'Guru tidak ditemukan.');
    var kelasOk = {}; CC.kelasTahun(tahun).forEach(function (k) { kelasOk[k.nama] = 1; });
    var mau = {}; items.forEach(function (x) { if (kelasOk[x.kelas] && CC.mapelByKode(x.mapel)) mau[x.mapel + '|' + x.kelas] = x; });
    CC.rows('Penugasan').filter(function (x) { return x.tahun === tahun && x.guru === guru; }).forEach(function (x) { if (!mau[x.mapel + '|' + x.kelas]) CC.env.db.hapus('Penugasan', x.id); else delete mau[x.mapel + '|' + x.kelas]; });
    Object.keys(mau).forEach(function (k) { var x = mau[k]; CC.env.db.insert('Penugasan', [{ id: CC.idPendek(), tahun: tahun, guru: guru, mapel: x.mapel, kelas: x.kelas }]); });
    var pr = CC.daftar(u.peran); if (items.length && pr.indexOf('guru') < 0) { pr.push('guru'); CC.env.db.update('Pengguna', u.id, { peran: pr.join(',') }); }
    CC.catat(ctx, 'Atur penugasan', u.nama + ' (' + items.length + ' kelas-mapel)');
    return { pesan: 'Penugasan ' + u.nama + ' tersimpan.' };
  });
} };

/* ---------- pengaturan */
CC.A['pengaturan.ambil'] = { roles: ['admin'], fn: function () {
  var s = CC.set(), R = CC.env.rahasia, cid = R.get('GOOGLE_CLIENT_ID') || '';
  return { set: s, kelas: CC.kelasTahun(s.TAHUN_AKTIF).map(function (k) { return { nama: k.nama, tingkat: k.tingkat, jurusan: k.jurusan, kunci: CC.benar(k.kunci), kunciSts: CC.benar(k.kunciSts), adaSts: CC.adaSts(k.tingkat, s.SEMESTER_AKTIF) }; }),
    agenda: CC.rows('Agenda').sort(function (a, b) { return CC.str(a.tanggal).localeCompare(CC.str(b.tanggal)); }),
    keamanan: { googleClientId: cid, daruratUser: R.get('EMERGENCY_USER') || 'darurat' }, periode: CC.daftarPeriode(), tahunDaftar: CC.daftarTahun(), keahlian: CC.keahlianSemua() };
} };
CC.A['pengaturan.simpan'] = { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  var d = p.data || {}, boleh = Object.keys(CC.DEFAULT);
  var b = ['BOBOT_TUGAS', 'BOBOT_UH', 'BOBOT_UTS', 'BOBOT_UAS'];
  if (b.some(function (k) { return d[k] !== undefined; })) {
    var cur = CC.set(), tot = 0;
    b.forEach(function (k) { var n = CC.num(d[k] !== undefined ? d[k] : cur[k]); if (n === null || n < 0 || n > 100) throw CC.galat('VALIDATION', 'Bobot harus 0–100.', (function () { var f = {}; f[k] = '0–100'; return f; })()); tot += n; });
    if (Math.round(tot) !== 100) throw CC.galat('VALIDATION', 'Total bobot harus 100% (sekarang ' + tot + '%).');
  }
  if (d.TAHUN_AKTIF !== undefined && !/^\d{4}\/\d{4}$/.test(CC.str(d.TAHUN_AKTIF))) throw CC.galat('VALIDATION', 'Tahun pelajaran berformat 2026/2027.', { TAHUN_AKTIF: 'Format 2026/2027' });
  if (d.SEMESTER_AKTIF !== undefined && ['Ganjil', 'Genap'].indexOf(d.SEMESTER_AKTIF) < 0) throw CC.galat('VALIDATION', 'Semester Ganjil atau Genap.');
  if (d.STS_KERTAS !== undefined && ['A4', 'F4', 'LEGAL'].indexOf(d.STS_KERTAS) < 0) throw CC.galat('VALIDATION', 'Ukuran kertas raport STS: A4, F4, atau LEGAL.');
  ['HARI_EFEKTIF', 'HARI_EFEKTIF_STS'].forEach(function (k) { if (d[k] !== undefined && CC.str(d[k]) !== '') { var n = CC.num(d[k]); if (n === null || n < 1 || n > 300 || Math.round(n) !== n) { var f = {}; f[k] = '1–300 hari'; throw CC.galat('VALIDATION', 'Hari efektif harus bilangan bulat 1–300.', f); } } });
  if (d.SAMPUL_KEAHLIAN !== undefined && CC.str(d.SAMPUL_KEAHLIAN)) {
    var kh = CC.json(d.SAMPUL_KEAHLIAN, null); if (!kh || typeof kh !== 'object' || Array.isArray(kh)) throw CC.galat('VALIDATION', 'Data keahlian sampul tidak valid.');
    var bersih = {}; Object.keys(kh).slice(0, 40).forEach(function (k) { var x = kh[k] || {}; bersih[CC.str(k).slice(0, 20)] = { bidang: CC.str(x.bidang).slice(0, 120), program: CC.str(x.program).slice(0, 120), konsentrasi: CC.str(x.konsentrasi).slice(0, 120) }; });
    d.SAMPUL_KEAHLIAN = JSON.stringify(bersih);
  }
  ['LOGO_KIRI', 'LOGO_KANAN', 'WATERMARK', 'LOGO_SAMPUL'].forEach(function (k) { if (d[k] && (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(d[k]) || d[k].length > 48000)) throw CC.galat('VALIDATION', 'Logo harus JPEG kecil (maks ±35 KB).'); });
  return CC.env.kunci(function () {
    var n = 0, ubahBobot = false;
    Object.keys(d).forEach(function (k) {
      if (boleh.indexOf(k) < 0) return;
      var v = CC.str(d[k]); if (CC.str(CC.set()[k]) === v) return;
      if (b.indexOf(k) >= 0) ubahBobot = true;
      CC.upsert('Pengaturan', k, { kunci: k, nilai: v }); n++;
    });
    CC._m = {};
    if (ubahBobot) {                                         // hitung ulang kolom na (untuk dibaca manusia di sheet)
      var per = CC.periode({}), t = CC.tabNilai(per), kt = {}; CC.kelasTahun(per.tahun).forEach(function (k) { kt[k.nama] = k; });
      CC.rows(t).forEach(function (r) { var na = CC.hitungNA(r, kt[r.kelas] ? CC.bobotUntuk(per, r.mapel, kt[r.kelas]) : CC.bobot()).na; na = na === null ? '' : na; if (String(r.na) !== String(na)) CC.env.db.update(t, r.id, { na: na }); });
    }
    CC.catat(ctx, 'Ubah pengaturan', n + ' isian'); return { pesan: n ? 'Pengaturan tersimpan (' + n + ' perubahan).' : 'Tidak ada perubahan.' };
  });
} };
CC.A['keamanan.simpan'] = { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  var IZIN = ['GOOGLE_CLIENT_ID'], n = 0;                     // allowlist (R5)
  IZIN.forEach(function (k) {
    var v = p[k]; if (v === undefined || v === '') return;
    if (v === '__HAPUS__') { CC.env.rahasia.del(k); n++; return; }
    if (k === 'GOOGLE_CLIENT_ID' && !/\.apps\.googleusercontent\.com$/.test(String(v).trim())) throw CC.galat('VALIDATION', 'Client ID harus berakhiran .apps.googleusercontent.com', { GOOGLE_CLIENT_ID: 'Format tidak valid.' });
    CC.env.rahasia.set(k, String(v).trim()); n++;
  });
  if (p.daruratBaru) { if (!ctx.u.darurat && !CC.punya(ctx.u, 'admin')) throw CC.galat('FORBIDDEN', 'Khusus admin.'); CC.validSandi(p.daruratBaru); CC.setSandi('darurat', p.daruratBaru); CC.cabutSesi('darurat'); n++; }
  return CC.env.kunci(function () { CC.catat(ctx, 'Ubah keamanan', n + ' isian'); return { pesan: 'Pengaturan keamanan tersimpan.' }; });
} };
CC.A['agenda.simpan'] = { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  var d = p.data || {}, o = { tanggal: CC.str(d.tanggal), jam: CC.str(d.jam), judul: CC.str(d.judul).slice(0, 80), tempat: CC.str(d.tempat).slice(0, 60), untuk: CC.daftar(d.untuk).join(',') || 'semua' };
  CC.wajib(o, ['tanggal', 'judul']);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(o.tanggal)) throw CC.galat('VALIDATION', 'Tanggal tidak valid.', { tanggal: 'Pilih tanggal.' });
  return CC.env.kunci(function () { var id = CC.str(p.id) || CC.idPendek(); CC.upsert('Agenda', id, o); CC.catat(ctx, 'Simpan agenda', o.judul); return { pesan: 'Agenda tersimpan.' }; });
} };
CC.A['agenda.hapus'] = { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  return CC.env.kunci(function () { var r = CC.env.db.get('Agenda', CC.str(p.id)); if (r) CC.env.db.hapus('Agenda', r.id); return { pesan: 'Agenda dihapus.' }; });
} };
CC.A['log.daftar'] = { roles: ['admin'], fn: function () {
  return { log: CC.rows(CC.tabLog()).slice(-200).reverse() };
} };

/* =====================================================================
   IMPOR (tempel dari Excel / migrasi spreadsheet lama)
   Berbasis NAMA HEADER, idempoten (upsert), dengan mode pindai (dry-run).
   ===================================================================== */
CC.ALIAS = {
  siswa: { no: ['no', 'nomor', 'noabsen', 'nourut'], nis: ['nis', 'noinduk', 'nomorinduk', 'nipd'], nisn: ['nisn'], nama: ['nama', 'namasiswa', 'namapesertadidik', 'namalengkap'],
    jk: ['jk', 'lp', 'jeniskelamin', 'gender', 'kelamin'], jurusan: ['jurusan', 'kompetensikeahlian', 'konsentrasikeahlian', 'program', 'programkeahlian'], kelas: ['kelas', 'rombel', 'rombonganbelajar'],
    tahun: ['tahun', 'tahunpelajaran', 'tahunajaran', 'tp'], aktif: ['aktif', 'status', 'statusaktif'] },
  mapel: { kode: ['kode', 'kodemapel', 'kodematapelajaran'], nama: ['nama', 'namamapel', 'matapelajaran', 'mapel', 'namamatapelajaran'], singkat: ['singkat', 'singkatan', 'alias'],
    kelompok: ['kelompok', 'kel'], jurusan: ['jurusan', 'kompetensikeahlian'], tingkat: ['tingkat', 'kelas'], urut: ['urut', 'urutan', 'no'], kkm: ['kkm', 'kktp'],
    raport: ['raport', 'tampildiraport', 'jenisraport', 'raportstssas'], induk: ['induk', 'judulkelompok', 'judulkelompoksts', 'kelompoksts', 'indukmapel'] },
  pengguna: { username: ['username', 'user', 'namapengguna'], email: ['email', 'emailgoogle', 'surel'], nama: ['nama', 'namaguru', 'namalengkap'], nip: ['nip', 'nuptk'], peran: ['peran', 'role', 'jabatan'], aktif: ['aktif', 'status'] },
  kelas: { nama: ['nama', 'kelas', 'namakelas', 'rombel'], tingkat: ['tingkat'], jurusan: ['jurusan', 'kompetensikeahlian'], wali: ['wali', 'walikelas', 'emailwali', 'usernamewali'] },
  nilai: { nisn: ['nisn'], nis: ['nis'], mapel: ['kodemapel', 'mapel', 'kode', 'matapelajaran'], uts: ['uts', 'sts', 'pts', 'sumatiftengahsemester'], uas: ['uas', 'sas', 'pas', 'sat', 'sumatifakhirsemester'], manual: ['na', 'nilaiakhir', 'nilairaport'] }
};
CC.petakan = function (jenis, head) {
  var A = CC.ALIAS[jenis] || {}, peta = {}, h = head.map(CC.norm);
  Object.keys(A).forEach(function (f) { for (var i = 0; i < h.length; i++) if (A[f].indexOf(h[i]) >= 0 && !(f in peta)) { peta[f] = i; break; } });
  if (jenis === 'nilai') { peta.tugas = []; peta.uh = []; h.forEach(function (x, i) { if (/^tugas\d*$/.test(x)) peta.tugas.push(i); if (/^(uh|ulanganharian|ph|sumatif(lingkup)?(materi)?)\d*$/.test(x)) peta.uh.push(i); }); }
  return peta;
};
CC.imporJalankan = function (ctx, jenis, head, data, opsi) {
  opsi = opsi || {};
  var pindai = !!opsi.pindai, peta = CC.petakan(jenis, head), res = { tambah: 0, ubah: 0, lewat: 0, galat: [], peta: {}, contoh: [] };
  Object.keys(peta).forEach(function (f) { res.peta[f] = Array.isArray(peta[f]) ? peta[f].map(function (i) { return head[i]; }) : head[peta[f]]; });
  var ambil = function (row, f) { return peta[f] === undefined ? '' : CC.str(row[peta[f]]); };
  var tahun = CC.periodeAktif().tahun, catatG = function (i, m) { if (res.galat.length < 30) res.galat.push('Baris ' + (i + 2) + ': ' + m); res.lewat++; };
  var kerja = function () {
    var seen = {};
    if (jenis === 'leger') return CC.imporLeger(ctx, head, data, opsi, res, pindai);
    data.forEach(function (row, i) {
      if (!row || row.join('') === '') return;
      var o = {}; Object.keys(peta).forEach(function (f) { if (!Array.isArray(peta[f])) o[f] = ambil(row, f); });
      var hasil;
      if (jenis === 'siswa') {
        var s = CC.normSiswa(o, tahun); if (!s.nisn || !s.nama) return catatG(i, 'NISN/NIS atau nama kosong.');
        if (seen[s.nisn]) return catatG(i, 'NISN ganda ' + s.nisn + '.'); seen[s.nisn] = 1;
        var ada = CC.env.db.get('Siswa', s.nisn), patch = {};
        Object.keys(s).forEach(function (k) { if (s[k] !== '' && (k !== 'aktif' || peta.aktif !== undefined)) patch[k] = s[k]; });
        if (!ada && !patch.aktif) patch.aktif = 'Aktif';
        if (ada) { var beda = Object.keys(patch).some(function (k) { return CC.str(ada[k]) !== CC.str(patch[k]); }); if (!beda) { res.lewat++; return; } }
        if (!pindai) CC.upsert('Siswa', s.nisn, patch); hasil = ada ? 'ubah' : 'tambah'; o = patch;
      } else if (jenis === 'mapel') {
        o.kode = CC.str(o.kode).toUpperCase(); if (!o.kode || !o.nama) return catatG(i, 'Kode atau nama mapel kosong.');
        o.kelompok = /umum|^a$/i.test(o.kelompok) ? 'Umum' : 'Kejuruan'; o.jurusan = CC.daftar(o.jurusan).join(','); o.tingkat = CC.daftar(o.tingkat).join(',');
        if ('raport' in o) o.raport = CC.normRaport(o.raport);
        hasil = CC.env.db.get('Mapel', o.kode) ? 'ubah' : 'tambah'; if (!pindai) { CC.pastikan('Mapel'); CC.upsert('Mapel', o.kode, o); }
      } else if (jenis === 'pengguna') {
        o.username = CC.str(o.username || o.email).toLowerCase(); o.email = CC.str(o.email).toLowerCase();
        if (!o.username || !o.nama) return catatG(i, 'Username/email atau nama kosong.');
        o.peran = CC.daftar(o.peran || 'guru').map(function (x) { x = x.toLowerCase(); return /wali/.test(x) ? 'wali' : /admin/.test(x) ? 'admin' : 'guru'; }).join(',');
        o.aktif = o.aktif ? (CC.benar(o.aktif) ? 'Aktif' : 'Nonaktif') : 'Aktif';
        var ex = CC.rows('Pengguna').filter(function (x) { return x.username === o.username || (o.email && x.email === o.email); })[0];
        hasil = ex ? 'ubah' : 'tambah'; if (!pindai) { if (!ex) o.dibuat = CC.isoWaktu(); CC.upsert('Pengguna', ex ? ex.id : CC.idPendek(), o); }
      } else if (jenis === 'kelas') {
        o.nama = CC.str(o.nama).replace(/\s+/g, ' '); var m = o.nama.match(/^(XII|XI|X)\s+([A-Za-z]+)/);
        o.tingkat = CC.str(o.tingkat).toUpperCase() || (m ? m[1] : ''); o.jurusan = CC.str(o.jurusan).toUpperCase() || (m ? m[2].toUpperCase() : '');
        if (!o.nama || CC.TINGKAT.indexOf(o.tingkat) < 0) return catatG(i, 'Nama kelas/tingkat tidak valid.');
        if (o.wali) { var w = CC.rows('Pengguna').filter(function (x) { return x.email === o.wali.toLowerCase() || x.username === o.wali.toLowerCase() || x.nama === o.wali; })[0]; o.wali = w ? w.id : ''; }
        o.tahun = tahun; var idk = tahun + '|' + o.nama; hasil = CC.env.db.get('Kelas', idk) ? 'ubah' : 'tambah';
        if (!pindai) { var ek = CC.env.db.get('Kelas', idk); if (ek && !o.wali) delete o.wali; o.kunci = ek ? ek.kunci : 'FALSE'; o.kunciSts = ek ? (ek.kunciSts || 'FALSE') : 'FALSE'; CC.upsert('Kelas', idk, o); }
      } else if (jenis === 'nilai') {
        var per = CC.periode(opsi), t = CC.tabNilai(per), sis = CC.env.db.get('Siswa', o.nisn) || CC.rows('Siswa').filter(function (x) { return x.nis === o.nis && o.nis; })[0];
        var mp = CC.mapelByKode(CC.str(o.mapel).toUpperCase()) || CC.semuaMapel().filter(function (x) { return CC.norm(x.nama) === CC.norm(o.mapel); })[0];
        if (!sis) return catatG(i, 'Siswa ' + (o.nisn || o.nis) + ' tidak ada di Data Siswa.'); if (!mp) return catatG(i, 'Mapel "' + o.mapel + '" tidak dikenal.');
        var kelasNama = opsi.kelas || sis.kelas, kl = CC.kelasTahun(per.tahun).filter(function (k) { return k.nama === kelasNama; })[0];
        var r = { nisn: sis.nisn, mapel: mp.kode, kelas: kelasNama, semester: kl ? CC.semesterAbs(kl.tingkat, per.semester) : '', tugas: CC.gabung(peta.tugas.map(function (j) { return row[j]; })), uh: CC.gabung(peta.uh.map(function (j) { return row[j]; })),
          uts: CC.num(o.uts) === null ? '' : CC.num(o.uts), uas: CC.num(o.uas) === null ? '' : CC.num(o.uas), manual: CC.num(o.manual) === null ? '' : CC.num(o.manual), guru: ctx.u.id, diubah: CC.isoWaktu() };
        var na = CC.hitungNA(r, kl ? CC.bobotUntuk(per, mp.kode, kl) : CC.bobot()).na; r.na = na === null ? '' : na;
        if (!pindai) CC.pastikan(t, 'Nilai_P');
        hasil = CC.env.db.ada(t) && CC.env.db.get(t, sis.nisn + '|' + mp.kode) ? 'ubah' : 'tambah';
        if (!pindai) CC.upsert(t, sis.nisn + '|' + mp.kode, r); o = r;
      } else throw CC.galat('VALIDATION', 'Jenis impor tidak dikenal.');
      res[hasil]++; if (res.contoh.length < 5) res.contoh.push(o);
    });
    if (!pindai) CC.catat(ctx, 'Impor ' + jenis, res.tambah + ' tambah, ' + res.ubah + ' ubah');
    return res;
  };
  return pindai ? kerja() : CC.env.kunci(kerja);
};
CC.imporLeger = function (ctx, head, data, opsi, res, pindai) {      // format leger: 1 baris/siswa, kolom = mapel → nilai akhir (manual)
  var per = CC.periode(opsi), t = CC.tabNilai(per), h = head.map(CC.norm), iN = h.indexOf('nisn'), iS = h.indexOf('nis'), kol = [];
  head.forEach(function (x, i) { var n = CC.norm(x); var m = CC.semuaMapel().filter(function (mp) { return CC.norm(mp.kode) === n || CC.norm(mp.singkat) === n || CC.norm(mp.nama) === n; })[0]; if (m) kol.push([i, m]); });
  res.peta = { nisn: head[iN] || head[iS] || '(tidak ada)', mapel: kol.map(function (k) { return head[k[0]] + ' → ' + k[1].kode; }) };
  if (!kol.length) throw CC.galat('VALIDATION', 'Tidak ada kolom yang cocok dengan kode/singkatan/nama mapel.');
  if (!pindai) CC.pastikan(t, 'Nilai_P');
  data.forEach(function (row, i) {
    if (!row || row.join('') === '') return;
    var id = CC.str(row[iN >= 0 ? iN : iS]), sis = CC.env.db.get('Siswa', id) || CC.rows('Siswa').filter(function (x) { return x.nis === id && id; })[0];
    if (!sis) { if (res.galat.length < 30) res.galat.push('Baris ' + (i + 2) + ': siswa ' + id + ' tidak ada.'); res.lewat++; return; }
    var kelasNama = opsi.kelas || sis.kelas, kl = CC.kelasTahun(per.tahun).filter(function (k) { return k.nama === kelasNama; })[0];
    kol.forEach(function (k) {
      var v = CC.num(row[k[0]]); if (v === null) return;
      var rid = sis.nisn + '|' + k[1].kode, ada = CC.env.db.ada(t) && CC.env.db.get(t, rid);
      if (!pindai) CC.upsert(t, rid, ada ? { manual: v, na: ada.tugas || ada.uh || ada.uts !== '' || ada.uas !== '' ? ada.na : Math.round(v) } : { nisn: sis.nisn, mapel: k[1].kode, kelas: kelasNama, semester: kl ? CC.semesterAbs(kl.tingkat, per.semester) : '', tugas: '', uh: '', uts: '', uas: '', manual: v, na: Math.round(v), guru: ctx.u.id, diubah: CC.isoWaktu() });
      res[ada ? 'ubah' : 'tambah']++;
    });
  });
  if (!pindai) CC.catat(ctx, 'Impor leger', per.tahun + ' ' + per.semester + ': ' + res.tambah + ' nilai');
  return res;
};
CC.A['impor.jalankan'] = { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  var rows = p.rows || [];
  if (rows.length < 2) throw CC.galat('VALIDATION', 'Tempel minimal 1 baris header + 1 baris data.');
  if (rows.length > 3001) throw CC.galat('VALIDATION', 'Maksimal 3.000 baris per impor. Pecah menjadi beberapa bagian.');
  return CC.imporJalankan(ctx, CC.str(p.jenis), rows[0].map(CC.str), rows.slice(1), { pindai: !!p.pindai, tahun: p.tahun, semester: p.semester, kelas: p.kelas });
} };

/* ---------- tambah tahun pelajaran secara manual */
CC.A['tahun.tambah'] = { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  var t = CC.str(p.tahun).replace(/\s+/g, ''), m = t.match(/^(\d{4})\/(\d{4})$/);
  if (!m || +m[2] !== +m[1] + 1) throw CC.galat('VALIDATION', 'Tahun pelajaran berformat 2027/2028 (tahun kedua = tahun pertama + 1).', { tahun: 'Contoh: 2027/2028' });
  return CC.env.kunci(function () {
    if (CC.daftarTahun().indexOf(t) >= 0) { if (!p.aktifkan) throw CC.galat('VALIDATION', 'Tahun ' + t + ' sudah ada.', { tahun: 'Sudah ada.' }); }
    else { var st = CC.set(), arr = CC.str(st.TAHUN_DAFTAR).split(',').filter(Boolean); arr.push(t); CC.upsert('Pengaturan', 'TAHUN_DAFTAR', { kunci: 'TAHUN_DAFTAR', nilai: arr.join(',') }); }
    if (p.aktifkan) { CC.upsert('Pengaturan', 'TAHUN_AKTIF', { kunci: 'TAHUN_AKTIF', nilai: t }); CC.upsert('Pengaturan', 'SEMESTER_AKTIF', { kunci: 'SEMESTER_AKTIF', nilai: 'Ganjil' }); }
    CC.catat(ctx, 'Tambah tahun pelajaran', t + (p.aktifkan ? ' (diaktifkan)' : ''));
    return { pesan: 'Tahun pelajaran ' + t + (p.aktifkan ? ' ditambahkan dan diaktifkan.' : ' ditambahkan.') };
  });
} };

/* ---------- pergantian tahun pelajaran (naik kelas) */
CC.A['tahun.baru'] = { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  var baru = CC.str(p.tahun);
  if (!/^\d{4}\/\d{4}$/.test(baru)) throw CC.galat('VALIDATION', 'Tahun baru berformat 2027/2028.', { tahun: 'Format 2027/2028' });
  var kerja = function () {
    var lama = CC.periodeAktif().tahun; if (baru === lama) throw CC.galat('VALIDATION', 'Tahun baru sama dengan tahun aktif.');
    var naik = { X: 'XI', XI: 'XII' }, peta = {}, kelasBaru = [], lulus = 0, pindah = 0;
    CC.kelasTahun(lama).forEach(function (k) {
      if (!naik[k.tingkat]) { peta[k.nama] = null; return; }
      var nm = k.nama.replace(new RegExp('^' + k.tingkat + '\\b'), naik[k.tingkat]);
      peta[k.nama] = nm; kelasBaru.push({ id: baru + '|' + nm, tahun: baru, nama: nm, tingkat: naik[k.tingkat], jurusan: k.jurusan, wali: '', kunci: 'FALSE', kunciSts: 'FALSE' });
    });
    var siswa = CC.rows('Siswa').filter(function (s) { return CC.benar(s.aktif === '' ? 'ya' : s.aktif) && peta.hasOwnProperty(s.kelas); });
    var kep = CC.keputusanTerbaru(), tinggal = 0, tk = {};            /* kelas XII yang tidak lulus tetap di kelasnya */
    siswa.forEach(function (s) { if (peta[s.kelas] === null && kep[CC.str(s.nisn)] === 'tidak lulus') { s._tinggal = true; tinggal++; tk[s.kelas] = 1; } });
    CC.kelasTahun(lama).forEach(function (k) { if (tk[k.nama]) kelasBaru.push({ id: baru + '|' + k.nama, tahun: baru, nama: k.nama, tingkat: k.tingkat, jurusan: k.jurusan, wali: '', kunci: 'FALSE', kunciSts: 'FALSE' }); });
    siswa.forEach(function (s) { if (s._tinggal) return; if (peta[s.kelas] === null) lulus++; else pindah++; });
    if (!p.pindai) {
      kelasBaru.forEach(function (k) { if (!CC.env.db.get('Kelas', k.id)) CC.env.db.insert('Kelas', [k]); });
      siswa.forEach(function (s) { if (s._tinggal) CC.env.db.update('Siswa', s.id, { tahun: baru }); else if (peta[s.kelas] === null) CC.env.db.update('Siswa', s.id, { aktif: 'Lulus' }); else CC.env.db.update('Siswa', s.id, { kelas: peta[s.kelas], tahun: baru }); });
      CC.upsert('Pengaturan', 'TAHUN_AKTIF', { kunci: 'TAHUN_AKTIF', nilai: baru }); CC.upsert('Pengaturan', 'SEMESTER_AKTIF', { kunci: 'SEMESTER_AKTIF', nilai: 'Ganjil' });
      CC.catat(ctx, 'Tahun pelajaran baru', lama + ' → ' + baru + ': ' + pindah + ' naik, ' + lulus + ' lulus, ' + tinggal + ' tidak lulus tetap di kelas XII');
    }
    return { kelasBaru: kelasBaru.map(function (k) { return k.nama; }), naik: pindah, lulus: lulus, pesan: p.pindai ? 'Pratinjau siap.' : 'Tahun ' + baru + ' aktif. Tambahkan kelas X baru, wali kelas, dan penugasan guru.' };
  };
  return p.pindai ? kerja() : CC.env.kunci(kerja);
} };

/* =====================================================================
   TRANSKRIP NILAI (kelas XII, khusus admin & wali kelas XII)
   Nilai semester 1–6 untuk 14 mapel transkrip (sama untuk semua jurusan) diisi wali kelas, atau diambil dari nilai raport
   yang sudah ada di aplikasi. NILAI tiap mapel = rata-rata berbobot semester yang terisi: Σ(bobot × nilai) ÷ Σ bobot.
   Rata rata = rata-rata NILAI semua mapel yang terisi. Hitungan dilakukan di browser (Ekspor.hitungTranskrip) agar
   perubahan bobot langsung terlihat; server menyimpan nilai mentah per semester.
   ===================================================================== */
CC.MAPEL_TRANSKRIP = [
  ['PABP', 'Pendidikan Agama dan Budi Pekerti', 'A', 'PABP'], ['PP', 'Pendidikan Pancasila', 'A', 'PP'], ['BIND', 'Bahasa Indonesia', 'A', 'B.IND'],
  ['PJOK', 'Pendidikan Jasmani, Olahraga dan Kesehatan', 'A', 'PJOK'], ['SEJ', 'Sejarah', 'A', 'SEJ'], ['SB', 'Seni Budaya', 'A', 'SB'],
  ['MTK', 'Matematika', 'B', 'MTK'], ['BING', 'Bahasa Inggris', 'B', 'B.ING'], ['INF', 'Informatika', 'B', 'INF'], ['IPAS', 'Projek Ilmu Pengetahuan Alam dan Sosial', 'B', 'IPAS'],
  ['DDPK', 'Dasar-dasar Program Keahlian', 'B', 'DDPK'], ['KK', 'Konsentrasi Keahlian', 'B', 'KK'], ['PKK', 'Projek Kreatif dan Kewirausahaan', 'B', 'PKK'], ['PKL', 'Praktik Kerja Lapangan', 'B', 'PKL']
].map(function (x) { return { kode: x[0], nama: x[1], kel: x[2], singkat: x[3] }; });
CC.KELOMPOK_TRANSKRIP = { A: 'A. Kelompok Mata Pelajaran Umum', B: 'B. Kelompok Mata Pelajaran Kejuruan' };
CC.SMT_TRANSKRIP = [1, 2, 3, 4, 5, 6];
CC.waliXII = function (u) { var t = CC.periodeAktif().tahun; return CC.kelasTahun(t).some(function (k) { return k.wali === u.id && k.tingkat === 'XII'; }); };
/* Semester ke-n siswa kelas XII tahun T: 1–2 = kelas X (T-2), 3–4 = kelas XI (T-1), 5–6 = kelas XII (T). Ganjil = semester ganjil. */
CC.periodeTranskrip = function (tahun, smt) {
  var a = Number(String(tahun).slice(0, 4)) - (smt <= 2 ? 2 : smt <= 4 ? 1 : 0);
  return { tahun: a + '/' + (a + 1), semester: smt % 2 ? 'Ganjil' : 'Genap', tingkat: smt <= 2 ? 'X' : smt <= 4 ? 'XI' : 'XII' };
};
CC.bobotTranskrip = function () {
  var a = CC.str(CC.set().TR_BOBOT).split('|').map(function (x) { var n = CC.num(x); return n === null || n < 0 ? 0 : n; }).slice(0, 6);
  while (a.length < 6) a.push(1);
  return a.some(function (x) { return x > 0; }) ? a : [1, 1, 1, 1, 1, 1];
};
/* Mapel raport aplikasi → mapel transkrip menurut nama/singkatan (dipakai "Isi dari nilai raport"). Kolom induk sengaja tidak dipakai:
   PKK dan Koding dan Kecerdasan Artifisial berinduk KK/DDPK di raport STS tetapi berdiri sendiri. Mapel lain (mis. mapel pilihan, mulok) tidak dipetakan. */
CC.kodeTranskrip = function (m) {
  var n = CC.norm(m && m.nama), s = CC.norm(m && m.singkat), awal = function (t) { return n.indexOf(t) === 0; };
  if (awal('pendidikanagama') || s === 'pai' || s === 'pabp') return 'PABP';
  if (n.indexOf('pancasila') >= 0 || s === 'ppkn') return 'PP';
  if (awal('bahasaindonesia') || s === 'bind') return 'BIND';
  if (awal('pendidikanjasmani') || s === 'pjok') return 'PJOK';
  if (awal('sejarah') || s === 'sej') return 'SEJ';
  if (awal('senibudaya') || awal('seni') || s === 'sb') return 'SB';
  if (awal('matematika') || s === 'mtk') return 'MTK';
  if (awal('bahasainggris') || s === 'bing') return 'BING';
  if (n === 'informatika' || s === 'inf') return 'INF';
  if (n.indexOf('ilmupengetahuanalam') >= 0 || s === 'ipas') return 'IPAS';
  if (awal('dasardasar') || s === 'ddpk') return 'DDPK';
  if (awal('konsentrasikeahlian') || s === 'kk') return 'KK';
  if ((n.indexOf('kreatif') >= 0 && n.indexOf('kewirausahaan') >= 0) || s === 'pkk') return 'PKK';
  if (n.indexOf('praktikkerja') >= 0 || s === 'pkl') return 'PKL';
  return '';
};
CC.nilaiSmtTranskrip = function (v) {
  var o = CC.json(v, {}) || {}, out = {};
  CC.MAPEL_TRANSKRIP.forEach(function (m) { var n = CC.num(o[m.kode]); if (n !== null) out[m.kode] = n; });
  return out;
};
CC.nomorTranskrip = function (tpl, tahunLulus) {   /* satu nomor untuk semua siswa; {urut} dari versi lama dibaca 01 */
  return CC.str(tpl).replace(/\{urut\}/gi, '01').replace(/\{tahun\}/gi, tahunLulus);
};
/* Siswa kelas XII pada tahun itu: tahun aktif = siswa aktif di kelas; tahun lalu = siswa yang punya nilai/raport kelas itu. */
CC.anggotaTranskrip = function (kls, tahun) {
  var a = CC.periodeAktif();
  if (tahun === a.tahun) return CC.anggota(kls, CC.periode({ tahun: tahun, semester: a.semester }));
  var seen = {}, out = [];
  ['Ganjil', 'Genap'].forEach(function (sm) { CC.anggota(kls, CC.periode({ tahun: tahun, semester: sm })).forEach(function (s) { if (!seen[s.nisn]) { seen[s.nisn] = 1; out.push(s); } }); });
  return out.sort(CC.urutNama);
};
CC.kelasTranskrip = function (u, p) {
  var tahun = CC.str(p.tahun) || CC.periodeAktif().tahun;
  if (!/^\d{4}\/\d{4}$/.test(tahun)) throw CC.galat('VALIDATION', 'Tahun pelajaran harus berformat 2026/2027.');
  if (CC.str(p.kelas) === '*') {
    var daftar = CC.kelasTahun(tahun).filter(function (k) { return k.tingkat === 'XII' && (CC.punya(u, 'admin') || CC.waliDari(u, tahun).indexOf(k.nama) >= 0); })
      .sort(function (a, b) { return String(a.nama).localeCompare(String(b.nama), 'id', { numeric: true }); });
    if (!daftar.length) throw CC.galat('FORBIDDEN', 'Tidak ada kelas XII yang bisa dibuka.');
    return { tahun: tahun, semua: true, daftar: daftar, kls: { nama: 'Semua kelas XII', jurusan: '', wali: '' } };
  }
  var kls = CC.kelas(tahun, CC.str(p.kelas));
  if (kls.tingkat !== 'XII') throw CC.galat('VALIDATION', 'Transkrip nilai hanya untuk kelas XII.');
  CC.bolehKelas(u, kls.nama, { tahun: tahun });
  return { tahun: tahun, kls: kls, daftar: [kls] };
};
/* anggota semua kelas pada k (1 kelas atau semua kelas XII), tiap siswa ditandai kelasnya */
CC.anggotaTranskripK = function (k) {
  var seen = {}, out = [];
  k.daftar.forEach(function (kl) { CC.anggotaTranskrip(kl, k.tahun).forEach(function (x) { if (seen[x.nisn]) return; seen[x.nisn] = 1; out.push({ s: x, kls: kl }); }); });
  return out;
};
CC.A['transkrip.kelas'] = { roles: ['wali', 'admin'], fn: function (ctx, p) {
  var k = CC.kelasTranskrip(ctx.u, p), kls = k.kls, s = CC.set(), idx = {};
  CC.rows('Transkrip').forEach(function (r) { if (r.nisn) idx[r.nisn] = r; });
  var tl = CC.str(s.TR_TGL_LULUS), thnLulus = /^\d{4}-/.test(tl) ? tl.slice(0, 4) : k.tahun.slice(5), nomor = CC.nomorTranskrip(s.TR_NOMOR, thnLulus), khK = {};
  var keahlian = function (kl) {
    if (!khK[kl.nama]) { var kh = CC.keahlianSampul(kl.jurusan, kl.jurusanAsli); khK[kl.nama] = { program: kh.program || kh.nama, konsentrasi: CC.str(kh.konsentrasi).replace(/\s*\([^)]*\)\s*$/, '').trim() || kh.nama }; }
    return khK[kl.nama];
  };
  var siswa = CC.anggotaTranskripK(k).map(function (a, i) {
    var x = a.s, r = idx[x.nisn] || {}, nilai = CC.SMT_TRANSKRIP.map(function (n) { return CC.nilaiSmtTranskrip(r['s' + n]); });
    return { nisn: x.nisn, nis: CC.str(x.nis), nisnAsli: x.nisn !== CC.str(x.nis) ? x.nisn : '', nama: x.nama, jk: x.jk, urut: i + 1, tempatLahir: CC.str(r.tempatLahir), tanggalLahir: CC.str(r.tanggalLahir), noIjazah: CC.str(r.noIjazah), noTranskrip: CC.str(r.noTranskrip),
      nomorOtomatis: nomor, kelas: a.kls.nama, keahlian: keahlian(a.kls), nilai: nilai, diubah: CC.str(r.diubah) };
  });
  return {
    kelas: k.semua ? '*' : kls.nama, label: kls.nama, semua: !!k.semua, daftarKelas: k.daftar.map(function (x) { return x.nama; }),
    tahun: k.tahun, jurusan: kls.jurusan, wali: k.semua ? '' : CC.namaPengguna(kls.wali),
    keahlian: k.semua ? null : keahlian(kls),
    mapel: CC.MAPEL_TRANSKRIP, kelompok: CC.KELOMPOK_TRANSKRIP, bobot: CC.bobotTranskrip(), siswa: siswa,
    periodeSmt: CC.SMT_TRANSKRIP.map(function (n) { var pt = CC.periodeTranskrip(k.tahun, n); return { smt: n, tahun: pt.tahun, semester: pt.semester, tingkat: pt.tingkat, adaRaport: CC.env.db.ada(CC.tabNilai(CC.periode(pt))) }; }),
    atur: { nomor: CC.str(s.TR_NOMOR).replace(/\{urut\}/gi, '01'), nomorCetak: nomor, tglLulus: tl, tglCetak: CC.str(s.TR_TGL_CETAK), kota: s.TR_KOTA, satuan: s.TR_SATUAN, npsn: CC.str(s.NPSN) || CC.str(s.SAMPUL_NPSN), kop: s.TR_KOP, alamat: s.TR_ALAMAT, kepsek: s.KEPSEK,
      logo: CC.str(s.TR_LOGO) || CC.str(s.LOGO_KIRI), logoSendiri: !!CC.str(s.TR_LOGO), logoRaport: CC.str(s.LOGO_KIRI) },
    bisaAtur: CC.punya(ctx.u, 'admin')
  };
} };
/* Simpan nilai satu semester (nilai = { nisn: { kodeMapel: nilai } }) dan/atau identitas transkrip (identitas = { nisn: {...} }). */
CC.A['transkrip.simpan'] = { roles: ['wali', 'admin'], tulis: true, fn: function (ctx, p) {
  var k = CC.kelasTranskrip(ctx.u, p), smt = CC.num(p.smt), nilai = p.nilai && typeof p.nilai === 'object' ? p.nilai : null, ident = p.identitas && typeof p.identitas === 'object' ? p.identitas : null;
  var paket = [];   /* [[semester, { kunci: { kodeMapel: nilai } }], ...] */
  if (nilai) paket.push([smt, nilai]);
  if (p.nilaiSmt && typeof p.nilaiSmt === 'object') Object.keys(p.nilaiSmt).forEach(function (n) { if (p.nilaiSmt[n] && typeof p.nilaiSmt[n] === 'object') paket.push([CC.num(n), p.nilaiSmt[n]]); });
  paket.forEach(function (x) { if (CC.SMT_TRANSKRIP.indexOf(x[0]) < 0) throw CC.galat('VALIDATION', 'Semester harus 1–6.'); });
  var ang = {}, kode = {}, ubah = {}, salah = [];
  CC.anggotaTranskripK(k).forEach(function (a) { ang[a.s.nisn] = a.s; });
  CC.MAPEL_TRANSKRIP.forEach(function (m) { kode[m.kode] = 1; });
  var cekSiswa = function (n) { if (!ang[n]) throw CC.galat('VALIDATION', 'Siswa ' + n + ' bukan anggota ' + (k.semua ? 'kelas XII yang bisa Anda ubah' : 'kelas ' + k.kls.nama) + '.'); };
  paket.forEach(function (pk) {
    Object.keys(pk[1]).slice(0, 300).forEach(function (n) {
      cekSiswa(n); var o = {}, src = pk[1][n] || {};
      Object.keys(src).forEach(function (kd) {
        var v = src[kd]; if (!kode[kd] || v === null || v === undefined || CC.str(v) === '') return;
        var x = CC.num(v); if (x === null || x < 0 || x > 100) { salah.push(ang[n].nama + ' (' + kd + ', semester ' + pk[0] + ')'); return; }
        o[kd] = CC.bulat2(x);
      });
      (ubah[n] = ubah[n] || {})['s' + pk[0]] = Object.keys(o).length ? JSON.stringify(o) : '';
    });
  });
  if (salah.length) throw CC.galat('VALIDATION', 'Nilai harus 0–100: ' + salah.slice(0, 5).join(', ') + (salah.length > 5 ? ' dan ' + (salah.length - 5) + ' lainnya' : '') + '.');
  if (ident) Object.keys(ident).slice(0, 300).forEach(function (n) {
    cekSiswa(n); var d = ident[n] || {}, o = ubah[n] = ubah[n] || {}, tg = CC.str(d.tanggalLahir);
    if (tg && !/^\d{4}-\d{2}-\d{2}$/.test(tg)) throw CC.galat('VALIDATION', 'Tanggal lahir ' + ang[n].nama + ' tidak valid.');
    if (d.tanggalLahir !== undefined) o.tanggalLahir = tg;
    if (d.tempatLahir !== undefined) o.tempatLahir = CC.str(d.tempatLahir).slice(0, 60);
    if (d.noIjazah !== undefined) o.noIjazah = CC.str(d.noIjazah).slice(0, 40);
    if (d.noTranskrip !== undefined) o.noTranskrip = CC.str(d.noTranskrip).slice(0, 80);
  });
  var daftar = Object.keys(ubah);
  if (!daftar.length) return { pesan: 'Tidak ada perubahan.', n: 0 };
  return CC.env.kunci(function () {
    CC.pastikan('Transkrip');
    var w = CC.isoWaktu();
    daftar.forEach(function (n) { CC.upsert('Transkrip', n, Object.assign({ nisn: n }, ubah[n], { oleh: ctx.u.id, diubah: w })); });
    var smtL = paket.map(function (x) { return x[0]; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).sort();
    CC.catat(ctx, 'Transkrip nilai', k.kls.nama + (smtL.length ? ' · nilai semester ' + smtL.join(', ') : '') + (ident ? ' · data siswa' : '') + (p.impor ? ' · impor Excel' : '') + ' (' + daftar.length + ' siswa)');
    return { pesan: p.impor ? 'Impor Excel selesai: ' + daftar.length + ' siswa diperbarui.' : (smtL.length === 1 && !ident ? 'Nilai semester ' + smtL[0] : smtL.length ? 'Nilai transkrip' : 'Data transkrip') + ' ' + daftar.length + ' siswa disimpan.', n: daftar.length };
  });
} };
/* Bobot semester & isian cetak transkrip (admin). */
CC.A['transkrip.atur'] = { roles: ['admin'], tulis: true, fn: function (ctx, p) {
  var d = {}, f = {};
  if (p.bobot !== undefined) {
    var b = (Array.isArray(p.bobot) ? p.bobot : []).slice(0, 6).map(CC.num);
    if (b.length !== 6 || b.some(function (x) { return x === null || x < 0 || x > 100; })) throw CC.galat('VALIDATION', 'Bobot tiap semester harus angka 0–100.');
    if (!b.some(function (x) { return x > 0; })) throw CC.galat('VALIDATION', 'Minimal satu semester harus berbobot lebih dari 0.');
    d.TR_BOBOT = b.map(function (x) { return CC.bulat2(x); }).join('|');
  }
  var teks = { nomor: ['TR_NOMOR', 120], kota: ['TR_KOTA', 60], satuan: ['TR_SATUAN', 120], kop: ['TR_KOP', 400], alamat: ['TR_ALAMAT', 400] };
  Object.keys(teks).forEach(function (k) { if (p[k] !== undefined) d[teks[k][0]] = String(p[k] === null ? '' : p[k]).replace(/\r/g, '').split('\n').map(function (x) { return x.trim(); }).join('\n').trim().slice(0, teks[k][1]); });
  if (p.logo !== undefined) {
    var lg = CC.str(p.logo);
    if (lg && (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(lg) || lg.length > 48000)) throw CC.galat('VALIDATION', 'Logo harus JPEG kecil (maks ±35 KB).', { logo: 'Gambar tidak valid.' });
    d.TR_LOGO = lg;
  }
  [['tglLulus', 'TR_TGL_LULUS'], ['tglCetak', 'TR_TGL_CETAK']].forEach(function (x) { if (p[x[0]] === undefined) return; var v = CC.str(p[x[0]]); if (v && !/^\d{4}-\d{2}-\d{2}$/.test(v)) f[x[0]] = 'Tanggal tidak valid.'; d[x[1]] = v; });
  if (Object.keys(f).length) throw CC.galat('VALIDATION', 'Periksa isian tanggal.', f);
  var cur = CC.set(), ubah = Object.keys(d).filter(function (k) { return CC.str(cur[k]) !== d[k]; });
  if (!ubah.length) return { pesan: 'Tidak ada perubahan.' };
  return CC.env.kunci(function () {
    ubah.forEach(function (k) { CC.upsert('Pengaturan', k, { kunci: k, nilai: d[k] }); });
    CC._m = {};
    CC.catat(ctx, 'Pengaturan transkrip', ubah.join(', '));
    return { pesan: ubah.length === 1 && ubah[0] === 'TR_BOBOT' ? 'Bobot semester disimpan.' : ubah.length === 1 && ubah[0] === 'TR_LOGO' ? (d.TR_LOGO ? 'Logo transkrip disimpan.' : 'Logo transkrip dihapus, kembali memakai logo raport.') : 'Pengaturan transkrip disimpan.' };
  });
} };
/* Nilai raport yang sudah ada di aplikasi untuk semester n (Nilai Akhir SAS, sama dengan leger), dipetakan ke mapel transkrip.
   Beberapa mapel raport yang masuk satu mapel transkrip (mis. Konsentrasi Keahlian) dirata-rata. */
CC.A['transkrip.dariRaport'] = { roles: ['wali', 'admin'], fn: function (ctx, p) {
  var k = CC.kelasTranskrip(ctx.u, p), smt = CC.num(p.smt);
  if (CC.SMT_TRANSKRIP.indexOf(smt) < 0) throw CC.galat('VALIDATION', 'Semester harus 1–6.');
  var per = CC.periode(CC.periodeTranskrip(k.tahun, smt)), t = CC.tabNilai(per), mau = {}, out = { nilai: {}, sumber: per.semester + ' ' + per.tahun, kelasAsal: [], tanpaPeta: [], jumlah: 0 };
  if (!CC.env.db.ada(t)) return out;
  CC.anggotaTranskripK(k).forEach(function (a) { mau[a.s.nisn] = 1; });
  var asal = {}, kt = {}, tanpa = {};
  CC.rows(t).forEach(function (r) { if (mau[r.nisn] && r.kelas) asal[r.kelas] = 1; });
  CC.kelasTahun(per.tahun).forEach(function (x) { kt[x.nama] = x; });
  Object.keys(asal).sort().forEach(function (nm) {
    var kl = kt[nm]; if (!kl) return;
    var lg = CC.leger(kl, per), peta = {};
    lg.mapel.forEach(function (m) { var kd = CC.kodeTranskrip(CC.mapelByKode(m.kode) || m); if (kd) peta[m.kode] = kd; else tanpa[m.nama] = 1; });
    lg.baris.forEach(function (b) {
      if (!mau[b.nisn]) return;
      var kum = {}, o = out.nilai[b.nisn] = out.nilai[b.nisn] || {};
      Object.keys(peta).forEach(function (kode) { var v = b.nilai[kode]; if (v !== null && v !== undefined) (kum[peta[kode]] = kum[peta[kode]] || []).push(v); });
      Object.keys(kum).forEach(function (kd) { o[kd] = CC.bulat2(CC.rata(kum[kd])); out.jumlah++; });
    });
    out.kelasAsal.push(nm);
  });
  out.tanpaPeta = Object.keys(tanpa);
  return out;
} };
/* Data contoh transkrip untuk kelas XII (mode demo / isiDataContoh). Generator acak sendiri agar data contoh lain tidak berubah.
   Semester 1–4 dan 6 terisi, semester 5 sengaja kosong untuk mencoba "Isi dari nilai raport". */
CC.contohTranskrip = function (kelas, siswa, nilai) {
  var seed = 1708, acak = function () { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  var xii = {}, rt = {}, out = [];
  kelas.forEach(function (k) { if (k.tingkat === 'XII') xii[k.nama] = 1; });
  nilai.forEach(function (r) { if (r.na !== '' && r.na !== null && r.na !== undefined) (rt[r.nisn] = rt[r.nisn] || []).push(Number(r.na)); });
  var MP = { 1: ['PABP', 'PP', 'BIND', 'PJOK', 'SEJ', 'SB', 'MTK', 'BING', 'INF', 'IPAS', 'DDPK'], 2: ['PABP', 'PP', 'BIND', 'PJOK', 'SEJ', 'SB', 'MTK', 'BING', 'INF', 'IPAS', 'DDPK'],
    3: ['PABP', 'PP', 'BIND', 'PJOK', 'SEJ', 'MTK', 'BING', 'KK', 'PKK'], 4: ['PABP', 'PP', 'BIND', 'PJOK', 'SEJ', 'MTK', 'BING', 'KK', 'PKK'], 6: ['PABP', 'PP', 'BIND', 'MTK', 'BING', 'KK', 'PKK', 'PKL'] };
  var KOTA = ['Tangerang', 'Tangerang', 'Jakarta', 'Serang', 'Bogor', 'Lebak'], urut = 0;
  siswa.forEach(function (s) {
    if (!xii[s.kelas]) return; urut++;
    var dasar = rt[s.nisn] && rt[s.nisn].length ? rt[s.nisn].reduce(function (a, b) { return a + b; }, 0) / rt[s.nisn].length : 80;
    var r = { id: s.nisn, nisn: s.nisn, tempatLahir: KOTA[Math.floor(acak() * KOTA.length)], tanggalLahir: urut % 9 === 4 ? '' : '2008-' + ('0' + (1 + Math.floor(acak() * 12))).slice(-2) + '-' + ('0' + (1 + Math.floor(acak() * 28))).slice(-2),
      noIjazah: urut % 9 === 7 ? '' : '1412026' + String(13600000 + Math.floor(acak() * 99999)), noTranskrip: '', s5: '', oleh: '', diubah: CC.isoWaktu() };
    [1, 2, 3, 4, 6].forEach(function (n) { var o = {}; MP[n].forEach(function (kd) { o[kd] = CC.bulat2(Math.max(70, Math.min(98, dasar + (acak() - 0.45) * 10))); }); r['s' + n] = JSON.stringify(o); });
    out.push(r);
  });
  return out;
};

/* =====================================================================
   DATA AWAL & DATA CONTOH (dipakai setup server dan mode demo)
   ===================================================================== */
CC.DATA_AWAL = function (tahun) {
  var J = ['AKL', 'DKV', 'TKJ'], NM = { AKL: 'Akuntansi dan Keuangan Lembaga', DKV: 'Desain Komunikasi Visual', TKJ: 'Teknik Komputer dan Jaringan' };
  var m = [
    ['UM-PAI', 'Pendidikan Agama dan Budi Pekerti', 'PAI', 'Umum', 'Semua', 'X,XI,XII', 1], ['UM-PP', 'Pendidikan Pancasila', 'PP', 'Umum', 'Semua', 'X,XI,XII', 2],
    ['UM-BIND', 'Bahasa Indonesia', 'B.IND', 'Umum', 'Semua', 'X,XI,XII', 3], ['UM-PJOK', 'Pendidikan Jasmani, Olahraga, dan Kesehatan', 'PJOK', 'Umum', 'Semua', 'X,XI,XII', 4],
    ['UM-SEJ', 'Sejarah', 'SEJ', 'Umum', 'Semua', 'X,XI', 5], ['UM-SB', 'Seni Budaya', 'SB', 'Umum', 'Semua', 'X', 6],
    ['KJ-MTK', 'Matematika', 'MTK', 'Kejuruan', 'Semua', 'X,XI,XII', 1], ['KJ-BING', 'Bahasa Inggris', 'B.ING', 'Kejuruan', 'Semua', 'X,XI,XII', 2],
    ['KJ-INF', 'Informatika', 'INF', 'Kejuruan', 'Semua', 'X', 3], ['KJ-IPAS', 'Projek Ilmu Pengetahuan Alam dan Sosial', 'IPAS', 'Kejuruan', 'Semua', 'X', 4]
  ];
  J.forEach(function (j) { m.push(['KJ-DD' + j, 'Dasar-dasar ' + NM[j], 'DDPK', 'Kejuruan', j, 'X', 5]); m.push(['KJ-KK' + j, 'Konsentrasi Keahlian ' + NM[j], 'KK', 'Kejuruan', j, 'XI,XII', 6]); });
  m.push(['KJ-PKK', 'Projek Kreatif dan Kewirausahaan', 'PKK', 'Kejuruan', 'Semua', 'XI,XII', 7]); m.push(['KJ-PKL', 'Praktik Kerja Lapangan', 'PKL', 'Kejuruan', 'Semua', 'XII', 8]);
  var kelas = []; CC.TINGKAT.forEach(function (t) { J.forEach(function (j) { var n = t + ' ' + j + ' 1'; kelas.push({ id: tahun + '|' + n, tahun: tahun, nama: n, tingkat: t, jurusan: j, wali: '', kunci: 'FALSE', kunciSts: 'FALSE' }); }); });
  return { mapel: m.map(function (x) { return { id: x[0], kode: x[0], nama: x[1], singkat: x[2], kelompok: x[3], jurusan: x[4], tingkat: x[5], urut: x[6], kkm: '', raport: '', induk: '' }; }), kelas: kelas };
};
CC.contohData = function (tahun, semester, perKelas) {
  var seed = 20262027, acak = function () { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  var pilih = function (a) { return a[Math.floor(acak() * a.length)]; };
  var awal = CC.DATA_AWAL(tahun), per = { tahun: tahun, semester: semester };
  var jmA = CC.jurusanMap(); CC.terapkanFormatSts(awal.mapel, CC.rencanaFormatSts(awal.mapel, awal.kelas, jmA, CC.bacaFormatSts(CC.formatBawaan(jmA), jmA)), null);   /* demo memakai susunan mapel STS sekolah */
  var DEPAN_L = ['Ahmad', 'Bagas', 'Dimas', 'Fajar', 'Gilang', 'Rizky', 'Raka', 'Yoga', 'Arif', 'Bayu', 'Dafa', 'Ilham', 'Kevin', 'Naufal', 'Rafi', 'Satria', 'Hendra', 'Fikri'];
  var DEPAN_P = ['Aulia', 'Alya', 'Citra', 'Dewi', 'Fitri', 'Nabila', 'Nadia', 'Siti', 'Zahra', 'Aisyah', 'Salsa', 'Putri', 'Intan', 'Kirana', 'Laras', 'Maya', 'Rani', 'Tiara'];
  var BELAKANG = ['Pratama', 'Saputra', 'Ramadhan', 'Lestari', 'Maharani', 'Wijaya', 'Nugroho', 'Hidayat', 'Permata', 'Kurniawan', 'Rahmawati', 'Putri', 'Santoso', 'Anggraini', 'Firmansyah', 'Utami'];
  var GURU = [['budi.santoso', 'Budi Santoso, S.Kom.', 'guru,wali'], ['siti.aminah', 'Siti Aminah, S.Pd.', 'guru,wali'], ['rina.wijaya', 'Rina Wijaya, S.Ds.', 'guru,wali'],
    ['agus.pratama', 'Agus Pratama, S.Kom.', 'guru,wali'], ['dewi.lestari', 'Dewi Lestari, S.Pd.', 'guru,wali'], ['hendra.wijaya', 'Hendra Wijaya, S.Kom.', 'guru,wali'],
    ['ratna.sari', 'Ratna Sari, S.T.', 'guru,wali'], ['agus.santoso', 'Agus Santoso, M.Pd.', 'guru,wali'], ['fauzi.rahman', 'Fauzi Rahman, S.Ag.', 'guru,wali'],
    ['maya.anggraini', 'Maya Anggraini, S.E., Ak.', 'guru'], ['yusuf.hakim', 'Yusuf Hakim, S.Pd.', 'guru'], ['admin.kurikulum', 'Admin Kurikulum', 'admin']];
  var pengguna = GURU.map(function (g, i) { return { id: 'u' + (i + 1), username: g[0], email: g[0] + '@smkmi.sch.id', nama: g[1], nip: i < 9 ? '19' + (75 + i) + '0' + (1 + i % 9) + '12 20' + (10 + i) + '0' + (1 + i % 2) + ' 1 00' + (i + 1) : '', peran: g[2], aktif: 'Aktif', dibuat: CC.isoWaktu() }; });
  awal.kelas.forEach(function (k, i) { k.wali = 'u' + (i + 1); });
  var ajarMapel = { 'UM-PAI': 'u9', 'UM-PP': 'u11', 'UM-BIND': 'u5', 'UM-PJOK': 'u11', 'UM-SEJ': 'u2', 'UM-SB': 'u3', 'KJ-MTK': 'u8', 'KJ-BING': 'u5', 'KJ-INF': 'u4', 'KJ-IPAS': 'u2',
    'KJ-DDAKL': 'u10', 'KJ-KKAKL': 'u10', 'KJ-DDDKV': 'u3', 'KJ-KKDKV': 'u3', 'KJ-DDTKJ': 'u6', 'KJ-KKTKJ': 'u7', 'KJ-PKK': 'u1', 'KJ-PKL': 'u1' };
  awal.mapel.forEach(function (m) { if (!ajarMapel[m.kode] && CC.raportMapel(m) === 'STS') ajarMapel[m.kode] = /AK/.test(m.jurusan) ? 'u10' : 'u3'; });
  var penugasan = [], siswa = [], nilai = [], raport = [], sts = [], cp = [], no = 0, bobot = { tugas: 25, uh: 25, uts: 25, uas: 25 };
  awal.kelas.forEach(function (k, ki) {
    var mp = CC.mapelUntukKelasDari(awal.mapel, k);
    mp.forEach(function (m) { penugasan.push({ id: 'p' + penugasan.length, tahun: tahun, guru: ajarMapel[m.kode] || 'u1', mapel: m.kode, kelas: k.nama }); });
    for (var i = 0; i < perKelas; i++) {
      no++; var lk = acak() < 0.5, nisn = '00' + (81000000 + ki * 1000 + i * 7 + 11), nm = (lk ? pilih(DEPAN_L) : pilih(DEPAN_P)) + ' ' + pilih(BELAKANG);
      var kemampuan = 68 + acak() * 26;
      siswa.push({ id: nisn, no: i + 1, nis: String(2526000 + no), nisn: nisn, nama: nm, jk: lk ? 'L' : 'P', jurusan: k.jurusan, kelas: k.nama, tahun: tahun, aktif: 'Aktif' });
      mp.forEach(function (m, mi) {
        if (ki % 3 === 2 && mi === mp.length - 1 && i % 3 === 0) return;            // sebagian nilai belum diisi (realistis)
        var v = function () { return Math.max(55, Math.min(100, Math.round(kemampuan + (acak() - 0.45) * 14))); };
        var stsM = CC.diSts(m), r = { id: nisn + '|' + m.kode, nisn: nisn, mapel: m.kode, kelas: k.nama, semester: CC.semesterAbs(k.tingkat, semester), tugas: [v(), v()].join('|'), uh: [v(), v()].join('|'), uts: stsM ? v() : '', uas: !CC.diSas(m) || (ki % 4 === 3 && mi > 5) ? '' : v(), manual: '', guru: ajarMapel[m.kode] || 'u1', diubah: CC.isoWaktu() };
        if (CC.raportMapel(m) === 'SAS' && CC.indukRangkum(m) && CC.adaSts(k.tingkat, semester) && awal.mapel.some(function (x) { return CC.raportMapel(x) === 'STS' && CC.norm(x.induk) === CC.norm(CC.indukRangkum(m)) && CC.berlakuKelas(x, k); })) { r.tugas = ''; r.uh = ''; }
        r.na = CC.hitungNA(r, bobot).na; nilai.push(r);
      });
      if (CC.adaSts(k.tingkat, semester) && (ki % 3 !== 1 || i < perKelas - 3)) sts.push({ id: nisn, nisn: nisn, kelas: k.nama, semester: CC.semesterAbs(k.tingkat, semester), sakit: (i + ki) % 4 === 0 ? 1 : 0, izin: (i * 7 + ki) % 5 === 0 ? 1 : 0, alpa: (i * 3 + ki) % 11 === 0 ? 1 : 0, oleh: '', diubah: CC.isoWaktu() });
      if (ki % 3 !== 1 || i < perKelas - 2) {
        var ek = [{ nama: pilih(['Pramuka', 'Pramuka', 'PMR', 'Paskibra']), predikat: pilih(['Sangat Baik', 'Baik', 'Baik']), ket: 'Aktif mengikuti kegiatan latihan rutin.' }];
        if (acak() < 0.35) ek.push({ nama: pilih(['Futsal', 'Rohis', 'English Club']), predikat: 'Baik', ket: 'Mengikuti kegiatan dengan baik.' });
        raport.push({ id: nisn, nisn: nisn, kelas: k.nama, semester: CC.semesterAbs(k.tingkat, semester), sakit: Math.floor(acak() * 3), izin: Math.floor(acak() * 3), alpa: acak() < 0.8 ? 0 : 1 + Math.floor(acak() * 3),
          ekskul: JSON.stringify(ek), prestasi: JSON.stringify(acak() < 0.15 ? [{ jenis: 'Juara 2 Lomba Kompetensi Siswa tingkat Kabupaten', ket: 'Bidang ' + k.jurusan }] : []),
          catatan: kemampuan > 86 ? 'Pertahankan prestasimu dan terus kembangkan kemampuan kepemimpinan.' : kemampuan > 76 ? 'Tingkatkan konsistensi belajar dan keaktifan di kelas.' : 'Perbanyak latihan mandiri dan jangan ragu bertanya kepada guru.',
          keputusan: '', status: 'draft', terbit: '', oleh: '', pdf: '', diubah: CC.isoWaktu() });
      }
    }
  });
  var DESK = { 'UM-PAI': 'memahami nilai-nilai akhlak mulia dan menerapkannya dalam kehidupan sehari-hari', 'UM-PP': 'menganalisis nilai-nilai Pancasila dalam kehidupan berbangsa dan bernegara',
    'UM-BIND': 'menyusun teks prosedur dan karya ilmiah secara sistematis', 'UM-PJOK': 'mempraktikkan aktivitas jasmani dan pola hidup sehat', 'UM-SEJ': 'menganalisis peristiwa sejarah dan kaitannya dengan masa kini',
    'UM-SB': 'mengapresiasi dan berkarya seni budaya Nusantara', 'KJ-MTK': 'menerapkan konsep matriks, fungsi, dan statistika dalam pemecahan masalah', 'KJ-BING': 'berkomunikasi lisan dan tulisan menggunakan Bahasa Inggris dalam konteks kerja',
    'KJ-INF': 'menerapkan berpikir komputasional dan literasi digital', 'KJ-IPAS': 'melakukan projek IPAS yang relevan dengan bidang keahlian', 'KJ-PKK': 'merancang produk kreatif dan rencana usaha sederhana', 'KJ-PKL': 'menerapkan kompetensi keahlian di dunia kerja' };
  awal.mapel.filter(CC.diSas).forEach(function (m) { CC.daftar(m.tingkat).forEach(function (t, ti) { if (m.kode === 'KJ-MTK' && t === 'XII') return; cp.push({ id: CC.idCP(m.kode, t, per), mapel: m.kode, tingkat: t, tahun: tahun, semester: semester, fase: CC.fase(t), deskripsi: 'Peserta didik mampu ' + (DESK[m.kode] || 'menerapkan kompetensi inti ' + m.nama.toLowerCase().replace(/^(dasar-dasar|konsentrasi keahlian) /, '') + ' sesuai standar industri') + '.', diubah: CC.isoWaktu(), oleh: 'u12' }); }); });
  var hari = CC.sekarang(), tg = function (d) { var x = new Date(hari.getTime() + d * 864e5); return CC.isoTgl(x); };
  var agenda = [{ id: 'a1', tanggal: tg(0), jam: '09:00', judul: 'Rapat pleno kenaikan kelas', tempat: 'Ruang Guru', untuk: 'semua' }, { id: 'a2', tanggal: tg(0), jam: '13:00', judul: 'Verifikasi leger nilai XII', tempat: 'Lab Komputer 1', untuk: 'wali,admin' },
    { id: 'a3', tanggal: tg(9), jam: '08:00', judul: 'Pembagian raport semester ' + semester.toLowerCase(), tempat: 'Aula', untuk: 'semua' }];
  var absen = [], rgA = CC.rentangSemester(per), ujung = CC.isoTgl(hari) < rgA.akhir ? hari : new Date(rgA.akhir + 'T12:00:00');
  var MATERI = ['Pengenalan materi dan tujuan pembelajaran', 'Diskusi kelompok', 'Latihan soal', 'Praktik terbimbing', 'Presentasi hasil kerja', 'Ulangan harian'];
  /* satu guru, satu mapel, satu tingkat = pertemuan gabungan (kolom grup sama), seperti saat guru mengisi lewat filter Kelas X/XI/XII */
  var tkK = {}, grupC = {}, urutC = [];
  awal.kelas.forEach(function (k) { tkK[k.nama] = k.tingkat; });
  penugasan.filter(function (x) { return x.guru === 'u1' || x.guru === 'u2'; }).forEach(function (x) {
    var g = x.guru + '|' + x.mapel + '|' + tkK[x.kelas]; if (!grupC[g]) { grupC[g] = []; urutC.push(g); } grupC[g].push(x);
  });
  urutC.forEach(function (g, xi) {
    for (var k = 3 + (xi % 3); k >= 1; k--) {
      var tgl = CC.isoTgl(new Date(ujung.getTime() - (k * 7 - (xi % 5)) * 864e5)), gid = 'g' + xi + '-' + k;
      if (tgl < rgA.mulai) continue;
      grupC[g].forEach(function (x) {
        var h = {}; siswa.forEach(function (s2) { if (s2.kelas !== x.kelas) return; var r = acak(); h[s2.nisn] = r < 0.9 ? 'H' : r < 0.94 ? 'S' : r < 0.97 ? 'I' : 'A'; });
        absen.push({ id: 'ab' + absen.length, mapel: x.mapel, kelas: x.kelas, tanggal: tgl, materi: MATERI[(xi + k) % MATERI.length], hadir: JSON.stringify(h), guru: x.guru, dibuat: tgl + ' 08:00', diubah: tgl + ' 08:00', grup: gid });
      });
    }
  });
  var transkrip = CC.contohTranskrip(awal.kelas, siswa, nilai);
  return { mapel: awal.mapel, kelas: awal.kelas, pengguna: pengguna, penugasan: penugasan, siswa: siswa, nilai: nilai, raport: raport, sts: sts, cp: cp, agenda: agenda, absen: absen, transkrip: transkrip, batasInput: tg(5) };
};
CC.mapelUntukKelasDari = function (mapel, kls) {
  return mapel.filter(function (m) { var j = CC.daftar(m.jurusan), t = CC.daftar(m.tingkat); return (!j.length || j.indexOf('Semua') >= 0 || (j.indexOf(kls.jurusan) >= 0 || (kls.jurusanAsli && j.indexOf(kls.jurusanAsli) >= 0))) && (!t.length || t.indexOf(kls.tingkat) >= 0); });
};

/* =====================================================================
   PINTU MASUK LOGIKA (RBAC)
   ===================================================================== */
CC.handle = function (req) {
  CC._m = {};
  var a = CC.A[req.action];
  if (!a) return { ok: false, error: { code: 'VALIDATION', message: 'Aksi tidak dikenal: ' + req.action } };
  var ctx = { sesi: {} };
  try {
    if (!a.publik) {
      var u = CC.verifikasiToken(req.token, ctx.sesi);
      if (!u) return { ok: false, error: { code: 'AUTH_REQUIRED', message: 'Sesi berakhir. Silakan masuk lagi.' } };
      if (a.roles && !a.roles.some(function (r) { return CC.punya(u, r); })) return { ok: false, error: { code: 'FORBIDDEN', message: 'Anda tidak memiliki akses ke fitur ini.' } };
      ctx.u = u;
    }
    var data = a.fn(ctx, req.payload || {});
    var res = { ok: true, data: data };
    if (ctx.sesi.tokenBaru) res.tokenBaru = ctx.sesi.tokenBaru;
    return res;
  } catch (e) {
    var code = e.code || 'SERVER';
    if (code === 'SERVER' && CC.env.logGalat) CC.env.logGalat(req.action, e);
    return { ok: false, error: { code: code, message: code === 'SERVER' ? 'Terjadi kesalahan server: ' + e.message : e.message, fields: e.fields || null } };
  }
};
if (typeof module !== 'undefined' && module.exports) module.exports = CC;
