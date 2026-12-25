/* =====================================================================
   hal-umum.js · Layar masuk & Dashboard (Guru Mapel / Wali Kelas / Admin)
   ===================================================================== */
var Masuk = {
  cfg: function () { try { return JSON.parse(localStorage.getItem('er_cfg') || '{}'); } catch (e) { return {}; } },
  tampil: function () {
    var c = this.cfg();
    isiBody('<div id="muat"></div><div class="layar-masuk">' + Tema.tombol('tombol-ikon tema-mengambang') + '<form class="kartu-masuk" id="fMasuk" novalidate>' +
      '<div class="logo-besar">' + ikon('school', 'b') + '</div><div><h1>E-Raport</h1></div><div class="sub" id="mSekolah">' + esc(c.namaSekolah || 'SMK Media Informatika Dasana Indah') + '</div>' +
      '<div class="desk">Masuk menggunakan username dan password akun sekolah Anda untuk mengakses sistem penilaian akademik.</div>' +
      '<div class="bidang" data-bidang="username"><label for="inUser">Username atau email</label><div class="input-ikon">' + ikon('person') + '<input class="input" id="inUser" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="mis. budi.santoso" required></div></div>' +
      '<div class="bidang" data-bidang="password"><label for="inPass">Password</label><div class="input-ikon">' + ikon('key') + '<input class="input" id="inPass" name="password" type="password" autocomplete="current-password" placeholder="••••••••" required style="padding-right:46px"><button type="button" class="btn-ikon lihat" id="btnLihat" aria-label="Tampilkan password">' + ikon('visibility') + '</button></div></div>' +
      '<label class="centang"><input type="checkbox" name="ingat" id="inIngat"> Ingat saya di perangkat ini</label>' +
      '<div class="catatan merah" id="mGalat" hidden role="alert">' + ikon('error') + '<span></span></div>' +
      '<button class="btn utama besar" id="btnMasuk" type="submit">' + ikon('login') + ' Masuk</button>' +
      '<div id="gWadah" hidden><div class="pemisah-atau">atau</div><div id="gTombol" style="display:flex;justify-content:center;margin-top:12px"></div></div>' +
      (DEMO ? '<div class="catatan" style="display:block"><b>Mode demo</b> · ' + (CFG.USE_MOCK || /demo=1/.test(location.search) ? 'data contoh fiktif di browser ini.' : '<code>js/config.js</code> belum berisi URL server, jadi aplikasi memakai data contoh fiktif di browser ini.') + ' Pilih akun:<div class="akun-demo" style="margin-top:10px">' +
        [['admin.kurikulum', 'Admin Kurikulum', 'Administrator'], ['budi.santoso', 'Budi Santoso, S.Kom.', 'Guru Mapel & Wali X AKL 1'], ['siti.aminah', 'Siti Aminah, S.Pd.', 'Guru Mapel & Wali X DKV 1'], ['ratna.sari', 'Ratna Sari, S.T.', 'Guru Mapel & Wali XII AKL 1']].map(function (a) {
          return '<button type="button" class="btn kecil" data-demo="' + a[0] + '" style="justify-content:flex-start;height:auto;padding:8px 12px"><span class="avatar k">' + inisial(a[1]) + '</span><span style="text-align:left"><b style="display:block">' + esc(a[1]) + '</b><small style="font-weight:500;color:var(--teks-2)">' + esc(a[2]) + '</small></span></button>'; }).join('') +
        '</div><small style="display:block;margin-top:8px">Password semua akun demo: <b>demo12345</b></small></div>' : '') +
      '<div class="kaki" id="mKaki">Tahun Ajaran ' + esc(c.tahun || '2026/2027') + ' • Portal Guru &amp; Wali Kelas</div></form></div><div id="toast" aria-live="polite"></div>');
    var f = $('#fMasuk'), btn = $('#btnMasuk');
    $('#btnLihat').onclick = function () { var p = $('#inPass'); p.type = p.type === 'password' ? 'text' : 'password'; this.innerHTML = ikon(p.type === 'password' ? 'visibility' : 'visibility_off'); };
    var galat = function (m) { var g = $('#mGalat'); g.hidden = !m; $('span', g).textContent = m || ''; };
    var kirim = function (u, p) {
      galat(''); btn.classList.add('memuat');
      Sesi.masuk(u, p, $('#inIngat').checked).then(function () { mulaiApp(); }, function (er) { btn.classList.remove('memuat'); galat(er.message); $('#inPass').select(); });
    };
    f.onsubmit = function (e) {
      e.preventDefault();
      var u = $('#inUser').value.trim(), p = $('#inPass').value;
      tampilGalat(f, !u || !p ? Object.assign(!u ? { username: 'Wajib diisi' } : {}, !p ? { password: 'Wajib diisi' } : {}) : {});
      if (!u) return $('#inUser').focus(); if (!p) return $('#inPass').focus();
      kirim(u, p);
    };
    $$('[data-demo]').forEach(function (b) { b.onclick = function () { $('#inUser').value = b.dataset.demo; $('#inPass').value = 'demo12345'; kirim(b.dataset.demo, 'demo12345'); }; });
    if (!DALAM_BINGKAI) setTimeout(function () { $('#inUser').focus(); }, 30);
    API.hangatkan('masuk');                                  // bangunkan GAS selagi pengguna mengetik
    API.panggil('auth.config', {}, { diam: true }).then(function (d) {
      try { localStorage.setItem('er_cfg', JSON.stringify(d)); } catch (e) { }
      $('#mSekolah').textContent = d.namaSekolah; $('#mKaki').innerHTML = 'Tahun Ajaran ' + esc(d.tahun) + ' · Semester ' + esc(d.semester) + ' • Portal Guru &amp; Wali Kelas';
      if (d.googleClientId) Masuk.google(d.googleClientId);
    }).catch(function (er) { if (!DEMO) galat(er.code === 'JARINGAN' ? er.message : ''); });
  },
  google: function (cid) {
    var pasang = function () {
      if (!window.google || !google.accounts) return;
      google.accounts.id.initialize({ client_id: cid, callback: function (r) {
        $('#btnMasuk').classList.add('memuat');
        Sesi.masukGoogle(r.credential).then(function () { mulaiApp(); }, function (er) { $('#btnMasuk').classList.remove('memuat'); var g = $('#mGalat'); g.hidden = false; $('span', g).textContent = er.message; });
      } });
      google.accounts.id.renderButton($('#gTombol'), { theme: 'outline', size: 'large', width: 320, text: 'signin_with', locale: 'id', shape: 'pill' });
      $('#gWadah').hidden = false;
    };
    if (window.google && google.accounts) return pasang();
    var s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = pasang; document.head.appendChild(s);
  }
};

