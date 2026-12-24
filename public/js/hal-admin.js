/* =====================================================================
   hal-admin.js · Data Siswa, Mapel/Kelas/Pengguna, Pengaturan, Impor
   ===================================================================== */
var STATUS_SISWA = ['Aktif', 'Nonaktif', 'Pindah', 'Lulus'];
/* NISN opsional: bila kosong, kunci internal memakai NIS, jadi jangan tampilkan NIS sebagai NISN. */
function nisnAsli(s) { return s && s.nisn && s.nisn !== s.nis ? s.nisn : ''; }
function segarBoot() { return Q('auth.boot', {}, { paksa: true }).then(function (b) { Sesi.terapkanBoot(b); Shell.gambarMenu(); return b; }); }
function tabelTSV(teks) { return String(teks || '').replace(/\r/g, '').split('\n').filter(function (b) { return b.trim() !== ''; }).map(function (b) { return b.split('\t').map(function (c) { return c.trim().replace(/^"(.*)"$/, '$1'); }); }); }

/* ---------- impor tempel dari Excel (dipakai banyak halaman) */
var Impor = {
  JENIS: [{ v: 'siswa', l: 'Data siswa' }, { v: 'kelas', l: 'Kelas / rombel' }, { v: 'mapel', l: 'Mata pelajaran' }, { v: 'pengguna', l: 'Pengguna (guru/wali/admin)' }, { v: 'nilai', l: 'Nilai per mapel (tugas, UH, STS, SAS)' }, { v: 'leger', l: 'Leger nilai akhir (1 baris per siswa)' }],
  HEADER: { siswa: 'NO\tNIS\tNISN\tNama Siswa\tL/P\tJurusan\tKelas\tStatus', kelas: 'Kelas\tTingkat\tJurusan\tEmail Wali', mapel: 'Kode Mapel\tNama Mapel\tSingkatan\tKelompok\tJurusan\tKelas\tUrut\tKKM\tRaport\tJudul Kelompok STS',
    pengguna: 'Username\tEmail\tNama\tNIP\tPeran\tStatus', nilai: 'NISN\tKode Mapel\tTugas 1\tTugas 2\tUH 1\tUH 2\tSTS\tSAS', leger: 'NISN\tNama\tPAI\tPP\tB.IND\tMTK\tB.ING\t…' },
  hasilHtml: function (r, jenis) {
    var peta = Object.keys(r.peta || {}).map(function (k) { var v = r.peta[k]; return '<tr><td><b>' + esc(k) + '</b></td><td>' + esc(Array.isArray(v) ? v.join(', ') || '–' : v) + '</td></tr>'; }).join('');
    return '<div class="grid g3" style="gap:12px"><div class="item-progres"><small>Ditambah</small><b style="font-size:22px;color:var(--hijau-tua)">' + r.tambah + '</b></div><div class="item-progres"><small>Diperbarui</small><b style="font-size:22px;color:var(--biru)">' + r.ubah + '</b></div><div class="item-progres"><small>Dilewati / sama</small><b style="font-size:22px">' + r.lewat + '</b></div></div>' +
      '<div><b style="font-size:13px">Pemetaan kolom (berdasarkan nama header)</b><div class="tabel-wadah" style="margin-top:6px;max-height:180px;border:1px solid var(--garis);border-radius:12px"><table class="data"><tbody>' + (peta || '<tr><td class="redup">Tidak ada kolom yang dikenali.</td></tr>') + '</tbody></table></div></div>' +
      (r.galat && r.galat.length ? '<div class="catatan merah" style="display:block"><b>Peringatan (' + r.galat.length + ')</b><ul style="margin:6px 0 0;padding-left:18px">' + r.galat.slice(0, 12).map(function (g) { return '<li>' + esc(g) + '</li>'; }).join('') + '</ul></div>' : '');
  },
  buka: function (jenisAwal, setelah) {
    var per = Pilih.periodeNilai();
    var m = modal({ judul: 'Impor dari Excel (tempel)', lebar: true, isi:
      '<div class="catatan">' + ikon('info') + '<span>Di Excel, blok tabel <b>termasuk baris header</b> → Ctrl+C → tempel di kotak bawah. Kolom dicocokkan berdasarkan <b>nama header</b>, urutan bebas. Impor aman diulang: data yang sama tidak digandakan.</span></div>' +
      '<div class="grid g3">' + bidang({ nama: 'jenis', label: 'Jenis data', jenis: 'select', opsi: Pilih.opsi(Impor.JENIS, jenisAwal || 'siswa') }) + '<div data-np>' + bidang({ nama: 'periode', label: 'Periode nilai', jenis: 'select', opsi: Pilih.opsiPeriode(per) }) + '</div><div data-np>' + bidang({ nama: 'kelas', label: 'Kelas (opsional)', jenis: 'select', opsi: '<option value="">Ikuti data siswa</option>' + Pilih.opsi(App.boot.kelas.map(function (k) { return k.nama; }), '') }) + '</div></div>' +
      '<div class="bidang"><div class="baris renggang"><label class="lbl">Data tempelan</label><button class="btn kecil hantu" data-aksi="salinHeader">' + ikon('content_copy', 'k') + ' Salin contoh header</button></div><textarea class="input" id="taImpor" rows="9" placeholder="Tempel di sini…" style="font-family:ui-monospace,Consolas,monospace;font-size:12.5px;white-space:pre;overflow:auto"></textarea><small id="infoImpor">Contoh header: <code></code></small></div><div id="hasilImpor" class="grid" style="gap:12px"></div>',
      aksi: [{ label: 'Tutup', kelas: 'hantu' }, { label: ikon('search', 'k') + ' Pindai (pratinjau)', kelas: '', klik: function (mm) { return jalan(mm, true); } }, { label: ikon('upload', 'k') + ' Impor sekarang', kelas: 'utama', klik: function (mm) { return jalan(mm, false); } }] });
    var segar = function () { var j = $('select[name=jenis]', m.el).value; $$('[data-np]', m.el).forEach(function (e) { e.style.visibility = j === 'nilai' || j === 'leger' ? 'visible' : 'hidden'; }); $('#infoImpor code', m.el).textContent = Impor.HEADER[j].replace(/\t/g, ' | '); };
    $('select[name=jenis]', m.el).onchange = segar; segar();
    m.el.addEventListener('click', function (e) { if (e.target.closest('[data-aksi=salinHeader]')) { var t = Impor.HEADER[$('select[name=jenis]', m.el).value]; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { toast('Header disalin. Tempel di baris 1 Excel.', 'info'); }, function () { var ta = $('#taImpor', m.el); ta.value = t + '\n'; ta.focus(); toast('Header ditaruh di kotak tempel. Salin dari sana.', 'info'); }); } });
    var jalan = function (mm, pindai) {
      var f = bacaForm(mm.el), rows = tabelTSV($('#taImpor', mm.el).value), p = Pilih.periodeDari(f.periode);
      if (rows.length < 2) { toast('Tempel minimal 1 baris header + 1 baris data.', 'galat'); return; }
      var lanjut = pindai ? Promise.resolve(true) : konfirmasi('Impor ' + (rows.length - 1) + ' baris?', 'Jenis: <b>' + esc(f.jenis) + '</b>. Data dengan kunci yang sama akan diperbarui, data baru ditambahkan. Impor aman diulang.', 'Impor sekarang');
      return lanjut.then(function (ok) { if (!ok) return; return T('impor.jalankan', { jenis: f.jenis, rows: rows, pindai: pindai, tahun: p.tahun, semester: p.semester, kelas: f.kelas }).then(function (r) {
        $('#hasilImpor', mm.el).innerHTML = '<div class="catatan ' + (pindai ? '' : 'hijau') + '">' + ikon(pindai ? 'search' : 'check_circle') + '<span>' + (pindai ? '<b>Pratinjau</b> · belum ada yang ditulis.' : '<b>Impor selesai.</b>') + '</span></div>' + Impor.hasilHtml(r, f.jenis);
        if (!pindai) { toast('Impor selesai: ' + r.tambah + ' ditambah, ' + r.ubah + ' diperbarui.'); Cari.data = null; segarBoot().then(function () { if (setelah) setelah(); }); }
      }); });
    };
  }
};

/* ---------- hapus banyak: kolom centang + bilah aksi (dipakai Data Siswa, Mapel, Pengguna) */
function Masal(ctx, o) {                       // o: {tabel, set, ids(): semua id hasil saring, nama, hapus(ids): Promise}
  var set = o.set, tabelEl = $(o.tabel, ctx.el), tabelTag = tabelEl.tagName === 'TABLE' ? tabelEl : tabelEl.closest('table'), kartu = tabelEl.closest('.kartu');
  if (!$('#barPil', ctx.el)) kartu.insertAdjacentHTML('beforebegin', '<div class="catatan bar-pilih" id="barPil" hidden></div>');
  var bar = $('#barPil', ctx.el), jml = function () { return Object.keys(set).length; };
  function bilah() {
    var k = jml(), tot = o.ids().length; bar.hidden = !k;
    bar.innerHTML = '<span><b>' + k + '</b> ' + o.nama + ' dipilih' + (tot > k ? ' · <a href="javascript:void 0" data-aksi="pilSemuaHasil">Pilih semua ' + tot + ' ' + o.nama + (tot > 1 ? ' (hasil saring)' : '') + '</a>' : '') + '</span><span class="baris"><button class="btn kecil hantu" data-aksi="pilBatal">Batal pilih</button><button class="btn kecil bahaya" data-aksi="pilHapus">' + ikon('delete', 'k') + ' Hapus terpilih</button></span>';
  }
  function segar() {
    var cs = $$('[data-pil]', ctx.el); cs.forEach(function (c) { c.checked = !!set[c.dataset.pil]; });
    var sa = $('[data-pilsemua]', ctx.el); if (sa) { sa.checked = cs.length > 0 && cs.every(function (c) { return c.checked; }); sa.indeterminate = !sa.checked && cs.some(function (c) { return c.checked; }); }
    bilah();
  }
  ctx.on('change', '[data-pil]', function (e, t) { if (t.checked) set[t.dataset.pil] = 1; else delete set[t.dataset.pil]; segar(); });
  ctx.on('change', '[data-pilsemua]', function (e, t) { $$('[data-pil]', ctx.el).forEach(function (c) { if (t.checked) set[c.dataset.pil] = 1; else delete set[c.dataset.pil]; }); segar(); });
  ctx.aksi('pilSemuaHasil', function () { o.ids().forEach(function (id) { set[id] = 1; }); segar(); });
  ctx.aksi('pilBatal', function () { Object.keys(set).forEach(function (k) { delete set[k]; }); segar(); });
  ctx.aksi('pilHapus', function (e, t) {
    var ids = Object.keys(set); if (!ids.length) return;
    konfirmasi('Hapus ' + ids.length + ' ' + o.nama + '?', 'Data yang dipilih akan dihapus dan <b>tidak bisa dikembalikan</b>. Pastikan pilihan Anda sudah benar.', 'Hapus ' + ids.length + ' ' + o.nama, 'Batal', true).then(function (ok) {
      if (!ok) return; t.classList.add('memuat');
      o.hapus(ids).then(function (r) { Object.keys(set).forEach(function (k) { delete set[k]; }); toast(r.pesan); Router.muatUlang(); }).catch(function (er) { t.classList.remove('memuat'); galatToast(er); });
    });
  });
  return { sesudah: function () {                // dipanggil setiap tabel digambar ulang
    var tb = tabelTag, thr = $('thead tr', tb);
    if (thr && !$('[data-pilsemua]', thr)) thr.insertAdjacentHTML('afterbegin', '<th style="width:38px"><input type="checkbox" data-pilsemua aria-label="Pilih semua"></th>');
    $$('tbody tr', tb).forEach(function (tr) {
      var b = $('[data-aksi="hapus"]', tr);
      if (b) tr.insertAdjacentHTML('afterbegin', '<td style="width:38px"><input type="checkbox" data-pil="' + esc(b.dataset.id) + '" aria-label="Pilih baris"></td>');
      else { var td = $('td[colspan]', tr); if (td) td.colSpan = (td.colSpan || 1) + 1; }
    });
    segar();
  } };
}

/* ---------- DATA SISWA */
/* Ringkasan siswa aktif: total + rincian per tingkat (X, XI, XII) dan jurusan. Jurusan/tingkat tanpa siswa tidak ditampilkan. */
function ringkasSiswa(aktif, perJ) {
  var TK = ['X', 'XI', 'XII'], ANGKA = { X: '10', XI: '11', XII: '12' }, perT = {}, WARNA = ['biru', 'ungu', 'hijau', 'oranye', 'merah'], warna = {};
  var kodeJ = Object.keys(perJ).sort(), namaJ = function (j) { return (App.boot.jurusan || {})[j] || j || 'Tanpa jurusan'; };
  kodeJ.forEach(function (j, i) { warna[j] = WARNA[i % WARNA.length]; });
  aktif.forEach(function (s) {
    var t = tingkatDariNama(s.kelas) || '?', o = perT[t] = perT[t] || { n: 0, j: {}, k: {} }, oj = o.j[s.jurusan] = o.j[s.jurusan] || { n: 0, k: {} };
    o.n++; oj.n++; oj.k[s.kelas] = (oj.k[s.kelas] || 0) + 1; o.k[s.kelas] = 1;
  });
  var urutK = function (a, b) { return String(a).localeCompare(String(b), 'id', { numeric: true }); };
  var total = '<div class="kartu sw-kartu sw-total"><div class="sw-kepala"><span class="ik-wadah w-biru">' + ikon('group') + '</span><div><small>Seluruh siswa aktif</small><b>' + aktif.length + ' <span>siswa</span></b></div></div>' +
    (kodeJ.length ? '<ul class="sw-daftar">' + kodeJ.map(function (j) { return '<li><span class="sw-nm"><i class="sw-titik t-' + warna[j] + '"></i>' + esc(namaJ(j)) + '</span><b>' + perJ[j] + '</b></li>'; }).join('') + '</ul>' : '<p class="redup" style="margin:12px 0 0">Belum ada siswa aktif.</p>') + '</div>';
  var tingkat = TK.concat(perT['?'] ? ['?'] : []).filter(function (t) { return perT[t] && perT[t].n; }).map(function (t) {
    var o = perT[t], js = Object.keys(o.j).sort(), nR = Object.keys(o.k).length, judul = t === '?' ? 'Kelas lainnya' : 'Kelas ' + t;
    return '<div class="kartu sw-kartu"><button type="button" class="sw-kepala" data-aksi="swTingkat" data-t="' + t + '"' + (t === '?' ? ' disabled' : '') + ' title="Tampilkan siswa ' + esc(judul) + ' di tabel"><span class="ik-wadah w-ungu">' + ikon('school') + '</span><div><small>' + (t === '?' ? 'Tingkat tidak dikenali' : 'Tingkat ' + ANGKA[t]) + ' · ' + nR + ' rombel</small><b class="sw-judul">' + judul + '</b></div>' + (t === '?' ? '' : ikon('chevron_right', 'k')) + '</button>' +
      '<ul class="sw-daftar">' + js.map(function (j) {
        var oj = o.j[j], kl = Object.keys(oj.k).sort(urutK);
        return '<li><span class="sw-nm"><i class="sw-titik t-' + (warna[j] || 'biru') + '"></i><span>' + esc(namaJ(j)) + (kl.length > 1 ? '<small>' + kl.map(function (k) { return esc(k) + ': ' + oj.k[k]; }).join(' · ') + '</small>' : '') + '</span></span><b>' + oj.n + '</b></li>';
      }).join('') + '</ul><div class="sw-jumlah"><span>Total ' + esc(judul.replace('Kelas ', 'kelas ')) + '</span><b>' + o.n + ' siswa</b></div></div>';
  }).join('');
  return '<div class="sw-ringkas">' + total + tingkat + '</div>';
}
Router.daftar('siswa', {
  judul: 'Data Siswa', kerangka: 'tabel',
  muat: function () { return [['siswa.daftar', {}]]; },
  render: function (ctx) {
    var st = ctx.st; st.status = st.status === undefined ? 'Aktif' : st.status; st.hal = st.hal || 1;
    if (ctx.q.cari !== undefined) st.cari = ctx.q.cari;
    return Q('siswa.daftar', {}).then(function (d) {
      if (ctx.basi()) return;
      var semua = d.siswa, PER = 50, kelasL = App.boot.kelas.map(function (k) { return k.nama; });
      var aktif = semua.filter(function (s) { return s.aktif === 'Aktif' || s.aktif === ''; }), perJ = {}; aktif.forEach(function (s) { perJ[s.jurusan] = (perJ[s.jurusan] || 0) + 1; });
      var tahunAktif = App.boot.periode.tahun, tahunL = (App.boot.tahunDaftar || [tahunAktif]).slice(); semua.forEach(function (s) { if (s.tahun && tahunL.indexOf(s.tahun) < 0) tahunL.push(s.tahun); }); tahunL.sort(); if (st.tahun === undefined) st.tahun = tahunAktif;
      var saring = function () { var q = (st.cari || '').toLowerCase(); var hs = semua.filter(function (s) { return (!st.tahun || (s.tahun || tahunAktif) === st.tahun) && (!st.kelas || (st.kelas.charAt(0) === '*' ? tingkatDariNama(s.kelas) === st.kelas.slice(1) : s.kelas === st.kelas)) && (!st.status || (s.aktif || 'Aktif') === st.status) && (!q || (s.nama + ' ' + s.nis + ' ' + s.nisn).toLowerCase().indexOf(q) >= 0); });
        if (st.urut) hs = hs.slice().sort(function (a, b) { var r = String(a.nama).localeCompare(String(b.nama), 'id', { sensitivity: 'base' }); return st.urut === 'za' ? -r : r; });
        return hs; };
      var gambar = function () {
        var f = saring(), hal = Math.min(st.hal, Math.max(1, Math.ceil(f.length / PER))), pot = f.slice((hal - 1) * PER, hal * PER); st.hal = hal;
        $('#tbSiswa', ctx.el).innerHTML = pot.map(function (s) { var a = s.aktif || 'Aktif'; return '<tr><td class="mono">' + esc(s.nis) + '</td><td class="mono">' + esc(nisnAsli(s)) + '</td><td><div class="baris" style="flex-wrap:nowrap"><span class="avatar k">' + esc(inisial(s.nama)) + '</span><b style="font-weight:600">' + esc(s.nama) + '</b></div></td><td class="tengah">' + esc(s.jk || '–') + '</td><td>' + esc(s.kelas) + '</td><td class="redup" style="white-space:nowrap">' + esc(s.tahun || tahunAktif) + '</td><td><span class="lencana abu">' + esc(s.jurusan) + '</span></td><td>' + (a === 'Aktif' ? '<span class="lencana hijau">Aktif</span>' : '<span class="lencana ' + (a === 'Lulus' ? '' : 'oranye') + '">' + esc(a) + '</span>') + '</td><td class="kanan" style="white-space:nowrap"><button class="btn-ikon" data-aksi="ubah" data-id="' + esc(s.id) + '" aria-label="Ubah ' + esc(s.nama) + '">' + ikon('edit', 'k') + '</button><button class="btn-ikon hapus" data-aksi="hapus" data-id="' + esc(s.id) + '" aria-label="Hapus ' + esc(s.nama) + '">' + ikon('delete', 'k') + '</button></td></tr>'; }).join('') || '<tr><td colspan="9">' + kosong(semua.length ? 'Tidak ada siswa yang cocok' : 'Belum ada data siswa', semua.length ? 'Ubah kata kunci atau filter.' : 'Tambah satu per satu atau impor dari Excel.', 'group') + '</td></tr>';
        $('#kakiSiswa', ctx.el).innerHTML = '<span>Menampilkan ' + (f.length ? ((hal - 1) * PER + 1) + '–' + Math.min(hal * PER, f.length) : 0) + ' dari ' + f.length + ' siswa</span><div class="paginasi"><button class="btn kecil" data-aksi="hal" data-d="-1"' + (hal <= 1 ? ' disabled' : '') + '>Sebelumnya</button><button class="btn kecil" data-aksi="hal" data-d="1"' + (hal * PER >= f.length ? ' disabled' : '') + '>Berikutnya</button></div>';
      };
      ctx.el.innerHTML = judulHal('Data Siswa', 'Data induk siswa aktif per kelas dan jurusan. NIS wajib dan unik, NISN opsional.', '<button class="btn" data-aksi="impor">' + ikon('upload_file', 'k') + ' Impor Excel</button><button class="btn excel" data-aksi="excel">' + ikon('download', 'k') + ' Unduh Excel</button><button class="btn utama" data-aksi="tambah">' + ikon('person_add', 'k') + ' Tambah Siswa</button>', { eyebrow: 'Administrasi' }) +
        ringkasSiswa(aktif, perJ) +
        (d.yatim && d.yatim.length ? d.yatim.map(function (y) { return '<div class="catatan oranye" style="margin-bottom:12px;align-items:center;flex-wrap:wrap;gap:10px">' + ikon('warning') + '<span style="flex:1;min-width:220px"><b>' + y.jumlah + ' siswa</b> tercatat di kelas <b>' + esc(y.kelas) + '</b> yang namanya sudah tidak ada (kelas diganti nama). Pindahkan ke kelas yang benar:</span><select class="input" data-yatim-ke style="width:auto">' + Pilih.opsi(kelasL, '') + '</select><button class="btn kecil utama" data-aksi="pindahYatim" data-dari="' + esc(y.kelas) + '">Pindahkan</button></div>'; }).join('') : '') +
        '<div class="kartu" style="margin-bottom:20px;padding:18px 20px"><div class="filter" style="grid-template-columns:minmax(0,2fr) repeat(3,minmax(0,1fr))"><div class="input-ikon">' + ikon('search') + '<input class="input" id="cariSiswa" placeholder="Cari nama, NIS, atau NISN…" value="' + esc(st.cari || '') + '"></div><select class="input" id="fTahun" title="Tahun pelajaran"><option value="">Semua tahun pelajaran</option>' + Pilih.opsi(tahunL.map(function (t) { return { v: t, l: 'Tahun ' + t + (t === tahunAktif ? ' (aktif)' : '') }; }), st.tahun) + '</select><select class="input" id="fKelas"><option value="">Semua kelas</option>' + Pilih.opsi([{ v: '*X', l: 'Seluruh kelas 10 (X)' }, { v: '*XI', l: 'Seluruh kelas 11 (XI)' }, { v: '*XII', l: 'Seluruh kelas 12 (XII)' }].concat(kelasL.map(function (n) { return { v: n, l: n }; })), st.kelas) + '</select><select class="input" id="fStatus"><option value="">Semua status</option>' + Pilih.opsi(STATUS_SISWA, st.status) + '</select></div></div>' +
        '<div class="kartu rapat"><div class="tabel-wadah"><table class="data kartu-hp"><thead><tr><th>NIS</th><th>NISN</th><th><button type="button" class="urut-kol" data-aksi="urutNama" title="Klik untuk mengurutkan: A–Z, Z–A, urutan kelas">Nama Siswa' + (st.urut === 'az' ? ' ▲' : st.urut === 'za' ? ' ▼' : '') + '</button></th><th class="tengah">L/P</th><th>Kelas</th><th>Tahun</th><th>Jurusan</th><th>Status</th><th class="kanan">Aksi</th></tr></thead><tbody id="tbSiswa"></tbody></table></div><div class="kaki-tabel" id="kakiSiswa"></div></div>';
      if (d.lulusIds && d.lulusIds.length && !st.autoLulus) {              /* siswa kelas 12 yang sudah lulus: otomatis berstatus Lulus */
        st.autoLulus = 1; T('siswa.luluskan', { ids: d.lulusIds }, { sesudah: [['siswa.daftar', {}]] }).then(function (r) { st.autoLulus = 0; toast(r.pesan); Router.muatUlang(); }, function () { /* gagal: biarkan, coba lagi saat halaman dibuka ulang */ st.autoLulus = 0; });
      }
      var masalS = Masal(ctx, { tabel: '#tbSiswa', set: st.pilih = st.pilih || {}, nama: 'siswa', ids: function () { return saring().map(function (s) { return String(s.id); }); }, hapus: function (ids) { return T('siswa.hapusBanyak', { ids: ids }, { sesudah: [['siswa.daftar', {}]] }); } });
      var gambarS = gambar; gambar = function () { gambarS(); masalS.sesudah(); };
      gambar();
      ctx.on('input', '#cariSiswa', debounce(function () { st.cari = $('#cariSiswa', ctx.el).value; st.hal = 1; gambar(); }, 80));
      ctx.aksi('urutNama', function () { st.urut = !st.urut ? 'az' : st.urut === 'az' ? 'za' : ''; Router.tampilkan({ diam: true }); });
      ctx.on('change', '#fTahun', function (e, t) { st.tahun = t.value; st.hal = 1; gambar(); });
      ctx.on('change', '#fKelas', function (e, t) { st.kelas = t.value; st.hal = 1; gambar(); });
      ctx.aksi('swTingkat', function (e, t) { st.kelas = '*' + t.dataset.t; st.hal = 1; var f = $('#fKelas', ctx.el); if (f) f.value = st.kelas; gambar(); var tb = $('#tbSiswa', ctx.el); if (tb) tb.closest('.kartu').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
      ctx.on('change', '#fStatus', function (e, t) { st.status = t.value; st.hal = 1; gambar(); });
      ctx.aksi('hal', function (e, t) { st.hal += Number(t.dataset.d); gambar(); $('#tbSiswa', ctx.el).closest('.kartu').scrollIntoView({ block: 'start', behavior: 'smooth' }); });
      ctx.aksi('pindahYatim', function (e, t) { var ke = $('[data-yatim-ke]', t.parentNode).value; if (!ke) { toast('Pilih kelas tujuan dulu.', 'galat'); return; } t.classList.add('memuat'); T('siswa.pindahKelas', { dari: t.dataset.dari, ke: ke }, { sesudah: [['siswa.daftar', {}]] }).then(function (r) { toast(r.pesan); Router.muatUlang(); }).catch(function (er) { t.classList.remove('memuat'); galatToast(er); }); });
      ctx.aksi('impor', function () { Impor.buka('siswa'); });
      ctx.aksi('excel', function () { unduhBerkas('Data Siswa ' + namaBerkas(App.boot.periode.tahun.replace('/', '-')) + '.xlsx', Ekspor.siswaXLSX(saring()), MIME_XLSX); });
      var form = function (s) {
        s = s || { aktif: 'Aktif' }; var baru = !s.id;
        var m = modal({ judul: baru ? 'Tambah siswa' : 'Ubah data siswa', isi: (baru ? '' : '<div class="catatan" style="margin-bottom:14px">' + ikon('person') + '<span>Mengubah: <b>' + esc(s.nama) + '</b> · NIS ' + esc(s.nis) + ' · ' + esc(s.kelas) + '</span></div>') + '<form class="grid g2" onsubmit="return false">' + bidang({ nama: 'nama', label: 'Nama lengkap', nilai: s.nama, wajib: true, lebar: '1 / -1' }) + bidang({ nama: 'nis', label: 'NIS', nilai: s.nis, wajib: true, atribut: 'inputmode="numeric"' + (baru ? '' : ' readonly'), bantu: baru ? 'Kunci unik siswa' : 'NIS tidak bisa diubah.' }) + bidang({ nama: 'nisn', label: 'NISN (opsional)', nilai: nisnAsli(s), atribut: 'inputmode="numeric"', bantu: 'Boleh dikosongkan, isi nanti bila sudah ada.' }) +
          bidang({ nama: 'jk', label: 'Jenis kelamin', jenis: 'select', opsi: Pilih.opsi([{ v: '', l: '-' }, { v: 'L', l: 'Laki-laki' }, { v: 'P', l: 'Perempuan' }], s.jk) }) +
          bidang({ nama: 'tahun', label: 'Tahun pelajaran', nilai: s.tahun || tahunAktif, atribut: 'readonly', bantu: 'Mengikuti tahun aktif di Pengaturan.' }) + bidang({ nama: 'kelas', label: 'Kelas', jenis: 'select', wajib: true, opsi: '<option value="">pilih kelas</option>' + Pilih.opsi(kelasL, s.kelas) }) + bidang({ nama: 'aktif', label: 'Status', jenis: 'select', opsi: Pilih.opsi(STATUS_SISWA, s.aktif || 'Aktif') }) + '</form>',
          aksi: [{ label: 'Batal', kelas: 'hantu' }, { label: ikon('save', 'k') + ' Simpan', kelas: 'utama', klik: function (mm) {
            var f = bacaForm(mm.el), k = Pilih.kelasInfo(f.kelas); f.jurusan = k ? k.jurusan : '';
            return simpanForm(mm.el, function () { return T('siswa.simpan', { id: s.id || '', data: f }, { sesudah: [['siswa.daftar', {}]] }).then(function (r) { mm.tutup(); toast(r.pesan); Cari.data = null; Router.muatUlang(); }); });
          } }] });
      };
      ctx.aksi('tambah', function () { form(); });
      ctx.aksi('ubah', function (e, t) { var id = String(t.dataset.id), s = semua.filter(function (x) { return String(x.id) === id; })[0] || semua.filter(function (x) { return String(x.nisn) === id || String(x.nis) === id; })[0]; if (!s) { toast('Data siswa tidak ditemukan. Muat ulang halaman lalu coba lagi.', 'galat'); return; } form(s); });
      ctx.aksi('hapus', function (e, t) {
        var s = semua.filter(function (x) { return String(x.id) === String(t.dataset.id); })[0]; if (!s) { toast('Data siswa tidak ditemukan. Muat ulang halaman lalu coba lagi.', 'galat'); return; }
        konfirmasi('Hapus siswa?', '<b>' + esc(s.nama) + '</b> (' + esc(s.kelas) + ') akan dihapus dari data induk. Untuk siswa pindah/lulus, lebih baik ubah statusnya agar riwayat tetap rapi.', 'Hapus', 'Batal', true).then(function (ok) {
          if (ok) T('siswa.hapus', { id: String(s.id) }, { sesudah: [['siswa.daftar', {}]] }).then(function (r) { toast(r.pesan); Cari.data = null; Router.muatUlang(); }).catch(galatToast);
        });
      });
    });
  }
});

/* ---------- FORMAT MAPEL STS: susunan raport STS per kelas/jurusan. Admin bisa mengubah, menambah kelas/jurusan baru,
   lalu Terapkan: format disimpan dan mapel yang belum ada langsung dibuat. Tidak ada mapel atau nilai yang dihapus. */
var FormatSts = {
  STATUS: { baru: ['Baru', 'hijau'], ubah: ['Diperbarui', ''], ada: ['Sudah ada', 'abu'], kurang: ['Belum ada', 'oranye'] },
  buka: function () { return T('mapel.rencanaSts', {}).then(function (r) { FormatSts.mulai(r); }); },
  salin: function (o) { return JSON.parse(JSON.stringify(o)); },
  idG: function (g) { return g.tingkat + '|' + g.jurusan; },
  norm: function (v) { return String(v || '').toLowerCase().replace(/[^a-z0-9]/g, ''); },
  peta: function (st) { return Object.assign({}, App.boot.jurusan || {}, st.r.jurusan || {}, st.jb); },
  namaJ: function (st, j) { return FormatSts.peta(st)[j] || j; },
  opsiJur: function (st, nilai) {
    var jm = FormatSts.peta(st), kd = Object.keys(jm);
    if (nilai && kd.indexOf(nilai) < 0) kd.push(nilai);
    return kd.map(function (k) { return '<option value="' + esc(k) + '"' + (k === nilai ? ' selected' : '') + '>' + esc(k + ' · ' + (jm[k] || k)) + '</option>'; }).join('') + '<option value="__baru">+ Jurusan baru…</option>';
  },
  mulai: function (r) {
    var st = { r: r, f: FormatSts.salin(r.format), ed: -1, edBaru: false, kotor: false, kotor0: false, jb: {}, tambah: false, buka: {}, tanya: false, tanpa: [] };
    if (r.format.grup[0]) st.buka[FormatSts.idG(r.format.grup[0])] = 1;
    var mm = st.mm = modal({ judul: 'Format Mapel Raport STS', lebar: true, tanpaFokus: true, isi: '<div class="fs-isi"></div>',
      aksi: [{ label: 'Batal', kelas: 'hantu', klik: function (m) { m.tutup(); } }, { label: ikon('check_circle', 'k') + ' Terapkan', kelas: 'utama', klik: function () { return FormatSts.terapkan(st); } }] });
    $('.modal', mm.el).classList.add('fs-modal');
    var tutup = mm.tutup;
    mm.tutup = function (paksa) {                                  /* jangan sampai suntingan hilang karena salah klik */
      if (paksa === true || !st.kotor) return tutup();
      var lat = $$('.latar'); if (st.tanya || lat[lat.length - 1] !== mm.el) return;     /* Esc di dialog konfirmasi bukan untuk menutup format */
      st.tanya = true;
      konfirmasi('Tutup tanpa menerapkan?', 'Perubahan format STS belum diterapkan dan akan hilang.', 'Tutup', 'Kembali').then(function (ya) { st.tanya = false; if (ya) tutup(); });
    };
    FormatSts.gambar(st); FormatSts.pasang(st);
  },
  terapkan: function (st) {
    if (st.ed >= 0) { var e = FormatSts.bacaEditor(st); if (e) return Promise.reject(new ApiError('VALIDATION', e)); }
    if (!st.f.grup.length) return Promise.reject(new ApiError('VALIDATION', 'Format STS masih kosong. Tambahkan minimal satu kelas.'));
    var pilih = $$('[data-sas]', st.mm.el).filter(function (c) { return c.checked; }).map(function (c) { return c.value; });
    return T('mapel.terapkanSts', { format: st.f, sasSaja: pilih, jurusanBaru: st.jb }, { sesudah: [['kurikulum.data', {}]] }).then(function (h) { st.mm.tutup(true); toast(h.pesan); segarBoot(); Router.muatUlang(); });
  },
  pratinjau: function (st, bawaan) {
    var el = $('.fs-isi', st.mm.el); el.classList.add('sibuk');
    return T('mapel.rencanaSts', bawaan ? { bawaan: true } : { format: st.f, jurusanBaru: st.jb }).then(function (r) {
      st.r = r; st.f = FormatSts.salin(r.format); st.ed = -1; st.edBaru = false; el.classList.remove('sibuk'); FormatSts.gambar(st);
    }, function (er) { el.classList.remove('sibuk'); galatToast(er); throw er; });
  },
  gambar: function (st) {
    var r = st.r, el = $('.fs-isi', st.mm.el), mi = $('.mi', st.mm.el), atas = mi ? mi.scrollTop : 0;
    var nb = r.baru.length, nu = r.ubah.length, saran = r.sasSaja.filter(function (x) { return x.saran; }).length;
    var ada = {}; st.f.grup.forEach(function (g) { ada[FormatSts.idG(g)] = 1; });
    st.tanpa = r.tanpaFormat.filter(function (t) { return !ada[FormatSts.idG(t)]; });
    var h = '<div class="catatan">' + ikon('info') + '<span>Susunan ini menentukan mapel di raport STS tiap kelas. Tekan <b>Ubah susunan</b> untuk mengganti, menambah, atau menggeser mapel, lalu <b>Terapkan</b>: mapel yang belum ada langsung dibuat. Tidak ada mapel atau nilai yang dihapus.</span></div>' +
      '<div class="baris fs-ringkas"><span class="pil">' + nb + ' mapel baru</span><span class="pil">' + nu + ' diperbarui</span><span class="pil">' + saran + ' disarankan SAS saja</span>' + (st.kotor ? '<span class="pil fs-kotor">Format diubah, belum diterapkan</span>' : '') + '</div>' +
      '<div class="fs-kepala"><h4 class="fs-h">1. Susunan raport STS per kelas</h4><span class="fs-alat"><button type="button" class="btn kecil" data-fs="tambah">' + ikon('add', 'k') + ' Tambah kelas / jurusan</button><button type="button" class="btn kecil hantu" data-fs="bawaan">' + ikon('restart_alt', 'k') + ' Kembalikan bawaan</button></span></div>';
    if (st.tambah) h += FormatSts.formTambah(st);
    if (st.tanpa.length) h += '<div class="catatan oranye fs-tanpa">' + ikon('warning') + '<div><span><b>Kelas ini belum punya format STS</b>, jadi raport STS-nya memakai semua mapel kelas itu. Tekan Buat format untuk menyusunnya:</span><div class="fs-tanpa-d">' + st.tanpa.map(function (t, i) {
      return '<div class="fs-tanpa-b"><span><b>' + esc(t.judul) + '</b> <small>' + esc(t.kelas.join(', ')) + '</small></span><button type="button" class="btn kecil" data-fs="buatDari" data-i="' + i + '">' + ikon('add', 'k') + ' Buat format</button></div>';
    }).join('') + '</div></div></div>';
    h += st.f.grup.length ? st.f.grup.map(function (g, gi) { return gi === st.ed ? FormatSts.editor(st, gi) : FormatSts.lihat(st, gi); }).join('') : kosong('Belum ada format kelas', 'Tekan Tambah kelas / jurusan untuk membuat susunan raport STS.', 'info');
    var lain = r.sasSaja.map(function (x) {
      return '<label class="fs-pilih"><input type="checkbox" data-sas value="' + esc(x.kode) + '"' + (x.saran ? ' checked' : '') + '><span><b>' + esc(x.nama) + '</b> <small class="redup">' + esc(x.kode) + '</small><small>Kelas ' + esc(x.kelas.join(', ')) + (x.jugaUntuk.length ? ' · juga dipakai ' + esc(x.jugaUntuk.slice(0, 4).join(', ')) + (x.jugaUntuk.length > 4 ? ', …' : '') + ' (ikut hilang dari STS kelas itu)' : '') + (x.rangkum ? ' · di SAS nilainya otomatis rata-rata sub mapel ' + esc(x.induk) : '') + '</small></span></label>';
    }).join('');
    if (lain) h += '<h4 class="fs-h">2. Mapel kelas yang tidak ada di format</h4><p class="redup fs-p">Centang untuk menjadikannya <b>SAS saja</b>: hilang dari input dan raport STS, tetap ada di raport SAS. Mapel induk seperti "Dasar-dasar…" atau "Konsentrasi Keahlian…" biasanya dicentang karena di STS sudah dipecah menjadi sub mapel; di SAS, Tugas, UH, dan STS-nya otomatis rata-rata sub mapel tersebut.</p><div class="fs-lain">' + lain + '</div>';
    var cek = (r.lepas || []).map(function (x) { return '<b>' + esc(x.nama) + '</b> (' + esc(x.kode) + ', STS saja) sudah tidak ada di format ' + esc(x.kelas.join(', ')) + ', tetapi masih tampil di raport STS kelas itu. Hapus mapelnya di daftar mapel bila memang tidak dipakai lagi.'; });
    if (cek.length) h += '<h4 class="fs-h">' + (lain ? '3' : '2') + '. Perlu dicek</h4><div class="catatan oranye">' + ikon('warning') + '<span>' + cek.join('<br>') + '</span></div>';
    if (!nb && !nu && !saran && !st.kotor && st.f.grup.length && st.ed < 0) h += '<div class="catatan hijau">' + ikon('check_circle') + '<span>Mapel STS sudah sesuai format. Ubah susunan bila kurikulum berubah, lalu Terapkan.</span></div>';
    var nm = {}; (r.mapel || []).forEach(function (m) { nm[m.nama] = 1; });
    h += '<datalist id="fsDlMapel">' + Object.keys(nm).sort().map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist><datalist id="fsDlInduk">' + (r.induk || []).map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist>';
    el.innerHTML = h; if (mi) mi.scrollTop = atas;
  },
  lihat: function (st, gi) {
    var f = st.f.grup[gi], g = st.r.grup[gi], id = FormatSts.idG(f), aksi = '<div class="fs-grup-aksi"><button type="button" class="btn kecil" data-fs="ubah" data-g="' + gi + '">' + ikon('edit', 'k') + ' Ubah susunan</button><button type="button" class="btn kecil hantu" data-fs="hapusG" data-g="' + gi + '">' + ikon('delete', 'k') + ' Hapus format kelas ini</button></div>';
    if (!g || FormatSts.idG(g) !== id) {
      return '<details class="fs-grup" data-id="' + esc(id) + '" open><summary><b>Kelas ' + esc(f.tingkat + ' · ' + FormatSts.namaJ(st, f.jurusan)) + '</b><small>Belum dipratinjau</small><span class="lencana">Baru</span></summary><ol class="fs-daftar">' +
        f.isi.map(function (it, i) { return '<li><span>' + (i + 1) + '. ' + esc(it.nama) + '</span></li>'; }).join('') + '</ol>' + aksi + '</details>';
    }
    var baris = [], kel = '';
    g.baris.forEach(function (b) {
      if (b.kelompok !== kel) { kel = b.kelompok; baris.push('<li class="fs-kel">' + (kel === 'Umum' ? 'A. Kelompok Mata Pelajaran Umum' : 'B. Kelompok Mata Pelajaran Kejuruan') + '</li>'); }
      if (b.sub === 'a') baris.push('<li class="fs-induk">' + b.no + '. ' + esc(b.induk) + '</li>');
      var s = FormatSts.STATUS[b.status] || ['', 'abu'];
      baris.push('<li class="' + (b.sub ? 'fs-sub' : '') + '"><span>' + (b.sub ? b.sub : b.no) + '. ' + esc(b.nama) + (b.kode ? ' <small class="redup">' + esc(b.kode) + '</small>' : '') + (b.ket ? '<small class="fs-ket">' + esc(b.ket) + '</small>' : '') + '</span><span class="lencana ' + s[1] + '">' + s[0] + '</span></li>');
    });
    if (!g.baris.length) baris.push('<li><span class="redup">Belum ada mapel. Tekan Ubah susunan untuk mengisi.</span></li>');
    var rk = g.rangkum || [], ub = g.baris.filter(function (b) { return b.status === 'baru' || b.status === 'ubah'; }).length + rk.filter(function (u) { return u.status === 'ubah'; }).length;
    var rkHtml = rk.length ? '<div class="fs-rk"><b class="fs-rk-j">' + ikon('stacks', 'k') + ' Nilai di raport SAS</b>' + rk.map(function (u) {
      var s2 = u.status === 'ubah' ? '<span class="lencana">Dihubungkan</span>' : u.status === 'ada' ? '<span class="lencana hijau">Terhubung</span>' : '<span class="lencana oranye">Centang di bagian 2</span>';
      return '<div class="fs-rk-b"><span><b>' + esc(u.nama) + '</b>: Tugas, UH, dan STS = rata-rata ' + esc(u.sumber.join(', ')) + '. Guru cukup mengisi SAS.</span>' + s2 + '</div>';
    }).join('') + '</div>' : '';
    var cat = (g.catatan || []).map(function (c) { return '<div class="fs-cat">' + ikon('info', 'k') + '<span>' + esc(c) + '</span></div>'; }).join('');
    return '<details class="fs-grup" data-id="' + esc(id) + '"' + (st.buka[id] ? ' open' : '') + '><summary><b>' + esc(g.judul) + '</b><small>' + esc(g.kelas.length ? g.kelas.join(', ') : 'Belum ada kelas') + '</small><span class="lencana ' + (ub ? '' : 'hijau') + '">' + (ub ? ub + ' perubahan' : 'Sesuai') + '</span></summary><ol class="fs-daftar">' + baris.join('') + '</ol>' + rkHtml + cat + aksi + '</details>';
  },
  editor: function (st, gi) {
    var f = st.f.grup[gi], isi = f.isi.length ? f.isi : [{ kelompok: 'Umum', nama: '', induk: '', raport: '', kode: '' }];
    return '<details class="fs-grup fs-ed-grup" open data-id="' + esc(FormatSts.idG(f)) + '"><summary><b>Ubah susunan · Kelas ' + esc(f.tingkat + ' ' + FormatSts.namaJ(st, f.jurusan)) + '</b><span class="lencana">Sedang diubah</span></summary><div class="fs-ed">' +
      '<div class="fs-ed-atas"><label>Tingkat<select class="input" data-ef="tingkat">' + Pilih.opsi(['X', 'XI', 'XII'], f.tingkat) + '</select></label><label>Jurusan<select class="input" data-ef="jurusan">' + FormatSts.opsiJur(st, f.jurusan) + '</select></label>' +
      '<label data-baru hidden>Kode jurusan baru<input class="input" data-ef="jkode" maxlength="12" placeholder="mis. TJKT"></label><label data-baru hidden>Nama jurusan<input class="input" data-ef="jnama" maxlength="80" placeholder="Nama lengkap jurusan"></label></div>' +
      '<p class="redup fs-p">Urutan baris = urutan di raport. Isi <b>Sub dari</b> untuk sub mapel di bawah judul kelompok (mis. 5a, 5b di bawah Dasar-dasar Program Keahlian); kosongkan untuk mapel biasa. <b>Kode</b> kosong berarti mapel dicari dari namanya atau dibuat otomatis.</p>' +
      '<div class="fs-ed-kepala" aria-hidden="true"><span>No</span><span>Nama mata pelajaran</span><span>Kelompok</span><span>Sub dari (judul kelompok)</span><span>Raport</span><span>Kode</span><span></span></div>' +
      '<ol class="fs-ed-daftar">' + isi.map(function (it, i) { return FormatSts.barisEd(it, i); }).join('') + '</ol>' +
      '<div class="fs-ed-bawah"><button type="button" class="btn kecil" data-ed="baris">' + ikon('add', 'k') + ' Tambah mapel</button><span class="isi"></span><button type="button" class="btn kecil hantu" data-ed="batal">Batal ubah</button><button type="button" class="btn kecil utama" data-ed="selesai">' + ikon('check_circle', 'k') + ' Selesai, lihat hasil</button></div></div></details>';
  },
  barisEd: function (it, i) {
    return '<li class="fs-ed-baris" data-kode0="' + esc(it.kode || '') + '" data-nama0="' + esc(it.nama || '') + '" data-singkat="' + esc(it.singkat || '') + '">' +
      '<span class="e-no">' + (i + 1) + '</span>' +
      '<label class="e-nama"><span class="e-cap">Nama mata pelajaran</span><input class="input" data-k="nama" value="' + esc(it.nama || '') + '" list="fsDlMapel" maxlength="120" placeholder="Nama mata pelajaran" aria-label="Nama mata pelajaran"></label>' +
      '<label class="e-kel"><span class="e-cap">Kelompok</span><select class="input" data-k="kelompok" aria-label="Kelompok">' + Pilih.opsi([{ v: 'Umum', l: 'A. Umum' }, { v: 'Kejuruan', l: 'B. Kejuruan' }], it.kelompok || 'Kejuruan') + '</select></label>' +
      '<label class="e-ind"><span class="e-cap">Sub dari (judul kelompok)</span><input class="input" data-k="induk" value="' + esc(it.induk || '') + '" list="fsDlInduk" maxlength="120" placeholder="– mapel biasa –" aria-label="Sub dari judul kelompok"></label>' +
      '<label class="e-rap"><span class="e-cap">Raport</span><select class="input" data-k="raport" aria-label="Raport">' + Pilih.opsi([{ v: '', l: 'STS & SAS' }, { v: 'STS', l: 'STS saja' }], it.raport || '') + '</select></label>' +
      '<label class="e-kode"><span class="e-cap">Kode</span><input class="input" data-k="kode" value="' + esc(it.kode || '') + '" maxlength="20" placeholder="otomatis" aria-label="Kode mapel"></label>' +
      '<span class="e-tb"><button type="button" class="btn-ikon" data-ed="naik" aria-label="Naikkan" title="Naikkan">' + ikon('keyboard_arrow_down', 'k') + '</button><button type="button" class="btn-ikon" data-ed="turun" aria-label="Turunkan" title="Turunkan">' + ikon('keyboard_arrow_down', 'k') + '</button><button type="button" class="btn-ikon" data-ed="hapus" aria-label="Hapus baris" title="Hapus baris">' + ikon('delete', 'k') + '</button></span></li>';
  },
  formTambah: function (st) {
    var t0 = st.tanpa[0] || {}, jm = FormatSts.peta(st), j0 = t0.jurusan || Object.keys(jm).filter(function (j) { return !st.f.grup.some(function (g) { return g.jurusan === j; }); })[0] || '';
    var opsiIsi = '<option value="kelas">Mapel kelas itu sekarang</option>' + st.f.grup.map(function (g, i) { return '<option value="g' + i + '">Salin dari Kelas ' + esc(g.tingkat + ' ' + FormatSts.namaJ(st, g.jurusan)) + '</option>'; }).join('') + '<option value="kosong">Kosong</option>';
    return '<div class="fs-tambah"><b>Tambah format kelas / jurusan</b><div class="fs-tambah-isi">' +
      '<label>Tingkat<select class="input" data-tf="tingkat">' + Pilih.opsi(['X', 'XI', 'XII'], t0.tingkat || 'X') + '</select></label>' +
      '<label>Jurusan<select class="input" data-tf="jurusan">' + FormatSts.opsiJur(st, j0) + '</select></label>' +
      '<label data-baru hidden>Kode jurusan baru<input class="input" data-tf="jkode" maxlength="12" placeholder="mis. TJKT"></label><label data-baru hidden>Nama jurusan<input class="input" data-tf="jnama" maxlength="80" placeholder="Nama lengkap jurusan"></label>' +
      '<label>Isi awal<select class="input" data-tf="isi">' + opsiIsi + '</select></label></div>' +
      '<div class="fs-tambah-aksi"><button type="button" class="btn kecil hantu" data-fs="tambahBatal">Batal</button><button type="button" class="btn kecil utama" data-fs="tambahOk">' + ikon('add', 'k') + ' Buat format</button></div></div>';
  },
  /* baca editor yang terbuka ke st.f; kembalikan pesan galat atau '' */
  bacaEditor: function (st) {
    var el = $('.fs-ed', st.mm.el); if (!el) return '';
    var t = $('[data-ef="tingkat"]', el).value, j = $('[data-ef="jurusan"]', el).value;
    if (j === '__baru') {
      j = $('[data-ef="jkode"]', el).value.toUpperCase().replace(/\s+/g, '');
      var nmJ = $('[data-ef="jnama"]', el).value.replace(/\s+/g, ' ').trim();
      if (!/^[A-Z0-9]{1,12}$/.test(j)) return 'Kode jurusan baru 1–12 huruf/angka, mis. TJKT.';
      if (!nmJ) return 'Nama jurusan baru wajib diisi.';
      st.jb[j] = nmJ;
    }
    if (st.f.grup.some(function (g, i) { return i !== st.ed && g.tingkat === t && g.jurusan === j; })) return 'Format Kelas ' + t + ' ' + FormatSts.namaJ(st, j) + ' sudah ada. Ubah format itu saja.';
    var isi = [], sudah = {}, err = '';
    $$('.fs-ed-baris', el).forEach(function (li) {
      var v = function (k) { return $('[data-k="' + k + '"]', li).value; }, n = v('nama').replace(/\s+/g, ' ').trim();
      if (!n) return;
      var kn = FormatSts.norm(n); if (sudah[kn] && !err) err = '"' + n + '" tercantum dua kali di Kelas ' + t + ' ' + FormatSts.namaJ(st, j) + '.';
      sudah[kn] = 1;
      isi.push({ kelompok: v('kelompok'), nama: n, induk: v('induk').replace(/\s+/g, ' ').trim(), raport: v('raport'), kode: v('kode').trim().toUpperCase(), singkat: li.dataset.singkat || '' });
    });
    if (err) return err;
    if (!isi.length) return 'Isi minimal satu mata pelajaran, atau hapus format kelas ini.';
    st.f.grup[st.ed] = { tingkat: t, jurusan: j, isi: isi };
    return '';
  },
  nomori: function (ol) { $$('.fs-ed-baris', ol).forEach(function (li, i) { $('.e-no', li).textContent = i + 1; }); },
  bukaEditor: function (st, gi) {
    st.ed = gi; st.buka[FormatSts.idG(st.f.grup[gi])] = 1; FormatSts.gambar(st);
    var d = $('.fs-ed-grup', st.mm.el); if (d && d.scrollIntoView) d.scrollIntoView({ block: 'start', behavior: 'smooth' });
  },
  pasang: function (st) {
    var el = st.mm.el;
    el.addEventListener('toggle', function (e) { var d = e.target; if (d && d.classList && d.classList.contains('fs-grup') && !d.classList.contains('fs-ed-grup') && d.dataset.id) { if (d.open) st.buka[d.dataset.id] = 1; else delete st.buka[d.dataset.id]; } }, true);
    el.addEventListener('input', function (e) { if (e.target.closest && e.target.closest('.fs-ed')) st.kotor = true; });
    el.addEventListener('change', function (e) {
      var x = e.target;
      if (x.dataset.k === 'nama') {                                /* nama diganti = mapel lain, lepaskan dari kode lama */
        var li = x.closest('li'), kd = $('[data-k="kode"]', li);
        if (li.dataset.kode0 && FormatSts.norm(x.value) !== FormatSts.norm(li.dataset.nama0) && kd.value.trim().toUpperCase() === li.dataset.kode0) { kd.value = ''; li.dataset.singkat = ''; }
      }
      if (x.dataset.k === 'kode') x.value = x.value.toUpperCase().replace(/\s+/g, '');
      if (x.dataset.ef === 'jurusan' || x.dataset.tf === 'jurusan') { var box = x.closest('.fs-ed-atas, .fs-tambah-isi'); $$('[data-baru]', box).forEach(function (l) { l.hidden = x.value !== '__baru'; }); }
    });
    el.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-fs],[data-ed]'); if (!b || !el.contains(b)) return;
      var a = b.dataset.fs || b.dataset.ed, gi = +b.dataset.g, li = b.closest('.fs-ed-baris'), ol = b.closest('.fs-ed-daftar');
      var sibukEd = function () { if (st.ed < 0) return false; toast('Selesaikan dulu susunan yang sedang diubah (tekan Selesai atau Batal).'); var d = $('.fs-ed-grup', el); if (d && d.scrollIntoView) d.scrollIntoView({ block: 'start', behavior: 'smooth' }); return true; };
      if (a === 'naik' && li.previousElementSibling) { li.parentNode.insertBefore(li, li.previousElementSibling); FormatSts.nomori(ol); st.kotor = true; $('[data-ed="naik"]', li).focus(); }
      else if (a === 'turun' && li.nextElementSibling) { li.parentNode.insertBefore(li.nextElementSibling, li); FormatSts.nomori(ol); st.kotor = true; $('[data-ed="turun"]', li).focus(); }
      else if (a === 'hapus') { li.remove(); FormatSts.nomori(ol); st.kotor = true; }
      else if (a === 'baris') {
        var daf = $('.fs-ed-daftar', el), akhir = daf.lastElementChild, kel = akhir ? $('[data-k="kelompok"]', akhir).value : 'Kejuruan';
        daf.insertAdjacentHTML('beforeend', FormatSts.barisEd({ kelompok: kel }, daf.children.length)); st.kotor = true;
        var baru = daf.lastElementChild; if (baru.scrollIntoView) baru.scrollIntoView({ block: 'nearest' }); $('[data-k="nama"]', baru).focus();
      }
      else if (a === 'batal') { if (st.edBaru) { st.f.grup.splice(st.ed, 1); st.kotor = st.kotor0; } st.ed = -1; st.edBaru = false; FormatSts.gambar(st); }
      else if (a === 'selesai') {
        var er = FormatSts.bacaEditor(st); if (er) { toast(er, 'galat'); return; }
        st.kotor = true; b.classList.add('memuat'); FormatSts.pratinjau(st).catch(function () { b.classList.remove('memuat'); });
      }
      else if (a === 'tambah') { if (sibukEd()) return; st.tambah = !st.tambah; FormatSts.gambar(st); var tf = $('.fs-tambah', el); if (tf && tf.scrollIntoView) tf.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
      else if (a === 'tambahBatal') { st.tambah = false; FormatSts.gambar(st); }
      else if (a === 'tambahOk') {
        var box = $('.fs-tambah', el), v = function (k) { return $('[data-tf="' + k + '"]', box).value; }, t = v('tingkat'), j = v('jurusan'), asal = v('isi');
        if (j === '__baru') {
          j = v('jkode').toUpperCase().replace(/\s+/g, ''); var nmJ = v('jnama').replace(/\s+/g, ' ').trim();
          if (!/^[A-Z0-9]{1,12}$/.test(j)) { toast('Kode jurusan baru 1–12 huruf/angka, mis. TJKT.', 'galat'); return; }
          if (!nmJ) { toast('Nama jurusan baru wajib diisi.', 'galat'); return; }
          st.jb[j] = nmJ;
        }
        if (!j) { toast('Pilih jurusan.', 'galat'); return; }
        if (st.f.grup.some(function (g) { return g.tingkat === t && g.jurusan === j; })) { toast('Format Kelas ' + t + ' ' + FormatSts.namaJ(st, j) + ' sudah ada. Tekan Ubah susunan pada kelas itu.', 'galat'); return; }
        var isi = [];
        if (asal === 'kelas') {
          var tk = st.r.tanpaFormat.filter(function (x) { return x.tingkat === t && x.jurusan === j; })[0];
          if (tk) isi = FormatSts.salin(tk.isi);
          else {
            var sama = st.f.grup.filter(function (g) { return g.tingkat === t; })[0];
            isi = sama ? sama.isi.filter(function (it) { return it.kelompok === 'Umum'; }).map(function (it) { return { kelompok: it.kelompok, nama: it.nama, induk: '', raport: it.raport, kode: '' }; }) : [];
            toast('Belum ada kelas ' + t + ' ' + FormatSts.namaJ(st, j) + ' tahun ini. Isi awal diambil dari mapel umum, lengkapi di bawah.');
          }
        } else if (asal.charAt(0) === 'g') isi = (st.f.grup[+asal.slice(1)] || { isi: [] }).isi.map(function (it) { return { kelompok: it.kelompok, nama: it.nama, induk: it.induk, raport: it.raport, kode: '' }; });
        st.kotor0 = st.kotor; st.f.grup.push({ tingkat: t, jurusan: j, isi: isi }); st.tambah = false; st.edBaru = true; st.kotor = true;
        FormatSts.bukaEditor(st, st.f.grup.length - 1);
      }
      else if (a === 'buatDari') {
        if (sibukEd()) return;
        var x = st.tanpa[+b.dataset.i]; if (!x) return;
        st.kotor0 = st.kotor; st.f.grup.push({ tingkat: x.tingkat, jurusan: x.jurusan, isi: FormatSts.salin(x.isi) }); st.tambah = false; st.edBaru = true; st.kotor = true;
        FormatSts.bukaEditor(st, st.f.grup.length - 1);
      }
      else if (a === 'ubah') { if (sibukEd()) return; FormatSts.bukaEditor(st, gi); }
      else if (a === 'hapusG') {
        if (sibukEd()) return;
        var g = st.f.grup[gi];
        konfirmasi('Hapus format kelas ini?', 'Format Kelas ' + esc(g.tingkat + ' ' + FormatSts.namaJ(st, g.jurusan)) + ' dihapus dari susunan. Raport STS kelas itu akan memakai semua mapel kelasnya. Mapel dan nilai tidak dihapus.', 'Hapus', 'Batal', true).then(function (ya) {
          if (!ya) return; st.f.grup.splice(gi, 1); st.kotor = true; FormatSts.pratinjau(st).catch(function () { });
        });
      }
      else if (a === 'bawaan') {
        if (sibukEd()) return;
        konfirmasi('Kembalikan format bawaan?', 'Susunan diganti dengan contoh raport STS sekolah (kelas X, XI, XII Akuntansi dan DKV). Format kelas lain yang Anda tambahkan ikut hilang dari susunan sampai ditambah lagi. Mapel dan nilai tidak dihapus.', 'Kembalikan', 'Batal').then(function (ya) {
          if (!ya) return; st.jb = {}; st.kotor = true; FormatSts.pratinjau(st, true).catch(function () { });
        });
      }
    });
  }
};