/* =====================================================================
   DASHBOARD
   ===================================================================== */
var ILUSTRASI = '<svg class="ilustrasi" viewBox="0 0 132 120" aria-hidden="true"><rect x="8" y="14" width="116" height="96" rx="16" fill="#DCE8FF"/><rect x="24" y="26" width="62" height="78" rx="8" fill="#fff"/><rect x="32" y="38" width="34" height="5" rx="2.5" fill="#2563EB"/><rect x="32" y="50" width="44" height="4" rx="2" fill="#CBD5E1"/><rect x="32" y="59" width="40" height="4" rx="2" fill="#CBD5E1"/><rect x="32" y="68" width="44" height="4" rx="2" fill="#CBD5E1"/><rect x="34" y="84" width="7" height="12" rx="2" fill="#93C5FD"/><rect x="45" y="78" width="7" height="18" rx="2" fill="#2563EB"/><rect x="56" y="81" width="7" height="15" rx="2" fill="#7C3AED"/><rect x="67" y="74" width="7" height="22" rx="2" fill="#10B981"/><circle cx="100" cy="44" r="18" fill="#fff"/><path d="M92 44l6 6 11-12" stroke="#10B981" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="104" cy="88" r="10" fill="#FEF3C7"/><path d="M104 82v6l4 3" stroke="#F59E0B" stroke-width="3" fill="none" stroke-linecap="round"/></svg>';
var Dash = {
  peranTersedia: function () { return ['guru', 'wali', 'admin'].filter(function (r) { return Sesi.punya(r); }); },
  peran: function (st, q) { var ada = this.peranTersedia(); var p = q.peran || st.peran; if (ada.indexOf(p) >= 0) return p; return Sesi.punya('admin') ? 'admin' : Sesi.punya('guru') ? 'guru' : 'wali'; },
  stat: function (o) {
    return '<div class="kartu stat"><div class="atas"><div><div class="label">' + esc(o.label) + '</div></div><div class="ik-wadah ' + o.w + '">' + ikon(o.ik) + '</div></div><div class="nilai" style="' + (o.warna ? 'color:' + o.warna : '') + '">' + o.nilai + '</div>' +
      '<div class="bawah"><span style="' + (o.warnaSub ? 'color:' + o.warnaSub + ';font-weight:600' : '') + '">' + o.sub + '</span>' + (o.mini ? Grafik.mini(o.mini, o.garis || '#2563EB') : '') + '</div></div>';
  },
  kalender: function (st, agenda) {
    var kini = new Date(), b = st.bulan !== undefined ? new Date(st.bulan) : new Date(kini.getFullYear(), kini.getMonth(), 1);
    var ada = {}; (agenda || []).forEach(function (a) { ada[a.tanggal] = (ada[a.tanggal] || []).concat(a.judul); });
    var mulai = new Date(b.getFullYear(), b.getMonth(), 1 - b.getDay()), h = '';
    ['MIN', 'SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB'].forEach(function (d) { h += '<div class="hari">' + d + '</div>'; });
    for (var i = 0; i < 42; i++) {
      var d = new Date(mulai.getFullYear(), mulai.getMonth(), mulai.getDate() + i), iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      if (i === 35 && d.getMonth() !== b.getMonth()) break;
      var kls = 'tgl' + (d.getMonth() !== b.getMonth() ? ' luar' : '') + (d.toDateString() === kini.toDateString() ? ' ini' : '') + (ada[iso] ? ' ada' : '');
      h += '<div class="' + kls + '"' + (ada[iso] ? ' title="' + esc(ada[iso].join(' · ')) + '"' : '') + '>' + d.getDate() + '</div>';
    }
    return '<div class="kartu kalender"><div class="kepala-kal"><h3 style="font-size:18px;font-weight:600">Kalender</h3><div class="baris" style="gap:4px"><button class="btn-ikon" data-aksi="bulan" data-arah="-1" aria-label="Bulan sebelumnya">' + ikon('chevron_left') + '</button><b style="min-width:92px;text-align:center">' +
      esc(b.toLocaleDateString('id-ID', { month: 'short', year: 'numeric' })) + '</b><button class="btn-ikon" data-aksi="bulan" data-arah="1" aria-label="Bulan berikutnya">' + ikon('chevron_right') + '</button></div></div><div class="grid-kal">' + h + '</div></div>';
  },
  agendaHtml: function (agenda) {
    var hari = new Date().toISOString().slice(0, 10), ini = agenda.filter(function (a) { return a.tanggal === hari; }), nanti = agenda.filter(function (a) { return a.tanggal > hari; }).slice(0, 3);
    var it = function (a, kini) { return '<div class="it' + (kini ? ' kini' : '') + '"><div class="jam"><span>' + esc(a.tanggal === hari ? (a.jam || 'Hari ini') : fmt.tgl(a.tanggal) + (a.jam ? ' · ' + a.jam : '')) + '</span>' + (kini ? '<span class="lencana" style="background:var(--biru);color:#fff">Hari ini</span>' : '') + '</div><b>' + esc(a.judul) + '</b><small>' + esc(a.tempat || '') + '</small></div>'; };
    return '<div class="kartu"><div class="kartu-kepala" style="margin-bottom:14px"><h3>' + (ini.length ? 'Agenda Hari Ini' : 'Agenda Mendatang') + '</h3>' + (Sesi.punya('admin') ? '<a href="#/pengaturan?tab=agenda" style="font-weight:600;font-size:13px">Kelola</a>' : '') + '</div><div class="agenda">' +
      (ini.length || nanti.length ? ini.map(function (a) { return it(a, true); }).join('') + (ini.length ? '' : nanti.map(function (a) { return it(a, false); }).join('')) : '<div class="redup" style="font-size:13px">Belum ada agenda. ' + (Sesi.punya('admin') ? 'Tambahkan di Pengaturan.' : '') + '</div>') + '</div></div>';
  },
  panelKanan: function (st, d) {
    var p = Pengingat.daftar();
    return '<div class="kolom panel-kanan">' + this.kalender(st, d.agenda) + this.agendaHtml(d.agenda || []) +
      '<div class="kartu"><div class="kartu-kepala" style="margin-bottom:14px"><h3>Pengingat</h3></div><div class="pengingat">' + (p.length ? p.map(Pengingat.html).join('') : '<div class="redup" style="font-size:13px">Tidak ada pengingat. Semua beres. ✓</div>') + '</div></div></div>';
  },
  tabPeran: function (aktif) {
    var ada = this.peranTersedia(); if (ada.length < 2) return '';
    return '<div class="segmen" role="tablist">' + ada.map(function (r) { return '<button role="tab" aria-selected="' + (r === aktif) + '" class="' + (r === aktif ? 'aktif' : '') + '" data-aksi="peran" data-peran="' + r + '">' + { guru: 'Guru Mapel', wali: 'Wali Kelas', admin: 'Admin' }[r] + '</button>'; }).join('') + '</div>';
  },
  guru: function (d) {
    var me = App.boot.me, kelasB = {}; d.tugas.forEach(function (t) { if (t.lengkap < t.siswa) kelasB[t.kelas] = 1; });
    var daftarK = Object.keys(kelasB), pertama = d.tugas.filter(function (t) { return t.lengkap < t.siswa; })[0] || d.tugas[0];
    var perKelas = {}; d.tugas.forEach(function (t) { var k = perKelas[t.kelas] = perKelas[t.kelas] || { label: t.kelas, a: [], b: [] }; if (t.rata !== null) k.a.push(t.rata); if (t.tertinggi !== null) k.b.push(t.tertinggi); });
    var bar = Object.keys(perKelas).map(function (k) { var x = perKelas[k]; return { label: k, a: x.a.length ? x.a.reduce(function (s, v) { return s + v; }, 0) / x.a.length : null, b: x.b.length ? Math.max.apply(null, x.b) : null }; });
    var pct = fmt.persen(d.progres.dinilai, d.progres.total);
    return '<div class="kartu sapaan">' + ILUSTRASI + '<div><h2>' + salam() + ', ' + esc(namaDepan(me.nama)) + '!</h2><p>' + (d.kartu.belum ? 'Anda memiliki <b>' + d.kartu.belum + ' nilai belum lengkap</b> untuk kelas ' + esc(daftarK.slice(0, 3).join(', ')) + (daftarK.length > 3 ? ' dan lainnya' : '') + '.' : d.tugas.length ? 'Semua nilai kelas yang Anda ampu sudah lengkap. Kerja bagus!' : 'Anda belum memiliki penugasan mengajar. Hubungi admin kurikulum.') + '</p>' +
      (pertama ? '<div class="baris" style="gap:10px;flex-wrap:wrap"><a class="btn utama besar" href="' + Router.url(raportMapel(pertama) === 'STS' ? 'sts-nilai' : 'nilai', { kelas: pertama.kelas, mapel: pertama.mapel }) + '">Input Nilai ' + ikon('arrow_forward') + '</a><a class="btn besar" href="#/absen-mapel">' + ikon('today') + ' Isi Absensi</a></div>' : '') + '</div></div>' +
      '<div class="grid g4 hp2">' +
      this.stat({ label: 'Kelas Diampu', nilai: d.kartu.kelas, sub: d.tugas.length + ' kelas-mapel', ik: 'school', w: 'w-biru', mini: bar.map(function (x) { return x.a; }) }) +
      this.stat({ label: 'Jumlah Siswa', nilai: d.kartu.siswa, sub: 'Aktif', warnaSub: 'var(--hijau-tua)', ik: 'group', w: 'w-hijau', mini: d.tugas.map(function (t) { return t.siswa; }), garis: '#047857' }) +
      this.stat({ label: 'Nilai Belum Lengkap', nilai: d.kartu.belum, sub: App.boot.set.BATAS_INPUT ? 'Batas ' + fmt.tgl(App.boot.set.BATAS_INPUT) : 'Siswa × mapel', warnaSub: 'var(--oranye-tua)', ik: 'edit_note', w: 'w-oranye', mini: d.tugas.map(function (t) { return t.siswa - t.lengkap; }), garis: '#F59E0B' }) +
      this.stat({ label: 'Capaian Belum Terisi', nilai: d.kartu.cpBelum, sub: d.kartu.cpBelum ? 'Perlu diisi' : 'Lengkap', warnaSub: 'var(--ungu)', ik: 'fact_check', w: 'w-ungu', mini: [2, 4, 3, 5, 3, 4], garis: '#7C3AED' }) + '</div>' +
      '<div class="kartu"><div class="kartu-kepala"><h3>Akses Cepat</h3><p>Pintasan Guru Mapel</p></div><div class="akses">' +
      '<a href="#/nilai"><span class="ik-wadah w-biru">' + ikon('edit_note') + '</span><span><b>Input Nilai</b><small>Tugas, UH, STS & SAS</small></span></a>' +
      '<a href="#/absen-mapel"><span class="ik-wadah w-oranye">' + ikon('today') + '</span><span><b>Absensi Mapel</b><small>Pertemuan & kehadiran siswa</small></span></a>' +
      '<a href="#/capaian"><span class="ik-wadah w-ungu">' + ikon('fact_check') + '</span><span><b>Capaian Pembelajaran</b><small>Deskripsi kompetensi</small></span></a>' +
      (Sesi.punya('wali') ? '<a href="#/absensi"><span class="ik-wadah w-hijau">' + ikon('event_available') + '</span><span><b>Kelas Perwalian</b><small>Absensi & raport</small></span></a>' : '<a href="#/nilai"><span class="ik-wadah w-hijau">' + ikon('school') + '</span><span><b>Kelas Saya</b><small>' + d.kartu.kelas + ' kelas diampu</small></span></a>') + '</div></div>' +
      '<div class="grid g2"><div class="kartu"><div class="kartu-kepala"><div><h3>Rata-rata Nilai per Kelas</h3><p>Perbandingan rata-rata & nilai tertinggi</p></div><div class="legenda"><span><i style="background:#2563EB"></i>Rata-rata</span><span><i style="background:#B4C5FF"></i>Tertinggi</span></div></div>' +
      (bar.length ? '<div style="overflow-x:auto">' + Grafik.batang(bar, { label: 'Rata-rata nilai per kelas' }) + '</div>' : kosong('Belum ada nilai', '', 'insert_chart')) + '</div>' +
      '<div class="kartu"><div class="kartu-kepala"><div><h3>Progres Input Nilai</h3><p>Semester ' + esc(d.periode.semester + ' ' + d.periode.tahun) + '</p></div></div>' + Grafik.donat(pct, 'Selesai') +
      '<div style="display:grid;gap:8px;margin-top:18px"><div class="baris renggang"><span class="redup">Siswa × mapel lengkap</span><b>' + d.progres.dinilai + ' / ' + d.progres.total + '</b></div><div class="baris renggang"><span class="redup">Belum lengkap</span><b style="color:var(--oranye-tua)">' + d.kartu.belum + '</b></div></div></div></div>' +
      '<div class="kartu rapat"><div class="kartu-kepala"><div><h3>Kelas & Mapel yang Diampu</h3><p>Langsung isi nilai atau absensi tiap kelas</p></div></div><div class="tabel-wadah" style="margin-top:14px"><table class="data kartu-hp" data-utama="Mata Pelajaran"><thead><tr><th>Kelas</th><th>Mata Pelajaran</th><th>Progres</th><th class="kanan">Rata-rata</th><th>Absensi</th><th></th></tr></thead><tbody>' +
      (d.tugas.length ? d.tugas.map(function (t) { var p = fmt.persen(t.lengkap, t.siswa); return '<tr><td><b>' + esc(t.kelas) + '</b>' + ((t.kunci || t.kunciSts) ? ' ' + lencanaKunci(t, true) : '') + '</td><td>' + esc(t.mapelNama) + (t.rangkum ? ' <span class="lencana abu" title="Tugas, UH, dan STS otomatis dari rata-rata ' + t.rangkum + ' sub mapel STS. Anda cukup mengisi SAS.">' + ikon('stacks', 'k') + 'Otomatis dari STS</span>' : raportMapel(t) ? ' ' + lencanaRaport(t) : '') + '</td><td style="min-width:160px"><div class="baris" style="gap:8px;flex-wrap:nowrap"><div class="progres ' + (p === 100 ? 'hijau' : '') + '" style="flex:1"><i style="width:' + p + '%"></i></div><small class="redup">' + t.lengkap + '/' + t.siswa + '</small></div></td><td class="kanan">' + fmt.rata(t.rata) + '</td><td>' + (t.pertemuan ? '<b>' + t.pertemuan + ' pertemuan</b><small class="redup" style="display:block">Terakhir ' + esc(tglHari(t.absenTerakhir)) + '</small>' : '<span class="redup">Belum diisi</span>') + '</td><td class="kanan"><div class="baris" style="gap:6px;justify-content:flex-end;flex-wrap:nowrap"><a class="btn kecil" href="' + Router.url('absen-mapel', { tingkat: Pilih.tingkat(t.kelas), mapel: t.mapel }) + '">' + ikon('today', 'k') + 'Absen</a><a class="btn kecil" href="' + Router.url(raportMapel(t) === 'STS' ? 'sts-nilai' : 'nilai', { kelas: t.kelas, mapel: t.mapel }) + '">Nilai</a></div></td></tr>'; }).join('') : '<tr><td colspan="6">' + kosong('Belum ada penugasan', 'Admin dapat mengatur penugasan di menu Mapel, Kelas & Pengguna.', 'assignment') + '</td></tr>') + '</tbody></table></div></div>';
  },
  wali: function (d, st) {
    if (!d.kelas) return '<div class="kartu">' + kosong('Anda belum menjadi wali kelas', 'Admin dapat menetapkan wali kelas di menu Kelas.', 'school') + '</div>';
    var k = d.kartu, pctSiap = fmt.persen(k.siap, k.siswa);
    /* status per mapel: SAS = nilai lengkap (Tugas, UH, STS, SAS), syarat raport siap cetak; STS = nilai STS terisi */
    var tabS = st.tabStatus || (d.sts && !d.mapel.some(function (m) { return m.terisi || m.sebagian; }) ? 'sts' : 'sas'); if (tabS === 'sts' && !d.sts) tabS = 'sas';
    var daftarS = tabS === 'sts' ? d.sts.mapel : d.mapel, belumM = daftarS.filter(function (m) { return m.terisi < m.total; }).length;
    var mapel = daftarS.slice().sort(function (a, b) { return (a.terisi / (a.total || 1)) - (b.terisi / (b.total || 1)); });
    var itemS = function (m) {
      var kurang = m.total - m.terisi, b = m.total ? Math.round(kurang / m.total * 100) : 0, w = warnaBelum(b);
      return '<div class="item-progres"><div class="atas"><div><b>' + (m.sub ? esc(m.sub) + '. ' : '') + esc(m.nama) + '</b><small>' + (m.induk ? esc(m.induk) + ' · ' : '') + esc(m.guru) + '</small></div><span class="lencana ' + (kurang === 0 ? 'hijau' : w === 'merah' ? 'merah' : w === 'oranye' ? 'oranye' : '') + '">' + (kurang === 0 ? 'Lengkap' : m.terisi + '/' + m.total + ' siswa') + '</span></div>' +
        '<div class="progres ' + (kurang === 0 ? 'hijau' : w) + '"><i style="width:' + (m.total ? Math.round(m.terisi / m.total * 100) : 0) + '%"></i></div>' +
        (tabS === 'sas' && m.sebagian ? '<small class="ket-progres">' + m.sebagian + ' siswa baru sebagian, misalnya SAS belum diisi</small>' : '') + '</div>';
    };
    var tabHtml = d.sts ? '<div class="segmen kecil" role="tablist"><button data-aksi="tabStatus" data-t="sas" class="' + (tabS === 'sas' ? 'aktif' : '') + '">SAS / UAS</button><button data-aksi="tabStatus" data-t="sts" class="' + (tabS === 'sts' ? 'aktif' : '') + '">STS / UTS</button></div>' : '';
    var aksesSts = d.sts ? [['sts-absensi', 'event_available', 'w-ungu', 'Kehadiran STS', 'Kehadiran & ekskul'], ['sts-leger', 'table_chart', 'w-ungu', 'Leger STS', 'Rekap nilai STS'], ['sts-raport', 'print', 'w-ungu', 'Raport STS', 'Cetak tengah semester']] : [];
    return '<div class="kartu"><div class="baris renggang" style="align-items:flex-start;gap:16px"><div><span class="pil">Wali Kelas ' + esc(d.kelas) + '</span>' +
      (d.daftar.length > 1 ? ' <select class="input" data-aksi-ubah="kelasWali" style="width:auto;display:inline-block;height:32px;margin-left:6px">' + Pilih.opsi(d.daftar, d.kelas) + '</select>' : '') +
      '<h2 style="font-size:24px;margin-top:12px">' + salam() + ', ' + esc(namaDepan(App.boot.me.nama)) + '!</h2><p class="redup" style="margin:4px 0 0">' + esc(d.kelas + ' • Semester ' + d.periode.semester + ' ' + d.periode.tahun) + '</p></div>' +
      '<div style="text-align:right"><div class="redup" style="font-size:13px">Progres Raport Kelas</div><b style="font-size:18px">' + pctSiap + '% Siap Cetak</b><div style="margin-top:10px"><a class="btn utama" href="#/raport">' + ikon('print') + ' Cetak Raport</a></div></div></div></div>' +
      '<div class="grid g4 hp2">' +
      this.stat({ label: 'Total Siswa Aktif', nilai: k.siswa + ' <small style="font-size:15px;font-weight:600">Siswa</small>', sub: d.kelas, ik: 'group', w: 'w-biru' }) +
      this.stat({ label: 'Mapel Lengkap', nilai: k.mapelLengkap + '/' + k.mapel, sub: fmt.persen(k.mapelLengkap, k.mapel) + '% mapel', warnaSub: 'var(--hijau-tua)', ik: 'menu_book', w: 'w-hijau' }) +
      this.stat({ label: 'Absensi Terisi', nilai: fmt.persen(k.absen, k.siswa) + '%', sub: k.absen === k.siswa ? 'Lengkap' : (k.siswa - k.absen) + ' belum', warnaSub: k.absen === k.siswa ? 'var(--hijau-tua)' : 'var(--oranye-tua)', ik: 'event_available', w: 'w-hijau' }) +
      this.stat({ label: 'Raport Siap Cetak', nilai: k.siap + '/' + k.siswa, sub: (k.siswa - k.siap) + ' belum lengkap', warnaSub: 'var(--oranye-tua)', ik: 'description', w: 'w-oranye' }) + '</div>' +
      '<div class="kartu"><div class="kartu-kepala kepala-status"><div><h3>Status Input Nilai per Mata Pelajaran</h3><p>' + (tabS === 'sts' ? 'Jumlah siswa yang nilai STS-nya sudah diisi, per mapel raport STS' : 'Jumlah siswa yang nilainya lengkap (Tugas, UH, STS, dan SAS), syarat raport siap cetak') + '</p></div><div class="baris" style="gap:8px">' + tabHtml + (belumM ? '<span class="lencana merah">' + belumM + ' mapel belum lengkap</span>' : '<span class="lencana hijau">Semua lengkap</span>') + '</div></div><div class="daftar-progres">' +
      mapel.slice(0, st.semuaMapel ? 99 : 6).map(itemS).join('') +
      '</div>' + (mapel.length > 6 ? '<button class="btn" style="width:100%;margin-top:14px" data-aksi="semuaMapel">' + (st.semuaMapel ? 'Tampilkan lebih sedikit' : 'Lihat Semua ' + mapel.length + ' Mata Pelajaran') + ' ' + ikon(st.semuaMapel ? 'keyboard_arrow_down' : 'chevron_right', 'k') + '</button>' : '') + '</div>' +
      '<div class="kartu"><div class="kartu-kepala"><h3>Akses Cepat Wali Kelas</h3></div><div class="akses">' +
      aksesSts.concat([['absensi', 'event_available', 'w-biru', 'Kehadiran SAS', 'Sakit, izin, alpa'], ['leger', 'table_chart', 'w-biru', 'Leger SAS', 'Rekap semua mapel'], ['peringkat', 'leaderboard', 'w-oranye', 'Peringkat Kelas', 'Urutan rata-rata'], ['raport', 'print', 'w-hijau', 'Raport SAS', 'Excel & PDF']]).map(function (a) { return '<a href="#/' + a[0] + '"><span class="ik-wadah ' + a[2] + '">' + ikon(a[1]) + '</span><span><b>' + a[3] + '</b><small>' + a[4] + '</small></span></a>'; }).join('') + '</div></div>';
  },
  admin: function (d) {
    var k = d.kartu, jur = d.perJurusan, totalJ = Object.keys(jur).reduce(function (s, j) { return s + jur[j]; }, 0) || 1, warna = ['#2563EB', '#7C3AED', '#047857', '#F59E0B', '#DC2626'];
    var jurList = Object.keys(jur).sort();
    return '<div class="grid g4 hp2">' +
      '<div class="kartu stat"><div class="atas"><div class="ik-wadah w-biru">' + ikon('group') + '</div><span class="lencana hijau">Aktif</span></div><div class="label">Total Siswa</div><div class="nilai">' + fmt.angka(k.siswa) + '</div><div class="bawah"><span>Tersebar di ' + k.kelas + ' rombel</span></div></div>' +
      '<div class="kartu stat"><div class="atas"><div class="ik-wadah w-ungu">' + ikon('apartment') + '</div><span class="lencana abu">' + jurList.length + ' Jurusan</span></div><div class="label">Siswa per Jurusan</div><div class="batang-jurusan">' + jurList.map(function (j, i) { return '<i style="flex:' + jur[j] + ';background:' + warna[i % 5] + '" title="' + esc(j) + ': ' + jur[j] + '"></i>'; }).join('') + '</div><div class="legenda">' + jurList.map(function (j, i) { return '<span><i style="background:' + warna[i % 5] + '"></i>' + esc(j) + ' <b style="color:var(--teks)">' + jur[j] + '</b></span>'; }).join('') + '</div></div>' +
      '<div class="kartu stat"><div class="atas"><div class="ik-wadah w-hijau">' + ikon('menu_book') + '</div>' + (d.statusPerlu ? '<span class="lencana oranye">Perlu Tinjauan</span>' : '<span class="lencana hijau">Lengkap</span>') + '</div><div class="label">Mapel Belum Tuntas Dinilai</div><div class="nilai">' + fmt.angka(d.statusPerlu || 0) + '</div><div class="bawah"><span>Nilai belum lengkap diinput guru</span></div></div>' +
      '<div class="kartu stat"><div class="atas"><div class="ik-wadah w-oranye">' + ikon('fact_check') + '</div>' + (k.cpBelum ? '<span class="lencana oranye">Perlu Tinjauan</span>' : '<span class="lencana hijau">Lengkap</span>') + '</div><div class="label">Capaian Belum Lengkap</div><div class="nilai" style="color:' + (k.cpBelum ? 'var(--oranye)' : 'inherit') + '">' + k.cpBelum + '</div><div class="bawah"><span>Mapel × tingkat belum ada deskripsi</span></div></div></div>' +
      '<div class="kartu"><div class="kartu-kepala"><h3>Akses Cepat</h3><p>Navigasi modul utama</p></div><div class="akses tegak">' +
      [['siswa', 'group', 'w-biru', 'Data Siswa'], ['kurikulum?tab=mapel', 'menu_book', 'w-ungu', 'Data Mapel'], ['kurikulum?tab=pengguna', 'manage_accounts', 'w-hijau', 'Pengguna'], ['raport', 'print', 'w-oranye', 'Raport']].map(function (a) { return '<a href="#/' + a[0] + '"><span class="ik-wadah ' + a[2] + '">' + ikon(a[1]) + '</span><b>' + a[3] + '</b></a>'; }).join('') + '</div></div>' +
      '<div class="kartu"><div class="kartu-kepala"><div><h3>Status Input Nilai per Mata Pelajaran</h3><p>Persentase nilai yang belum diinput oleh guru mata pelajaran</p></div>' + (d.statusPerlu ? '<span class="lencana oranye">' + d.statusPerlu + ' Mapel Perlu Tinjauan</span>' : '<span class="lencana hijau">Semua lengkap</span>') + '</div><div class="daftar-progres">' +
      (d.status.length ? d.status.slice(0, 6).map(function (s) { var w = warnaBelum(s.belum); return '<div class="item-progres"><div class="atas"><div><b>' + esc(s.nama) + '</b><small>' + esc(s.guru) + '</small></div><span class="lencana ' + (s.belum === 0 ? 'hijau' : w || '') + '">' + (s.belum === 0 ? '0% Belum Input (Lengkap)' : s.belum + '% Belum Input') + '</span></div><div class="progres ' + (s.belum === 0 ? 'hijau' : w) + '"><i style="width:' + (s.belum === 0 ? 100 : s.belum) + '%"></i></div></div>'; }).join('') : kosong('Belum ada data nilai', 'Tambahkan siswa, kelas, dan penugasan guru terlebih dahulu.', 'insert_chart')) + '</div></div>' +
      '<div class="kartu rapat"><div class="kartu-kepala"><div><h3>Aktivitas Terbaru</h3><p>Log perubahan nilai dan data siswa</p></div></div><div class="tabel-wadah" style="margin-top:14px"><table class="data kartu-hp" data-utama="Aktivitas"><thead><tr><th>Waktu</th><th>Pengguna</th><th>Aktivitas</th></tr></thead><tbody>' +
      (d.log.length ? d.log.map(function (l) { return '<tr><td class="redup" style="white-space:nowrap">' + esc(fmt.waktu(l.waktu)) + '</td><td><b>' + esc(l.nama || '–') + '</b></td><td>' + esc(l.aksi) + '<div class="redup" style="font-size:12.5px">' + esc(l.detail) + '</div></td></tr>'; }).join('') : '<tr><td colspan="3" class="redup">Belum ada aktivitas bulan ini.</td></tr>') + '</tbody></table></div></div>';
  }
};
Router.daftar('dashboard', {
  judul: 'Dashboard', kerangka: 'dash',
  param: function (q) { var st = HST.dashboard || {}; var p = Dash.peran(st, q); return { peran: p, payload: p === 'wali' && st.kelasWali ? { kelas: st.kelasWali } : {} }; },
  muat: function (q) { var x = this.param(q); return [['dash.' + x.peran, x.payload]]; },
  render: function (ctx) {
    var x = this.param(ctx.q), st = ctx.st; st.peran = x.peran;
    return Q('dash.' + x.peran, x.payload).then(function (d) {
      if (ctx.basi()) return;
      var judul = { guru: 'Dashboard Guru Mapel', wali: 'Dashboard Wali Kelas', admin: 'Dashboard Admin' }[x.peran];
      var sub = esc(App.boot.set.NAMA_SEKOLAH ? App.boot.set.NAMA_SINGKAT || App.boot.set.NAMA_SEKOLAH : '') + ' • Semester ' + esc(d.periode.semester + ' ' + d.periode.tahun);
      ctx.el.innerHTML = judulHal(judul, sub, Dash.tabPeran(x.peran) + '<span class="pil">Tahun Ajaran ' + esc(d.periode.tahun) + '</span>') +
        '<div class="g-dash"><div class="kolom">' + Dash[x.peran](d, st) + '</div>' + Dash.panelKanan(st, d) + '</div>';
      ctx.aksi('peran', function (e, t) { st.peran = t.dataset.peran; Router.ke('dashboard', {}); });
      ctx.aksi('bulan', function (e, t) { var b = st.bulan !== undefined ? new Date(st.bulan) : new Date(new Date().getFullYear(), new Date().getMonth(), 1); b.setMonth(b.getMonth() + Number(t.dataset.arah)); st.bulan = b.getTime(); Router.tampilkan({ diam: true }); });
      ctx.aksi('semuaMapel', function () { st.semuaMapel = !st.semuaMapel; Router.tampilkan({ diam: true }); });
      ctx.aksi('tabStatus', function (e, t) { st.tabStatus = t.dataset.t; Router.tampilkan({ diam: true }); });
      ctx.on('change', '[data-aksi-ubah="kelasWali"]', function (e, t) { st.kelasWali = t.value; Router.tampilkan(); });
      Pengingat.daftar();
    });
  }
});