/* ---------- MAPEL, KELAS & PENGGUNA */
Router.daftar('kurikulum', {
  judul: 'Mapel, Kelas & Pengguna', kerangka: 'tabel',
  muat: function () { return [['kurikulum.data', {}]]; },
  render: function (ctx) {
    var st = ctx.st, tab = ctx.q.tab || st.tab || 'mapel'; st.tab = tab;
    return Q('kurikulum.data', {}).then(function (d) {
      if (ctx.basi()) return;
      var jurusan = Object.keys(App.boot.jurusan), nmPeng = {}; d.pengguna.forEach(function (u) { nmPeng[u.id] = u.nama; });
      var judulTab = { mapel: 'Tambah Mapel', kelas: 'Tambah Kelas', pengguna: 'Tambah Pengguna' };
      ctx.el.innerHTML = judulHal('Data Mapel, Kelas & Pengguna', 'Kelola mata pelajaran, rombongan belajar, serta hak akses guru dan wali kelas · Tahun ' + esc(d.tahun),
        '<div class="segmen" role="tablist">' + [['mapel', 'Mapel'], ['kelas', 'Kelas'], ['pengguna', 'Pengguna']].map(function (t) { return '<button role="tab" class="' + (tab === t[0] ? 'aktif' : '') + '" data-aksi="tab" data-t="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>', { eyebrow: 'Manajemen Kurikulum' }) +
        '<div class="kartu" style="margin-bottom:20px;padding:18px 20px"><div class="baris"><div class="input-ikon" style="flex:1;min-width:220px">' + ikon('search') + '<input class="input" id="cariK" placeholder="Cari…" value="' + esc(st['cari_' + tab] || '') + '"></div>' +
        (tab === 'mapel' ? '<select class="input" id="fJur" style="width:auto"><option value="">Semua jurusan</option>' + Pilih.opsi(jurusan, st.fJur) + '</select><select class="input" id="fTkt" style="width:auto"><option value="">Semua kelas</option>' + Pilih.opsi(['X', 'XI', 'XII'], st.fTkt) + '</select>' +
          '<select class="input" id="fRap" style="width:auto" aria-label="Raport"><option value="">Raport STS &amp; SAS</option>' + Pilih.opsi([{ v: 'sts', l: 'Tampil di raport STS' }, { v: 'sas', l: 'Tampil di raport SAS' }, { v: 'STS', l: 'STS saja' }, { v: 'SAS', l: 'SAS saja' }], st.fRap) + '</select>' +
          '<button class="btn" data-aksi="formatSts" title="Buat dan susun mapel STS sesuai format raport sekolah">' + ikon('stacks', 'k') + ' Format STS</button>' : '') +
        (tab !== 'kelas' ? '<button class="btn" data-aksi="impor">' + ikon('upload_file', 'k') + ' Impor</button>' : '') + '<button class="btn utama" data-aksi="tambah">' + ikon('add', 'k') + ' ' + judulTab[tab] + '</button></div></div>' +
        '<div class="kartu rapat"><div class="tabel-wadah"><table class="data kartu-hp" id="tK"></table></div><div class="kaki-tabel" id="kakiK"></div></div>';
      var q = function () { return (st['cari_' + tab] || '').toLowerCase(); };
      var gambar = {
        mapel: function () {
          var indukSts = {}; d.mapel.forEach(function (x) { if (raportMapel(x) === 'STS' && x.induk) indukSts[normTeks(x.induk)] = 1; });
          var labelInduk = function (m) {
            var ir = indukRangkum(m);
            if (ir && indukSts[normTeks(ir)]) return '<small class="redup induk-mapel rangkum">' + ikon('stacks', 'k') + 'Tugas, UH, STS = rata-rata sub mapel ' + esc(ir) + '</small>';
            return m.induk && raportMapel(m) !== 'SAS' ? '<small class="redup induk-mapel">' + ikon('stacks', 'k') + 'Di STS: ' + esc(m.induk) + '</small>' : '';
          };
          var cocokRap = function (m) { var r = raportMapel(m); return !st.fRap || (st.fRap === 'sts' || st.fRap === 'sas' ? cocokRaport(m, st.fRap) : r === st.fRap); };
          var f = d.mapel.filter(function (m) { var j = String(m.jurusan).split(',').map(function (x) { return x.trim(); }), t = String(m.tingkat).split(',').map(function (x) { return x.trim(); }); return (!q() || (m.kode + ' ' + m.nama + ' ' + (m.induk || '')).toLowerCase().indexOf(q()) >= 0) && (!st.fJur || j.indexOf(st.fJur) >= 0 || j.indexOf('Semua') >= 0) && (!st.fTkt || t.indexOf(st.fTkt) >= 0) && cocokRap(m); });
          $('#tK', ctx.el).innerHTML = '<thead><tr><th>Kode</th><th>Nama Mata Pelajaran</th><th>Kelompok</th><th>Raport</th><th>Jurusan</th><th>Kelas</th><th class="tengah">KKM</th><th class="kanan">Aksi</th></tr></thead><tbody>' +
            (f.map(function (m) { return '<tr><td><b>' + esc(m.kode) + '</b></td><td>' + esc(m.nama) + (m.singkat ? ' <small class="redup">(' + esc(m.singkat) + ')</small>' : '') + labelInduk(m) + '</td><td><span class="lencana ' + (m.kelompok === 'Umum' ? '' : 'ungu') + '">' + esc(m.kelompok) + '</span></td><td>' + lencanaRaport(m, true) + '</td><td class="redup">' + esc(String(m.jurusan || 'Semua').replace(/,/g, ', ')) + '</td><td class="redup">' + esc(String(m.tingkat || '').replace(/,/g, ', ')) + '</td><td class="tengah">' + esc(m.kkm || '–') + '</td><td class="kanan" style="white-space:nowrap"><button class="btn-ikon" data-aksi="ubah" data-id="' + esc(m.id) + '" aria-label="Ubah">' + ikon('edit', 'k') + '</button><button class="btn-ikon hapus" data-aksi="hapus" data-id="' + esc(m.id) + '" aria-label="Hapus">' + ikon('delete', 'k') + '</button></td></tr>'; }).join('') || '<tr><td colspan="8">' + kosong('Tidak ada mapel', '', 'menu_book') + '</td></tr>') + '</tbody>';
          $('#kakiK', ctx.el).innerHTML = '<span>Menampilkan ' + f.length + ' dari ' + d.mapel.length + ' mata pelajaran</span><span>Urutan di raport mengikuti kolom Urut · Kolom Raport: mapel tampil di raport STS, SAS, atau keduanya</span>';
        },
        kelas: function () {
          var f = d.kelas.filter(function (k) { return !q() || (k.nama + ' ' + (k.waliNama || '')).toLowerCase().indexOf(q()) >= 0; });
          $('#tK', ctx.el).innerHTML = '<thead><tr><th>Nama Kelas</th><th>Tingkat</th><th>Jurusan</th><th>Wali Kelas</th><th>Input Nilai</th><th class="kanan">Aksi</th></tr></thead><tbody>' +
            (f.map(function (k) { return '<tr><td><b>' + esc(k.nama) + '</b></td><td>' + esc(k.tingkat) + ' <small class="redup">(Fase ' + (k.tingkat === 'X' ? 'E' : 'F') + ')</small></td><td><span class="lencana abu">' + esc(k.jurusan) + '</span></td><td>' + (k.waliNama ? esc(k.waliNama) : '<span class="lencana oranye">Belum ada wali</span>') + '</td><td>' + lencanaKunci(k) + '</td><td class="kanan" style="white-space:nowrap"><button class="btn-ikon" data-aksi="ubah" data-id="' + esc(k.id) + '" aria-label="Ubah">' + ikon('edit', 'k') + '</button><button class="btn-ikon hapus" data-aksi="hapus" data-id="' + esc(k.id) + '" aria-label="Hapus">' + ikon('delete', 'k') + '</button></td></tr>'; }).join('') || '<tr><td colspan="6">' + kosong('Belum ada kelas', '', 'school') + '</td></tr>') + '</tbody>';
          $('#kakiK', ctx.el).innerHTML = '<span>' + f.length + ' kelas pada tahun ' + esc(d.tahun) + '</span><span>Kunci input nilai STS dan SAS juga bisa diatur di Pengaturan</span>';
        },
        pengguna: function () {
          var f = d.pengguna.filter(function (u) { return !q() || (u.nama + ' ' + u.username + ' ' + u.email).toLowerCase().indexOf(q()) >= 0; });
          var ajar = function (u) { var p = d.penugasan.filter(function (x) { return x.guru === u.id; }), w = d.kelas.filter(function (k) { return k.wali === u.id; }).map(function (k) { return k.nama; }); var s = []; if (w.length) s.push('Wali ' + w.join(', ')); if (p.length) { var mp = {}; p.forEach(function (x) { (mp[x.mapel] = mp[x.mapel] || []).push(x.kelas); }); s = s.concat(Object.keys(mp).slice(0, 3).map(function (k) { return Pilih.mapelNama(k) + ' (' + mp[k].length + ' kelas)'; })); if (Object.keys(mp).length > 3) s.push('+' + (Object.keys(mp).length - 3) + ' mapel'); } return s.join(' • ') || '–'; };
          $('#tK', ctx.el).innerHTML = '<thead><tr><th>Nama</th><th>Username / Email Google</th><th>Peran</th><th>Kelas / Mapel Diampu</th><th>Status</th><th class="kanan">Aksi</th></tr></thead><tbody>' +
            (f.map(function (u) { return '<tr><td><div class="baris" style="flex-wrap:nowrap"><span class="avatar k">' + esc(inisial(u.nama)) + '</span><div class="nama"><b>' + esc(u.nama) + '</b><small>' + esc(u.nip ? 'NIP ' + u.nip : '') + '</small></div></div></td><td><div>' + esc(u.username) + '</div><small class="redup">' + esc(u.email || '') + '</small></td><td>' + u.peran.map(function (r) { return '<span class="lencana ' + { guru: 'hijau', wali: '', admin: 'ungu' }[r] + '">' + { guru: 'Guru', wali: 'Wali Kelas', admin: 'Admin' }[r] + '</span>'; }).join(' ') + '</td><td class="redup" style="max-width:320px;font-size:13px">' + esc(ajar(u)) + '</td><td>' + (u.aktif ? (u.punyaSandi ? '<span class="lencana hijau">Aktif</span>' : '<span class="lencana oranye" title="Belum punya password">Tanpa password</span>') : '<span class="lencana abu">Nonaktif</span>') + '</td><td class="kanan" style="white-space:nowrap"><button class="btn kecil" data-aksi="tugas" data-id="' + esc(u.id) + '">' + ikon('assignment', 'k') + ' Penugasan</button><button class="btn-ikon" data-aksi="ubah" data-id="' + esc(u.id) + '" aria-label="Ubah">' + ikon('edit', 'k') + '</button><button class="btn-ikon hapus" data-aksi="hapus" data-id="' + esc(u.id) + '" aria-label="Hapus">' + ikon('delete', 'k') + '</button></td></tr>'; }).join('') || '<tr><td colspan="6">' + kosong('Belum ada pengguna', 'Tambahkan guru dan wali kelas.', 'manage_accounts') + '</td></tr>') + '</tbody>';
          $('#kakiK', ctx.el).innerHTML = '<span>' + f.length + ' pengguna</span><span>Login: username/email + password, atau tombol Google bila diaktifkan</span>';
        }
      };
      var masalK = tab === 'kelas' ? null : Masal(ctx, { tabel: '#tK', set: st['pilih_' + tab] = st['pilih_' + tab] || {}, nama: tab === 'mapel' ? 'mapel' : 'pengguna', ids: function () { return $$('[data-pil]', ctx.el).map(function (c) { return c.dataset.pil; }); }, hapus: function (ids) { return T(tab === 'mapel' ? 'mapel.hapusBanyak' : 'pengguna.hapusBanyak', { ids: ids }, { sesudah: [['kurikulum.data', {}]] }).then(function (r) { segarBoot(); return r; }); } });
      if (masalK) { var g0 = gambar[tab]; gambar[tab] = function () { g0(); masalK.sesudah(); }; }
      gambar[tab]();
      var simpan = function (aksi, payload, mm) { return simpanForm(mm.el, function () { return T(aksi, payload, { sesudah: [['kurikulum.data', {}]] }).then(function (r) { mm.tutup(); toast(r.pesan); segarBoot(); Router.muatUlang(); return r; }); }); };
      var cek = function (nama, opsi, terpilih) { return '<div class="baris" style="gap:14px">' + opsi.map(function (o) { var v = typeof o === 'object' ? o.v : o, l = typeof o === 'object' ? o.l : o; return '<label class="centang"><input type="checkbox" name="' + nama + '" data-grup="1" value="' + esc(v) + '"' + (terpilih.indexOf(v) >= 0 ? ' checked' : '') + '> ' + esc(l) + '</label>'; }).join('') + '</div>'; };
      var formMapel = function (m) {
        m = m || { kelompok: 'Kejuruan', jurusan: 'Semua', tingkat: 'X,XI,XII' };
        var mM = modal({ judul: m.id ? 'Ubah mapel' : 'Tambah mapel', lebar: true, isi: '<form class="grid g2" onsubmit="return false">' + bidang({ nama: 'kode', label: 'Kode mapel', nilai: m.kode, wajib: true, atribut: m.id ? 'readonly' : 'placeholder="mis. KJ-PWPB"', bantu: m.id ? 'Kode terhubung ke nilai, tidak bisa diganti.' : 'Huruf besar, angka, strip.' }) + bidang({ nama: 'singkat', label: 'Singkatan (header leger)', nilai: m.singkat, atribut: 'placeholder="mis. PWPB"' }) +
          bidang({ nama: 'nama', label: 'Nama mata pelajaran', nilai: m.nama, wajib: true, lebar: '1 / -1' }) + bidang({ nama: 'kelompok', label: 'Kelompok', jenis: 'select', opsi: Pilih.opsi([{ v: 'Umum', l: 'A. Umum' }, { v: 'Kejuruan', l: 'B. Kejuruan' }], m.kelompok) }) +
          '<div class="grid g2" style="gap:12px">' + bidang({ nama: 'urut', label: 'Urut', nilai: m.urut, atribut: 'inputmode="numeric"' }) + bidang({ nama: 'kkm', label: 'KKM khusus', nilai: m.kkm, atribut: 'inputmode="numeric" placeholder="' + esc(App.boot.set.KKM) + '"' }) + '</div>' +
          '<div class="bidang" data-bidang="jurusan"><span class="lbl">Jurusan</span>' + cek('jurusan', ['Semua'].concat(jurusan), String(m.jurusan || '').split(',')) + '</div><div class="bidang" data-bidang="tingkat"><span class="lbl">Kelas (tingkat)</span>' + cek('tingkat', ['X', 'XI', 'XII'], String(m.tingkat || '').split(',')) + '</div>' +
          bidang({ nama: 'raport', label: 'Tampil di raport', jenis: 'select', opsi: Pilih.opsi([{ v: '', l: 'STS & SAS (keduanya)' }, { v: 'STS', l: 'STS / UTS saja' }, { v: 'SAS', l: 'SAS / UAS saja' }], raportMapel(m)), bantu: 'STS saja: tidak muncul di input nilai, leger, dan raport SAS. SAS saja: tanpa nilai STS, kecuali mapel induk yang nilainya diambil dari sub mapel STS (lihat kolom di sebelahnya).' }) +
          bidang({ nama: 'induk', label: 'Judul kelompok di raport STS', nilai: m.induk, atribut: 'list="dlInduk" maxlength="120" placeholder="kosongkan bila mapel biasa"', bantu: 'Sub-mapel dengan judul sama dicetak berurutan, mis. "5. Dasar-dasar Program Keahlian Akuntansi" lalu a, b, c. Judul yang berakhir "Keahlian" otomatis ditambah nama keahlian kelas.' }) +
          '<datalist id="dlInduk">' + ['Dasar-dasar Program Keahlian', 'Konsentrasi Keahlian'].concat(d.mapel.map(function (x) { return x.induk; })).filter(function (v, i, a) { return v && a.indexOf(v) === i; }).map(function (v) { return '<option value="' + esc(v) + '">'; }).join('') + '</datalist></form>',
          aksi: [{ label: 'Batal', kelas: 'hantu' }, { label: ikon('save', 'k') + ' Simpan', kelas: 'utama', klik: function (mm) { var f = bacaForm(mm.el); if (f.jurusan.indexOf('Semua') >= 0) f.jurusan = ['Semua']; f.jurusan = f.jurusan.join(','); f.tingkat = f.tingkat.join(','); return simpan('mapel.simpan', { id: m.id || '', data: f }, mm); } }] });
        /* Untuk mapel "SAS saja", kolom judul kelompok menjadi sumber rata-rata sub mapel STS */
        var ubahInduk = function () {
          var sas = $('[name="raport"]', mM.el).value === 'SAS', b = $('[data-bidang="induk"]', mM.el), dn = indukDariNama({ nama: $('[name="nama"]', mM.el).value, singkat: $('[name="singkat"]', mM.el).value });
          $('label', b).textContent = sas ? 'Nilai Tugas, UH, STS dari sub mapel STS' : 'Judul kelompok di raport STS';
          $('[name="induk"]', b).placeholder = sas ? (dn ? 'otomatis: ' + dn : 'kosongkan bila mapel SAS biasa') : 'kosongkan bila mapel biasa';
          $('small', b).innerHTML = sas ? 'Isi judul kelompok sub mapelnya, mis. "Dasar-dasar Program Keahlian" atau "Konsentrasi Keahlian". Tugas, UH, dan STS mapel ini lalu otomatis rata-rata sub mapel <b>STS saja</b> dengan judul sama di kelas itu, dan guru cukup mengisi SAS.' + (dn ? ' Nama mapel ini sudah dikenali, jadi boleh dikosongkan.' : '')
            : 'Sub-mapel dengan judul sama dicetak berurutan, mis. "5. Dasar-dasar Program Keahlian Akuntansi" lalu a, b, c. Judul yang berakhir "Keahlian" otomatis ditambah nama keahlian kelas.';
        };
        ubahInduk(); ['raport', 'nama', 'singkat'].forEach(function (n) { $('[name="' + n + '"]', mM.el).addEventListener(n === 'raport' ? 'change' : 'input', ubahInduk); });
      };
      var aktifP = d.pengguna.filter(function (u) { return u.aktif; });
      var formKelas = function (k) {
        k = k || { tingkat: 'X', jurusan: jurusan[0] };
        var mK = modal({ judul: k.id ? 'Ubah kelas' : 'Tambah kelas', isi: '<form class="grid g2" onsubmit="return false">' + bidang({ nama: 'nama', label: 'Nama kelas', nilai: k.nama, wajib: true, atribut: 'placeholder="mis. XI TKJ 1"', lebar: '1 / -1', bantu: 'Mengganti nama kelas otomatis memperbarui data siswa & penugasan.' }) +
          bidang({ nama: 'tingkat', label: 'Tingkat', jenis: 'select', opsi: Pilih.opsi(['X', 'XI', 'XII'], k.tingkat) }) + bidang({ nama: 'jurusan', label: 'Jurusan', jenis: 'select', opsi: Pilih.opsi(jurusan, k.jurusan) + '<option value="__baru">+ Tambah jurusan baru…</option>' }) +
          '<div class="grid g2" id="jurBaru" hidden style="grid-column:1/-1">' + bidang({ nama: 'jurusanKode', label: 'Kode jurusan baru', atribut: 'placeholder="mis. MPLB" maxlength="10" autocapitalize="characters"', bantu: '2–10 huruf/angka, dipakai di nama kelas.' }) + bidang({ nama: 'jurusanNama', label: 'Nama konsentrasi keahlian', atribut: 'placeholder="mis. Manajemen Perkantoran dan Layanan Bisnis"', bantu: 'Dicetak di raport.' }) + '</div>' +
          bidang({ nama: 'wali', label: 'Wali kelas', jenis: 'select', lebar: '1 / -1', opsi: '<option value="">belum ditentukan</option>' + Pilih.opsi(d.pengguna.slice().sort(function (a, b) { return (b.aktif ? 1 : 0) - (a.aktif ? 1 : 0) || a.nama.localeCompare(b.nama); }).map(function (u) { return { v: u.id, l: u.nama + (u.aktif ? '' : ' (nonaktif)') }; }), k.wali), bantu: 'Semua pengguna tampil di sini. Yang dipilih otomatis mendapat peran Wali Kelas.' }) +
          '<label class="centang" style="grid-column:1/-1"><input type="checkbox" name="waliSemuaTingkat" checked> <span>Jadikan wali kelas untuk <b>seluruh kelas pada tingkat yang sama</b> (semua jurusan)</span></label>' +
          '<div class="bidang" style="grid-column:1/-1"><span class="lbl">Kunci input nilai oleh guru mapel</span><div class="baris" style="gap:18px"><label class="centang"><input type="checkbox" name="kunciSts"' + (k.kunciSts ? ' checked' : '') + '> Kunci nilai STS</label><label class="centang"><input type="checkbox" name="kunci"' + (k.kunci ? ' checked' : '') + '> Kunci nilai SAS</label></div></div></form>',
          aksi: [{ label: 'Batal', kelas: 'hantu' }, { label: ikon('save', 'k') + ' Simpan', kelas: 'utama', klik: function (mm) {
            var f = bacaForm(mm.el);
            if (f.jurusan === '__baru') { f.jurusan = String(f.jurusanKode || '').trim().toUpperCase(); if (!f.jurusan) { tampilGalat(mm.el, { jurusanKode: 'Isi kode jurusan.' }); return; } }
            return simpan('kelas.simpan', { id: k.id || '', data: f }, mm);
          } }] });
        var selJ = $('[name=jurusan]', mK.el); selJ.onchange = function () { $('#jurBaru', mK.el).hidden = selJ.value !== '__baru'; };
      };
      var formPengguna = function (u) {
        u = u || { peran: ['guru'], aktif: true };
        var m = modal({ judul: u.id ? 'Ubah pengguna' : 'Tambah pengguna', lebar: true, isi: '<form class="grid g2" onsubmit="return false" autocomplete="off">' + bidang({ nama: 'nama', label: 'Nama lengkap & gelar', nilai: u.nama, wajib: true, lebar: '1 / -1', atribut: 'placeholder="mis. Budi Santoso, S.Kom."' }) +
          bidang({ nama: 'username', label: 'Username', nilai: u.username, wajib: true, atribut: 'autocapitalize="none" placeholder="mis. budi.santoso"' }) + bidang({ nama: 'email', label: 'Email Google', nilai: u.email, jenis: 'email', bantu: 'Untuk tombol "Masuk dengan Google" (opsional).' }) +
          bidang({ nama: 'nip', label: 'NIP / NUPTK', nilai: u.nip, bantu: 'Dicetak di tanda tangan raport (wali kelas).' }) +
          '<div class="bidang" data-bidang="peran"><span class="lbl">Peran</span>' + cek('peran', [{ v: 'guru', l: 'Guru Mapel' }, { v: 'wali', l: 'Wali Kelas' }, { v: 'admin', l: 'Admin' }], u.peran) + '<small>Satu akun boleh memiliki lebih dari satu peran.</small></div>' +
          '<div class="bidang" data-bidang="sandi" style="grid-column:1/-1"><label class="lbl">' + (u.id ? 'Password baru (kosongkan bila tidak diganti)' : 'Password awal') + '</label><div class="baris" style="flex-wrap:nowrap"><input class="input" name="sandi" type="text" autocomplete="new-password" placeholder="Minimal 8 karakter, huruf + angka" spellcheck="false"><button type="button" class="btn" data-acak>' + ikon('restart_alt', 'k') + ' Buat acak</button></div><small>Sampaikan password ini ke pengguna secara pribadi. Password disimpan sebagai hash di Script Properties, tidak di spreadsheet.</small><span class="galat" hidden></span></div>' +
          '<label class="centang"><input type="checkbox" name="aktif"' + (u.aktif ? ' checked' : '') + '> Akun aktif</label></form>',
          aksi: [{ label: 'Batal', kelas: 'hantu' }, { label: ikon('save', 'k') + ' Simpan', kelas: 'utama', klik: function (mm) { var f = bacaForm(mm.el); f.peran = f.peran.join(','); if (!u.id && !f.sandi) { tampilGalat(mm.el, { sandi: 'Isi password awal atau tekan Buat acak.' }); return; } return simpan('pengguna.simpan', { id: u.id || '', data: f }, mm).then(function () { if (f.sandi) setTimeout(function () { modal({ judul: 'Password untuk ' + f.nama, isi: '<div class="catatan hijau">' + ikon('check_circle') + '<span>Catat dan sampaikan ke pengguna. Password tidak bisa dilihat lagi setelah jendela ini ditutup.</span></div><div class="bidang"><span class="lbl">Username</span><input class="input" readonly value="' + esc(f.username) + '"></div><div class="bidang"><span class="lbl">Password</span><input class="input" readonly value="' + esc(f.sandi) + '" onclick="this.select()"></div>', aksi: [{ label: 'Sudah dicatat', kelas: 'utama' }] }); }, 50); }); } }] });
        $('[data-acak]', m.el).onclick = function () { var h = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789', a = new Uint32Array(10), s = ''; crypto.getRandomValues(a); a.forEach(function (x) { s += h[x % h.length]; }); if (!/\d/.test(s)) s = s.slice(0, 9) + '7'; $('[name=sandi]', m.el).value = s; };
      };
      var formTugas = function (u) {
        var punya = {}; d.penugasan.filter(function (x) { return x.guru === u.id; }).forEach(function (x) { punya[x.mapel + '|' + x.kelas] = 1; });
        var berlaku = function (m) { return d.kelas.filter(function (k) { var j = String(m.jurusan).split(','), t = String(m.tingkat).split(','); return (!m.jurusan || j.indexOf('Semua') >= 0 || j.indexOf(k.jurusan) >= 0) && (!m.tingkat || t.indexOf(k.tingkat) >= 0); }); };
        var m = modal({ judul: 'Penugasan mengajar · ' + u.nama, lebar: true, isi: '<div class="catatan">' + ikon('info') + '<span>Klik kelas untuk menandai mapel yang diampu. Guru hanya bisa mengisi nilai pada kombinasi mapel–kelas yang dipilih.</span></div><div class="input-ikon">' + ikon('search') + '<input class="input" id="cariTugas" placeholder="Cari mapel…"></div><div id="lsTugas" style="display:grid;gap:10px;max-height:52vh;overflow:auto"></div>',
          aksi: [{ label: 'Batal', kelas: 'hantu' }, { label: ikon('save', 'k') + ' Simpan penugasan', kelas: 'utama', klik: function (mm) { var items = Object.keys(punya).map(function (k) { var p = k.split('|'); return { mapel: p[0], kelas: p[1] }; }); return T('penugasan.simpan', { guru: u.id, items: items }, { sesudah: [['kurikulum.data', {}]] }).then(function (r) { mm.tutup(); toast(r.pesan); segarBoot(); Router.muatUlang(); }); } }] });
        var gambarT = function () {
          var qq = ($('#cariTugas', m.el).value || '').toLowerCase();
          $('#lsTugas', m.el).innerHTML = d.mapel.filter(function (mp) { return !qq || (mp.nama + mp.kode).toLowerCase().indexOf(qq) >= 0; }).map(function (mp) {
            var kl = berlaku(mp), n = kl.filter(function (k) { return punya[mp.kode + '|' + k.nama]; }).length;
            return '<div class="item-progres" style="' + (n ? 'border-color:#C7D7FE;background:var(--biru-50)' : '') + '"><div class="atas"><div><b>' + esc(mp.nama) + '</b><small>' + esc(mp.kode) + (raportMapel(mp) ? ' · ' + raportMapel(mp) + ' saja' : '') + ' · ' + n + ' kelas dipilih</small></div></div><div class="baris" style="gap:6px">' + (kl.map(function (k) { return '<button type="button" class="chip-pilih' + (punya[mp.kode + '|' + k.nama] ? ' aktif' : '') + '" data-mk="' + esc(mp.kode + '|' + k.nama) + '">' + esc(k.nama) + '</button>'; }).join('') || '<small class="redup">Tidak ada kelas yang cocok dengan jurusan/tingkat mapel ini.</small>') + '</div></div>';
          }).join('');
        };
        gambarT(); $('#cariTugas', m.el).oninput = gambarT;
        m.el.addEventListener('click', function (e) { var c = e.target.closest('[data-mk]'); if (!c) return; var k = c.dataset.mk; if (punya[k]) delete punya[k]; else punya[k] = 1; c.classList.toggle('aktif'); });
      };
      ctx.aksi('tab', function (e, t) { st.tab = t.dataset.t; Router.ke('kurikulum', { tab: t.dataset.t }, true); });
      ctx.on('input', '#cariK', debounce(function () { st['cari_' + tab] = $('#cariK', ctx.el).value; gambar[tab](); }, 80));
      ctx.on('change', '#fJur', function (e, t) { st.fJur = t.value; gambar.mapel(); });
      ctx.on('change', '#fTkt', function (e, t) { st.fTkt = t.value; gambar.mapel(); });
      ctx.on('change', '#fRap', function (e, t) { st.fRap = t.value; gambar.mapel(); });
      ctx.aksi('formatSts', function (e, t) { t.classList.add('memuat'); FormatSts.buka().then(function () { t.classList.remove('memuat'); }, function (er) { t.classList.remove('memuat'); galatToast(er); }); });
      ctx.aksi('impor', function () { Impor.buka(tab === 'pengguna' ? 'pengguna' : 'mapel', function () { Router.muatUlang(); }); });
      ctx.aksi('tambah', function () { ({ mapel: formMapel, kelas: formKelas, pengguna: formPengguna })[tab](); });
      var cariId = function (id) { return (tab === 'mapel' ? d.mapel : tab === 'kelas' ? d.kelas : d.pengguna).filter(function (x) { return x.id === id; })[0]; };
      ctx.aksi('ubah', function (e, t) { ({ mapel: formMapel, kelas: formKelas, pengguna: formPengguna })[tab](cariId(t.dataset.id)); });
      ctx.aksi('tugas', function (e, t) { formTugas(cariId(t.dataset.id)); });
      ctx.aksi('hapus', function (e, t) {
        var x = cariId(t.dataset.id), nm = x.nama, aksi = tab + '.hapus';
        var pesan = { mapel: 'Mapel <b>' + esc(nm) + '</b> dan penugasannya akan dihapus. Nilai lama tetap tersimpan di sheet.', kelas: 'Kelas <b>' + esc(nm) + '</b> akan dihapus (hanya bila tidak ada siswa aktif).', pengguna: 'Akun <b>' + esc(nm) + '</b>, password, dan penugasannya akan dihapus.' }[tab];
        konfirmasi('Hapus ' + (tab === 'pengguna' ? 'pengguna' : tab) + '?', pesan, 'Hapus', 'Batal', true).then(function (ok) { if (ok) T(aksi, { id: x.id }, { sesudah: [['kurikulum.data', {}]] }).then(function (r) { toast(r.pesan); segarBoot(); Router.muatUlang(); }).catch(galatToast); });
      });
    });
  }
});

/* ---------- PENGATURAN */
function logoKeJpeg(berkas, pudar, maksPx) {
  return new Promise(function (ok, gagal) {
    var fr = new FileReader(); fr.onerror = gagal;
    fr.onload = function () { var img = new Image(); img.onerror = function () { gagal(new Error('Gambar tidak bisa dibaca.')); }; img.onload = function () {
      var s = Math.min(1, (maksPx || (pudar ? 420 : 220)) / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); if (pudar) g.globalAlpha = 0.16; g.drawImage(img, 0, 0, c.width, c.height);
      var q = 0.9, u = c.toDataURL('image/jpeg', q); while (u.length > 46000 && q > 0.3) { q -= 0.1; u = c.toDataURL('image/jpeg', q); } ok(u);
    }; img.src = fr.result; };
    fr.readAsDataURL(berkas);
  });
}
Router.daftar('pengaturan', {
  judul: 'Pengaturan', kerangka: 'tabel',
  muat: function () { return [['pengaturan.ambil', {}]]; },
  render: function (ctx) {
    var st = ctx.st, tab = ctx.q.tab || st.tab || 'umum'; st.tab = tab;
    return Q('pengaturan.ambil', {}).then(function (d) {
      if (ctx.basi()) return;
      var s = d.set, TABS = [['umum', 'Umum', 'settings'], ['raport', 'Raport', 'description'], ['agenda', 'Agenda', 'calendar_month']];
      if (!TABS.some(function (t) { return t[0] === tab; })) tab = st.tab = 'umum';
      var kepala = judulHal('Pengaturan Sistem', 'Kelola tahun pelajaran aktif, profil sekolah, format raport, dan kunci input nilai.', '<span class="pil">' + ikon('shield_person', 'k') + ' Mode Administrator</span>') +
        '<div class="tab-garis" role="tablist">' + TABS.map(function (t) { return '<button role="tab" data-aksi="tab" data-t="' + t[0] + '" class="' + (tab === t[0] ? 'aktif' : '') + '">' + ikon(t[2], 'k') + ' ' + t[1] + '</button>'; }).join('') + '</div>';
      ctx.aksi('tab', function (e, t) { Router.cekPenjaga().then(function (ok) { if (ok) { st.tab = t.dataset.t; Router.ke('pengaturan', { tab: t.dataset.t }, true); } }); });
      var kartuLebar = function () { return kartu.apply(null, arguments).replace('<div class="kartu">', '<div class="kartu" style="grid-column:1/-1">'); };
      var kartu = function (ik, w, judul, sub, isi, kanan) { return '<div class="kartu"><div class="kartu-kepala"><div class="baris" style="flex-wrap:nowrap;align-items:flex-start;gap:14px"><span class="ik-wadah ' + w + '" style="width:46px;height:46px;border-radius:12px;display:grid;place-items:center;flex-shrink:0">' + ikon(ik) + '</span><div><h3>' + judul + '</h3><p>' + sub + '</p></div></div>' + (kanan || '') + '</div>' + isi + '</div>'; };
      var bilahSimpan = '<div class="bilah-aksi"><div class="info">' + ikon('history', 'k') + ' <span>Perubahan berlaku untuk semua pengguna setelah disimpan.</span></div><button class="btn utama besar" data-aksi="simpan">' + ikon('save', 'k') + ' Simpan<span class="sembunyi-hp">&nbsp;Pengaturan</span></button></div>';
      var simpanSet = function (btn, ekstra) {
        var f = bacaForm(ctx.el), ubah = {};
        Object.keys(f).forEach(function (k) { if (/^[A-Z_]+$/.test(k) && String(f[k]) !== String(s[k] === undefined ? '' : s[k])) ubah[k] = f[k]; });
        if (f.TAMPIL_PERINGKAT !== undefined) { var v2 = f.TAMPIL_PERINGKAT ? 'on' : 'off'; if (v2 !== s.TAMPIL_PERINGKAT) ubah.TAMPIL_PERINGKAT = v2; else delete ubah.TAMPIL_PERINGKAT; }
        Object.assign(ubah, ekstra || {});
        var kunci = {}, kunciSts = {}, adaK = false, cariK = function (n) { return d.kelas.filter(function (x) { return x.nama === n; })[0]; };
        $$('[data-kunci]', ctx.el).forEach(function (c) { var k = cariK(c.dataset.kunci); if (k && !!k.kunci !== c.checked) { kunci[c.dataset.kunci] = c.checked; adaK = true; } });
        $$('[data-kunci-sts]', ctx.el).forEach(function (c) { var k = cariK(c.dataset.kunciSts); if (k && !c.disabled && !!k.kunciSts !== c.checked) { kunciSts[c.dataset.kunciSts] = c.checked; adaK = true; } });
        if (!Object.keys(ubah).length && !adaK) { toast('Tidak ada perubahan.', 'info'); return; }
        btn.classList.add('memuat');
        var p = Object.keys(ubah).length ? T('pengaturan.simpan', { data: ubah }) : Promise.resolve({ pesan: '' });
        p.then(function (r) { return adaK ? T('kelas.kunci', { kunci: kunci, kunciSts: kunciSts }).then(function (r2) { return { pesan: (r.pesan ? r.pesan + ' ' : '') + r2.pesan }; }) : r; })
          .then(function (r) { Router.penjaga = null; toast(r.pesan); return segarBoot(); }).then(function () { Router.muatUlang(); }, function (er) { btn.classList.remove('memuat'); if (er.fields) tampilGalat(ctx.el, er.fields); galatToast(er); });
      };
      if (tab === 'umum') {
        ctx.el.innerHTML = kepala + '<div class="grid g2">' +
          kartu('calendar_month', 'w-biru', 'Tahun Pelajaran & Semester Aktif', 'Tentukan periode akademik yang berjalan saat ini', '<div class="grid g2">' + bidang({ nama: 'TAHUN_AKTIF', label: 'Tahun Pelajaran', jenis: 'select', opsi: Pilih.opsi(d.tahunDaftar || [s.TAHUN_AKTIF], s.TAHUN_AKTIF), bantu: '<a href="javascript:void 0" data-aksi="tambahTahun">+ Tambah tahun pelajaran baru</a>' }) + bidang({ nama: 'SEMESTER_AKTIF', label: 'Semester', jenis: 'select', opsi: Pilih.opsi(['Ganjil', 'Genap'], s.SEMESTER_AKTIF) }) + '</div><hr class="garis-pemisah" style="margin:18px 0"><div class="catatan">' + ikon('info') + '<span>Perubahan periode memengaruhi tampilan bawaan Input Nilai dan Cetak Raport. Untuk naik kelas otomatis, gunakan <a href="#/pengaturan?tab=sistem">Mulai tahun pelajaran baru</a>.</span></div>' +
            '<div class="grid g2" style="margin-top:16px">' + bidang({ nama: 'BATAS_INPUT', label: 'Batas akhir input nilai', jenis: 'date', nilai: s.BATAS_INPUT }) + bidang({ nama: 'KKM', label: 'KKM / KKTP umum', nilai: s.KKM, atribut: 'inputmode="numeric"' }) + '</div>' +
            '<div class="catatan" style="margin-top:16px">' + ikon('percent') + '<span>Bobot nilai (Tugas, UH, STS, SAS) diatur oleh masing-masing guru mapel di menu <b>SAS / UAS › Input Nilai</b>, tombol <b>Atur Bobot</b>.</span></div>') +
          kartu('account_balance', 'w-biru', 'Data Sekolah', 'Identitas resmi yang dicetak pada kop dan tanda tangan raport', '<div class="grid g2">' + bidang({ nama: 'NAMA_YAYASAN', label: 'Nama Yayasan', nilai: s.NAMA_YAYASAN, lebar: '1 / -1' }) + bidang({ nama: 'NAMA_SEKOLAH', label: 'Nama Sekolah', nilai: s.NAMA_SEKOLAH, lebar: '1 / -1' }) + bidang({ nama: 'NAMA_SINGKAT', label: 'Nama singkat (aplikasi)', nilai: s.NAMA_SINGKAT }) + bidang({ nama: 'NPSN', label: 'NPSN', nilai: s.NPSN }) + bidang({ nama: 'ALAMAT', label: 'Alamat', nilai: s.ALAMAT, lebar: '1 / -1' }) + bidang({ nama: 'TELP', label: 'Telepon', nilai: s.TELP }) + bidang({ nama: 'WEBSITE', label: 'Email (tampil di kop raport)', nilai: s.WEBSITE }) + bidang({ nama: 'KEPSEK', label: 'Nama Kepala Sekolah', nilai: s.KEPSEK }) + bidang({ nama: 'NIP_KEPSEK', label: 'NIP', nilai: s.NIP_KEPSEK }) + '</div>') +
          kartu('lock', 'w-biru', 'Kunci Nilai per Kelas', 'Kunci input nilai STS dan SAS secara terpisah. Bagian yang dikunci tidak bisa diubah guru mapel.', d.kelas.length ? '<div class="kunci-grid">' + d.kelas.map(function (k) {
            var tanpaSts = k.adaSts === false;
            return '<div class="item-progres kunci-kelas"><b title="' + esc(k.nama) + '">' + esc(k.nama) + '</b><div class="kunci-saklar">' +
              '<label' + (tanpaSts ? ' class="mati" title="Kelas XII tidak memiliki STS di semester Genap"' : '') + '><small>STS</small><span class="saklar"><input type="checkbox" data-kunci-sts="' + esc(k.nama) + '"' + (k.kunciSts ? ' checked' : '') + (tanpaSts ? ' disabled' : '') + ' aria-label="Kunci nilai STS ' + esc(k.nama) + '"><span></span></span></label>' +
              '<label><small>SAS</small><span class="saklar"><input type="checkbox" data-kunci="' + esc(k.nama) + '"' + (k.kunci ? ' checked' : '') + ' aria-label="Kunci nilai SAS ' + esc(k.nama) + '"><span></span></span></label></div></div>';
          }).join('') + '</div><div class="kunci-tombol">' + [['sts', 'STS'], ['sas', 'SAS']].map(function (j) { return '<button class="btn kecil" data-aksi="kunciSemua" data-j="' + j[0] + '" data-v="1">' + ikon('lock', 'k') + ' Kunci semua ' + j[1] + '</button><button class="btn kecil" data-aksi="kunciSemua" data-j="' + j[0] + '" data-v="0">' + ikon('lock_open', 'k') + ' Buka semua ' + j[1] + '</button>'; }).join('') + '</div>' : kosong('Belum ada kelas', '', 'school')) +
          '</div>' + bilahSimpan;
        ctx.aksi('tambahTahun', function () {
          var th = new Date().getFullYear(), m = modal({ judul: 'Tambah tahun pelajaran', isi: '<form class="grid" onsubmit="return false">' + bidang({ nama: 'tahun', label: 'Tahun pelajaran', wajib: true, atribut: 'placeholder="' + (th + 1) + '/' + (th + 2) + '" inputmode="numeric" maxlength="9"', bantu: 'Format 2027/2028. Tahun kedua harus tahun pertama + 1.' }) + '<label class="centang"><input type="checkbox" name="aktifkan"> Jadikan tahun aktif sekarang (semester kembali ke Ganjil)</label></form>',
            aksi: [{ label: 'Batal', kelas: 'hantu' }, { label: ikon('save', 'k') + ' Tambah', kelas: 'utama', klik: function (mm) { var f = bacaForm(mm.el); return simpanForm(mm.el, function () { return T('tahun.tambah', { tahun: f.tahun, aktifkan: f.aktifkan }, { sesudah: [['pengaturan.ambil', {}]] }).then(function (r) { mm.tutup(); Router.penjaga = null; toast(r.pesan); return segarBoot(); }).then(function () { Router.muatUlang(); }); }); } }] });
        });
        ctx.aksi('kunciSemua', function (e, t) { $$(t.dataset.j === 'sts' ? '[data-kunci-sts]' : '[data-kunci]', ctx.el).forEach(function (c) { if (!c.disabled) c.checked = t.dataset.v === '1'; }); });
        ctx.aksi('simpan', function (e, b) { simpanSet(b); });
      } else if (tab === 'raport') {
        var logo = { LOGO_KIRI: s.LOGO_KIRI, LOGO_KANAN: s.LOGO_KANAN, WATERMARK: s.WATERMARK, LOGO_SAMPUL: s.LOGO_SAMPUL };
        var kotakLogo = function (k, label) { return '<div class="bidang"><span class="lbl">' + label + '</span><div class="baris" style="flex-wrap:nowrap"><div style="width:72px;height:72px;border:1px dashed var(--garis-2);border-radius:12px;display:grid;place-items:center;overflow:hidden;background:#fff" id="pv_' + k + '">' + (logo[k] ? '<img src="' + logo[k] + '" style="width:100%;height:100%;object-fit:contain" alt="">' : '<small class="redup">Kosong</small>') + '</div><div style="display:grid;gap:6px"><label class="btn kecil">' + ikon('upload', 'k') + ' Pilih gambar<input type="file" accept="image/*" data-logo="' + k + '" hidden></label><button class="btn kecil hantu" data-aksi="hapusLogo" data-k="' + k + '">Hapus</button></div></div><small>PNG/JPG apa saja, otomatis diperkecil.</small></div>'; };
        ctx.el.innerHTML = kepala + '<div class="grid g2">' +
          kartu('description', 'w-biru', 'Kop & Judul Raport', 'Tampil di bagian atas setiap raport (Excel & PDF)', '<div class="grid g2">' + kotakLogo('LOGO_KIRI', 'Logo kiri (yayasan)') + kotakLogo('LOGO_KANAN', 'Logo kanan (sekolah)') + bidang({ nama: 'JUDUL_RAPORT', label: 'Judul', nilai: s.JUDUL_RAPORT }) + bidang({ nama: 'SUBJUDUL_RAPORT', label: 'Subjudul', nilai: s.SUBJUDUL_RAPORT }) + '<div class="bidang" style="grid-column:1/-1"><span class="lbl">Watermark raport (latar tengah halaman)</span><div class="baris" style="flex-wrap:nowrap"><div style="width:72px;height:72px;border:1px dashed var(--garis-2);border-radius:12px;display:grid;place-items:center;overflow:hidden;background:#fff" id="pv_WATERMARK">' + (logo.WATERMARK ? '<img src="' + logo.WATERMARK + '" style="width:100%;height:100%;object-fit:contain" alt="">' : '<small class="redup">Kosong</small>') + '</div><div style="display:grid;gap:6px"><label class="btn kecil">' + ikon('upload', 'k') + ' Upload watermark<input type="file" accept="image/*" data-logo="WATERMARK" hidden></label><button class="btn kecil hantu" data-aksi="hapusLogo" data-k="WATERMARK">Hapus</button></div></div><small>Gambar otomatis dibuat transparan (pudar) dan dicetak di tengah setiap halaman raport. Tampil di pratinjau dan PDF.</small></div>' + bidang({ nama: 'KERTAS', label: 'Ukuran kertas PDF', jenis: 'select', opsi: Pilih.opsi([{ v: 'LEGAL', l: 'Legal (216 × 356 mm), sama dengan contoh raport' }, { v: 'F4', l: 'F4 / Folio (215 × 330 mm)' }, { v: 'A4', l: 'A4 (210 × 297 mm)' }], s.KERTAS) }) + '</div>') +
          kartu('history', 'w-hijau', 'Tanda Tangan & Kehadiran', 'Tempat, tanggal, dan hari efektif', '<div class="grid g2">' + bidang({ nama: 'KOTA_TTD', label: 'Tempat (kota) tanda tangan', nilai: s.KOTA_TTD }) + bidang({ nama: 'TGL_RAPORT', label: 'Tanggal raport', jenis: 'date', nilai: s.TGL_RAPORT, bantu: 'Kosongkan = tanggal cetak.' }) + bidang({ nama: 'HARI_EFEKTIF', label: 'Hari efektif semester', nilai: s.HARI_EFEKTIF, atribut: 'inputmode="numeric"' }) +
            '<label class="item-progres" style="display:flex;justify-content:space-between;align-items:center;grid-template-columns:none;align-self:end"><span><b>Cetak peringkat di raport</b><small>Baris "Peringkat ke- dari … siswa"</small></span><span class="saklar"><input type="checkbox" name="TAMPIL_PERINGKAT"' + (s.TAMPIL_PERINGKAT === 'on' ? ' checked' : '') + '><span></span></span></label></div>') +
          kartu('sports_soccer', 'w-oranye', 'Daftar Pilihan', 'Ekstrakurikuler dan jurusan', '<div class="grid" style="gap:14px">' + bidang({ nama: 'EKSKUL_DAFTAR', label: 'Ekstrakurikuler (pisahkan dengan koma)', nilai: s.EKSKUL_DAFTAR, jenis: 'textarea', atribut: 'rows="3" style="min-height:80px"' }) + bidang({ nama: 'JURUSAN_DAFTAR', label: 'Jurusan: KODE=Nama Konsentrasi Keahlian; …', nilai: s.JURUSAN_DAFTAR, jenis: 'textarea', atribut: 'rows="3" style="min-height:80px"', bantu: 'Nama panjang dicetak di raport.' }) + '</div>') +
          kartuLebar('print', 'w-hijau', 'Raport STS / UTS', 'Dicetak di menu STS / UTS > Cetak Raport. Nama sekolah diambil dari Data Sekolah; program dan konsentrasi keahlian dari Keahlian per jurusan di bawah.', '<div class="grid g3">' +
            bidang({ nama: 'STS_JUDUL', label: 'Judul baris 1', nilai: s.STS_JUDUL }) + bidang({ nama: 'STS_SUBJUDUL', label: 'Judul baris 2 (semester ditambahkan otomatis)', nilai: s.STS_SUBJUDUL, lebar: 'span 2' }) +
            bidang({ nama: 'STS_ALAMAT', label: 'Baris alamat di kop raport STS', nilai: s.STS_ALAMAT, lebar: '1 / -1' }) +
            bidang({ nama: 'TGL_RAPORT_STS', label: 'Tanggal raport STS', jenis: 'date', nilai: s.TGL_RAPORT_STS, bantu: 'Kosongkan = tanggal cetak.' }) + bidang({ nama: 'HARI_EFEKTIF_STS', label: 'Hari efektif sampai STS', nilai: s.HARI_EFEKTIF_STS, atribut: 'inputmode="numeric"' }) +
            bidang({ nama: 'STS_KERTAS', label: 'Ukuran kertas raport STS', jenis: 'select', opsi: Pilih.opsi([{ v: 'A4', l: 'A4 (210 × 297 mm)' }, { v: 'F4', l: 'F4 (215 × 330 mm)' }, { v: 'LEGAL', l: 'Legal (216 × 356 mm)' }], s.STS_KERTAS || 'A4') }) + '</div>' +
            '<div class="catatan" style="margin-top:14px">' + ikon('info') + '<span>Kelas X mencetak "PROGRAM KEAHLIAN …", kelas XI dan XII mencetak "KONSENTRASI KEAHLIAN …". Kelas XII hanya memiliki raport STS di semester Ganjil.</span></div>') +
          kartuLebar('description', 'w-biru', 'Sampul Raport (F4)', 'Dicetak di menu SAS / UAS > Cetak Cover, ukuran F4 (215 × 330 mm).', '<div class="grid g2">' + kotakLogo('LOGO_SAMPUL', 'Logo sampul (tengah atas)').replace('PNG/JPG apa saja, otomatis diperkecil.', 'Terpisah dari logo kop raport. Bila kosong, sampul memakai Logo kiri (yayasan).').replace('<div class="bidang">', '<div class="bidang" style="grid-column:1/-1">') + bidang({ nama: 'SAMPUL_SEKOLAH', label: 'Nama sekolah di sampul', nilai: s.SAMPUL_SEKOLAH }) + bidang({ nama: 'SAMPUL_NPSN', label: 'NPSN di sampul', nilai: s.SAMPUL_NPSN, atribut: 'inputmode="numeric"' }) +
            bidang({ nama: 'SAMPUL_ALAMAT', label: 'Alamat sekolah (satu baris per Enter)', nilai: s.SAMPUL_ALAMAT, jenis: 'textarea', lebar: '1 / -1', atribut: 'rows="3" style="min-height:80px"' }) + bidang({ nama: 'SAMPUL_KEMENTERIAN', label: 'Teks kementerian di bagian bawah', nilai: s.SAMPUL_KEMENTERIAN, jenis: 'textarea', lebar: '1 / -1', atribut: 'rows="2" style="min-height:64px"' }) + '</div>' +
            '<hr class="garis-pemisah" style="margin:18px 0"><b style="font-size:14px">Keahlian per jurusan</b><p class="redup" style="font-size:12.5px;margin:2px 0 12px">Tampil di tabel Identitas Peserta Didik pada sampul.</p><div class="grid" style="gap:14px">' +
            (d.keahlian || []).map(function (k) { var f = function (n, l) { return '<div class="bidang"><label class="lbl">' + l + '</label><input class="input" data-kh="' + esc(k.kode) + '" data-f="' + n + '" maxlength="120" value="' + esc(k[n]) + '"></div>'; }; return '<div class="item-progres" style="gap:10px"><b>' + esc(k.kode) + ' · ' + esc(k.nama) + '</b><div class="grid g3" style="gap:10px">' + f('bidang', 'Bidang Keahlian') + f('program', 'Program Keahlian') + f('konsentrasi', 'Konsentrasi Keahlian') + '</div></div>'; }).join('') + '</div>') +
          '</div>' + bilahSimpan;
        ctx.on('input', '[data-kh]', function () { Router.penjaga = function () { return 'Pengaturan belum disimpan. Tinggalkan?'; }; });
        ctx.on('change', '[data-logo]', function (e, t) { var f = t.files[0]; if (!f) return; logoKeJpeg(f, t.dataset.logo === 'WATERMARK', t.dataset.logo === 'LOGO_SAMPUL' ? 420 : 0).then(function (u) { logo[t.dataset.logo] = u; $('#pv_' + t.dataset.logo, ctx.el).innerHTML = '<img src="' + u + '" style="width:100%;height:100%;object-fit:contain" alt="">'; Router.penjaga = function () { return 'Logo belum disimpan. Tinggalkan?'; }; }, galatToast); });
        ctx.aksi('hapusLogo', function (e, t) { logo[t.dataset.k] = ''; $('#pv_' + t.dataset.k, ctx.el).innerHTML = '<small class="redup">Kosong</small>'; });
        ctx.aksi('simpan', function (e, b) {
          var ek = {}; ['LOGO_KIRI', 'LOGO_KANAN', 'WATERMARK', 'LOGO_SAMPUL'].forEach(function (k) { if (logo[k] !== s[k]) ek[k] = logo[k]; });
          var kh = {}, ubahKh = false; (d.keahlian || []).forEach(function (k) { var o = {}; ['bidang', 'program', 'konsentrasi'].forEach(function (n) { var i = $('[data-kh="' + k.kode + '"][data-f="' + n + '"]', ctx.el); o[n] = i ? i.value.trim() : k[n]; if (o[n] !== k[n]) ubahKh = true; }); kh[k.kode] = o; });
          if (ubahKh) ek.SAMPUL_KEAHLIAN = JSON.stringify(kh);
          simpanSet(b, ek);
        });
      } else if (tab === 'agenda') {
        ctx.el.innerHTML = kepala + kartu('calendar_month', 'w-biru', 'Agenda Sekolah', 'Tampil di kalender dan panel "Agenda Hari Ini" pada dashboard', '<div class="tabel-wadah"><table class="data kartu-hp" data-utama="Kegiatan"><thead><tr><th>Tanggal</th><th>Jam</th><th>Kegiatan</th><th>Tempat</th><th>Untuk</th><th class="kanan">Aksi</th></tr></thead><tbody>' +
          (d.agenda.length ? d.agenda.map(function (a) { return '<tr><td>' + esc(fmt.tgl(a.tanggal)) + '</td><td class="redup">' + esc(a.jam || '–') + '</td><td><b style="font-weight:600">' + esc(a.judul) + '</b></td><td class="redup">' + esc(a.tempat || '–') + '</td><td>' + String(a.untuk || 'semua').split(',').map(function (u) { return '<span class="lencana abu">' + esc(u) + '</span>'; }).join(' ') + '</td><td class="kanan"><button class="btn-ikon" data-aksi="ubahAg" data-id="' + esc(a.id) + '" aria-label="Ubah">' + ikon('edit', 'k') + '</button><button class="btn-ikon hapus" data-aksi="hapusAg" data-id="' + esc(a.id) + '" aria-label="Hapus">' + ikon('delete', 'k') + '</button></td></tr>'; }).join('') : '<tr><td colspan="6">' + kosong('Belum ada agenda', 'Contoh: rapat pleno, batas input nilai, pembagian raport.', 'calendar_month') + '</td></tr>') + '</tbody></table></div>', '<button class="btn utama" data-aksi="tambahAg">' + ikon('add', 'k') + ' Tambah Agenda</button>');
        var formAg = function (a) {
          a = a || { untuk: 'semua' }; var u = String(a.untuk).split(',');
          modal({ judul: a.id ? 'Ubah agenda' : 'Tambah agenda', isi: '<form class="grid g2" onsubmit="return false">' + bidang({ nama: 'judul', label: 'Kegiatan', nilai: a.judul, wajib: true, lebar: '1 / -1' }) + bidang({ nama: 'tanggal', label: 'Tanggal', jenis: 'date', nilai: a.tanggal, wajib: true }) + bidang({ nama: 'jam', label: 'Jam', jenis: 'time', nilai: a.jam }) + bidang({ nama: 'tempat', label: 'Tempat', nilai: a.tempat, lebar: '1 / -1' }) +
            '<div class="bidang" style="grid-column:1/-1"><span class="lbl">Tampil untuk</span><div class="baris" style="gap:14px">' + [['semua', 'Semua'], ['guru', 'Guru'], ['wali', 'Wali kelas'], ['admin', 'Admin']].map(function (o) { return '<label class="centang"><input type="checkbox" name="untuk" data-grup="1" value="' + o[0] + '"' + (u.indexOf(o[0]) >= 0 ? ' checked' : '') + '> ' + o[1] + '</label>'; }).join('') + '</div></div></form>',
            aksi: [{ label: 'Batal', kelas: 'hantu' }, { label: ikon('save', 'k') + ' Simpan', kelas: 'utama', klik: function (mm) { var f = bacaForm(mm.el); f.untuk = f.untuk.join(','); return simpanForm(mm.el, function () { return T('agenda.simpan', { id: a.id || '', data: f }, { sesudah: [['pengaturan.ambil', {}]] }).then(function (r) { mm.tutup(); toast(r.pesan); Router.muatUlang(); }); }); } }] });
        };
        ctx.aksi('tambahAg', function () { formAg(); });
        ctx.aksi('ubahAg', function (e, t) { formAg(d.agenda.filter(function (a) { return a.id === t.dataset.id; })[0]); });
        ctx.aksi('hapusAg', function (e, t) { konfirmasi('Hapus agenda?', 'Agenda akan dihapus dari kalender.', 'Hapus', 'Batal', true).then(function (ok) { if (ok) T('agenda.hapus', { id: t.dataset.id }, { sesudah: [['pengaturan.ambil', {}]] }).then(function (r) { toast(r.pesan); Router.muatUlang(); }).catch(galatToast); }); });
      }
      ctx.on('input', '[name]', function () { if (tab === 'umum' || tab === 'raport') Router.penjaga = function () { return 'Pengaturan belum disimpan. Tinggalkan?'; }; });
    });
  }
});
