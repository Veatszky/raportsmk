/* =====================================================================
   inti.js · Klien API (POST text/plain, tanpa preflight), lapisan data
   SWR + dedupe + epoch + batcher + prefetch + sessionStorage, sesi,
   router instan (skeleton > 90 ms), kerangka aplikasi & komponen UI.
   Pola: gas-scale-turbo2. Halaman TIDAK pernah memanggil fetch langsung.
   ===================================================================== */
var CFG = window.CONFIG || {};
var VERSI = '1.18.4';
var DEMO = CFG.USE_MOCK === true || /[?&]demo=1/.test(location.search) || !/^https?:\/\/\S+$/.test(CFG.GAS_API_URL || '') || /TEMPEL/.test(CFG.GAS_API_URL || '');

/* ---------- utilitas */
function isiBody(html) { var spr = document.getElementById('sprite-ikon'); document.body.innerHTML = html; if (spr) document.body.prepend(spr); }
function $(s, r) { return (r || document).querySelector(s); }
function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
/* Tema terang/gelap: pilihan disimpan di perangkat (localStorage), awalnya mengikuti pengaturan sistem. */
var Tema = {
  kini: function () { return document.documentElement.getAttribute('data-tema') === 'gelap' ? 'gelap' : 'terang'; },
  set: function (t) {
    document.documentElement.setAttribute('data-tema', t); try { localStorage.setItem('er_tema', t); } catch (e) { }
    var m = document.querySelector('meta[name=theme-color]'); if (m) m.setAttribute('content', t === 'gelap' ? '#0B1220' : '#2563EB');
    Array.prototype.forEach.call(document.querySelectorAll('[data-tema-btn]'), function (b) { b.innerHTML = Tema.ikon(); b.setAttribute('aria-label', t === 'gelap' ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'); b.title = b.getAttribute('aria-label'); });
  },
  ikon: function () { return ikon(Tema.kini() === 'gelap' ? 'light_mode' : 'dark_mode'); },
  tombol: function (kelas, id) { var g = Tema.kini() === 'gelap'; return '<button type="button" class="' + kelas + '" data-tema-btn' + (id ? ' id="' + id + '"' : '') + ' aria-label="' + (g ? 'Ganti ke mode terang' : 'Ganti ke mode gelap') + '" title="' + (g ? 'Ganti ke mode terang' : 'Ganti ke mode gelap') + '">' + Tema.ikon() + '</button>'; },
  ganti: function () { Tema.set(Tema.kini() === 'gelap' ? 'terang' : 'gelap'); },
  pasang: function () { document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-tema-btn]'); if (b) Tema.ganti(); }); Tema.set(Tema.kini()); }
};
function ikon(n, k) { return '<svg class="ik' + (k ? ' ' + k : '') + '" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; }
function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
function hashData(d) { var s = JSON.stringify(d), h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
function inisial(n) { var p = String(n || '?').replace(/,.*$/, '').replace(/^(Drs?|Dr|Ir|Hj?|Bpk|Ibu)\.?\s+/i, '').trim().split(/\s+/); return ((p[0] || '?')[0] + (p[1] ? p[1][0] : '')).toUpperCase(); }
function namaDepan(n) { return String(n || '').replace(/,.*$/, '').trim().split(/\s+/)[0]; }
var fmt = {
  angka: function (n, d) { if (n === null || n === undefined || n === '' || isNaN(n)) return '–'; return Number(n).toLocaleString('id-ID', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); },
  rata: function (n) { return fmt.angka(n, 2); },
  persen: function (a, b) { return b ? Math.round(a / b * 100) : 0; },
  tgl: function (iso, panjang) { if (!iso) return '–'; var d = new Date(String(iso).slice(0, 10) + 'T00:00:00'); if (isNaN(d)) return iso; return d.toLocaleDateString('id-ID', panjang ? { day: 'numeric', month: 'long', year: 'numeric' } : { day: 'numeric', month: 'short', year: 'numeric' }); },
  waktu: function (s) { if (!s) return '–'; var hari = new Date().toISOString().slice(0, 10), t = String(s); return t.slice(0, 10) === hari ? t.slice(11, 16) + ' WIB' : fmt.tgl(t) + ' ' + t.slice(11, 16); }
};
function salam() { var j = new Date().getHours(); return j < 11 ? 'Selamat pagi' : j < 15 ? 'Selamat siang' : j < 18 ? 'Selamat sore' : 'Selamat malam'; }
var DALAM_BINGKAI = (function () { try { return window.self !== window.top; } catch (e) { return true; } })();
var _unduhArtifact = null;                                   // bila dibuka sebagai artifact Claude: pakai kapabilitas "downloads"
try { if (window.claude && typeof window.claude.use === 'function') window.claude.use('downloads').then(function (d) { _unduhArtifact = d; }, function () { }); } catch (e) { }
function unduhBerkas(nama, data, mime) {
  if (_unduhArtifact) { _unduhArtifact.save({ filename: nama, data: data }).then(function () { }, function (e) { if (!e || e.code !== 'declined') toast('Unduhan tidak tersedia di tampilan ini.', 'info'); }); return; }
  var blob = data instanceof Blob ? data : new Blob([data], { type: mime || 'application/octet-stream' });
  var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama; document.body.appendChild(a); a.click();
  setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
function namaBerkas(s) { return String(s).replace(/[^\w .()-]+/g, ' ').replace(/\s+/g, ' ').trim(); }

/* ---------- bilah progres global */
var Muat = {
  n: 0, el: null,
  mulai: function () { this.el = this.el || $('#muat'); if (!this.el) return; this.n++; this.el.classList.add('jalan'); this.el.style.width = '35%'; var e = this.el; setTimeout(function () { if (Muat.n) e.style.width = '75%'; }, 400); },
  selesai: function () { if (!this.el) return; this.n = Math.max(0, this.n - 1); if (!this.n) { var e = this.el; e.style.width = '100%'; setTimeout(function () { e.classList.remove('jalan'); e.style.width = '0'; }, 250); } }
};

/* =====================================================================
   KLIEN API
   ===================================================================== */
var BACA = {};
function aksiBaca(daftar) { daftar.split(/\s+/).forEach(function (a) { if (a) BACA[a] = 1; }); }
aksiBaca('auth.config auth.boot dash.guru dash.wali dash.admin nilai.daftar nilai.tingkat cp.daftar absensi.daftar leger.data leger.tingkat peringkat.tingkat raport.kelas sampul.kelas ' +
  'sts.absensi.daftar sts.kelas sts.tingkat sts.peringkat absen.daftar cari.indeks siswa.daftar kurikulum.data pengaturan.ambil log.daftar migrasi.pindai mapel.rencanaSts transkrip.kelas transkrip.dariRaport');
function ApiError(code, message, fields) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; }
ApiError.prototype = Object.create(Error.prototype);

var _demoP = null;
function muatDemo() {                                       // kode demo dimuat HANYA bila mode demo aktif
  if (!_demoP) _demoP = (window.Demo ? Promise.resolve() : new Promise(function (ok, gagal) { var s = document.createElement('script'); s.src = 'js/demo.js?v=' + VERSI; s.onload = ok; s.onerror = function () { _demoP = null; gagal(new Error('Gagal memuat mode demo.')); }; document.head.appendChild(s); })).then(function () { return Demo.siap(); });
  return _demoP;
}
var API = {
  token: '', putus: false, lastMs: 0, versiServer: '',
  panggil: function (action, payload, o) {
    o = o || {};
    var self = this, req = { action: action, token: this.token, payload: payload || {} };
    if (o.sesudah) req.payload._sesudah = o.sesudah;
    if (!o.diam) Muat.mulai();
    return this._kirim(req, o, 0).then(function (res) {
      if (!o.diam) Muat.selesai();
      if (res.tokenBaru) { self.token = res.tokenBaru; Sesi.simpanToken(res.tokenBaru); }
      if (res.ms != null) self.lastMs = res.ms;
      if (res.v) self.versiServer = res.v;
      if (!res.ok) {
        var er = res.error || {};
        if (er.code === 'AUTH_REQUIRED' && action !== 'auth.login') Sesi.berakhir(er.message);
        throw new ApiError(er.code, er.message, er.fields);
      }
      if (!BACA[action] && action !== 'batch') Data.setelahTulis(o.sesudah, res.sesudah);
      return o.lengkap ? res : res.data;
    }, function (err) {
      if (!o.diam) Muat.selesai();
      throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.');
    });
  },
  _kirim: function (req, o, coba) {
    var self = this, bolehUlang = BACA[req.action] || req.action === 'batch';
    if (DEMO) return muatDemo().then(function () { return Demo.kirim(req); });
    var ctrl = window.AbortController ? new AbortController() : null;
    var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
    return fetch(CFG.GAS_API_URL, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },     // simple request: TANPA preflight CORS
      body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
      .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new Error('Server membalas tidak valid. Periksa URL /exec dan akses "Siapa saja".'); } })
      .then(function (res) {
        self.putus = false;
        if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        return res;
      }, function (err) {
        clearTimeout(batas);
        if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        self.putus = true;                                     // TULIS tidak pernah diulang saat jaringan putus
        throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons (batas waktu). Coba lagi.' : (err && /tidak valid/.test(err.message) ? err.message : 'Tidak dapat terhubung ke server. Periksa internet Anda.'));
      });
  },
  hangatkan: function (lingkup) {                            // ping no-cors, maks. 1×/4 menit per lingkup
    if (DEMO) return;
    try { var k = 'warm_' + lingkup, t = +sessionStorage.getItem(k) || 0; if (Date.now() - t < 240000) return;
      sessionStorage.setItem(k, Date.now()); fetch(CFG.GAS_API_URL + '?w=' + lingkup, { mode: 'no-cors' }).catch(function () { }); } catch (e) { }
  }
};

/* =====================================================================
   LAPISAN DATA: SWR + dedupe + epoch tulis + batcher per tik + prefetch
   ===================================================================== */
var Data = {
  c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
  kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
  ambil: function (a, p, o) {
    o = o || {}; var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
    this.dipakai[k] = 1;
    if (e && !o.paksa && !e.tulis) {
      if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true);
      return Promise.resolve(e.d);
    }
    return this._jaringan(a, p, k, false, o.paksa);
  },
  ada: function (a, p) { var e = this.c[this.kunci(a, p)]; return e && !e.tulis ? e.d : null; },
  _jaringan: function (a, p, k, latar, segarkan) {
    var self = this, ep = this.epoch;
    if (this.inflight[k]) return this.inflight[k];
    var muatan = segarkan ? Object.assign({ _fresh: true }, p || {}) : p;
    var pr = this._antre(a, muatan, latar).then(function (d) {
      delete self.inflight[k];
      if (ep !== self.epoch && latar) return d;                // hasil latar dari sebelum TULIS: buang
      var lama = self.c[k], h = hashData(d);
      self.c[k] = { d: d, t: Date.now(), h: h };
      self.simpanSesi();
      if (latar && lama && lama.h !== h && self.dipakai[k]) Router.segarkanDiam();
      return d;
    }, function (er) { delete self.inflight[k]; if (latar) return null; throw er; });
    this.inflight[k] = pr; return pr;
  },
  _antre: function (a, p, diam) {
    var self = this;
    return new Promise(function (ok, gagal) {
      if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); }
      self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
    });
  },
  _kirimAntre: function () {
    var q = this.antre; this.antre = null;
    while (q && q.length) {
      var paket = q.splice(0, 10);
      if (paket.length === 1) { var j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
      (function (paket) {
        API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: paket.every(function (j) { return j.diam; }) })
          .then(function (hasil) {
            paket.forEach(function (j, i) {
              var r = hasil[i] || {};
              if (r.tokenBaru) { API.token = r.tokenBaru; Sesi.simpanToken(r.tokenBaru); }
              if (r.ok) j.ok(r.data);
              else { if (r.error && r.error.code === 'AUTH_REQUIRED') Sesi.berakhir(r.error.message); j.gagal(new ApiError((r.error || {}).code, (r.error || {}).message)); }
            });
          }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
      })(paket);
    }
  },
  setelahTulis: function (minta, hasil) {
    this.epoch++; var c = this.c, self = this;
    Object.keys(c).forEach(function (k) { c[k].basi = true; c[k].tulis = true; });
    (hasil || []).forEach(function (r, i) { var q = minta && minta[i]; if (r && r.ok && q) self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
    this.simpanSesi();
  },
  hapusSemua: function () { this.c = {}; this.inflight = {}; this.epoch++; try { sessionStorage.removeItem('swr_' + Sesi.uid); } catch (e) { } },
  prefetch: function (daftar, segera) {
    var self = this, f = function () { daftar.forEach(function (x) { var k = self.kunci(x[0], x[1]); if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true); }); };
    if (segera) f(); else if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900);
  },
  simpanSesi: debounce(function () { try { var o = {}; Object.keys(Data.c).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30).forEach(function (k) { o[k] = Data.c[k]; }); sessionStorage.setItem('swr_' + Sesi.uid, JSON.stringify(o)); } catch (e) { } }, 1200),
  pulihkanSesi: function () { try { var o = JSON.parse(sessionStorage.getItem('swr_' + Sesi.uid) || '{}'); Object.keys(o).forEach(function (k) { o[k].basi = true; o[k].tulis = false; Data.c[k] = o[k]; }); } catch (e) { } }
};
function Q(a, p, o) { return Data.ambil(a, p, o); }       // baca
function T(a, p, o) { return API.panggil(a, p, o); }      // tulis

/* =====================================================================
   SESI (token di body POST; "ingat saya" → localStorage, selain itu sessionStorage)
   ===================================================================== */
var App = { boot: null };
var Sesi = {
  uid: '', me: null,
  SESUDAH_MASUK: [['auth.boot', {}], ['dash.guru', {}], ['dash.wali', {}], ['dash.admin', {}]],   // login → boot → dashboard: 1 panggilan (peran yang tidak dimiliki diabaikan)
  _store: function () { return localStorage.getItem('er_ingat') === '1' ? localStorage : sessionStorage; },
  muat: function () {
    try { var s = this._store(), t = s.getItem('er_token'), me = JSON.parse(s.getItem('er_me') || 'null');
      if (t && me) { API.token = t; this.me = me; this.uid = me.id; return true; } } catch (e) { }
    return false;
  },
  simpan: function (token, me, ingat) {
    try { localStorage.setItem('er_ingat', ingat ? '1' : '0'); var s = this._store(); s.setItem('er_token', token); s.setItem('er_me', JSON.stringify(me)); } catch (e) { }
    API.token = token; this.me = me; this.uid = me.id;
  },
  simpanToken: function (t) { try { this._store().setItem('er_token', t); } catch (e) { } },
  terapkanBoot: function (b) {
    App.boot = b; this.me = b.me; this.uid = b.me.id;
    try { sessionStorage.setItem('boot_' + this.uid, JSON.stringify(b)); this._store().setItem('er_me', JSON.stringify(b.me)); } catch (e) { }
  },
  bootTersimpan: function () { try { return JSON.parse(sessionStorage.getItem('boot_' + this.uid) || 'null'); } catch (e) { return null; } },
  hapus: function () {
    Data.hapusSemua(); try { sessionStorage.removeItem('boot_' + this.uid); [localStorage, sessionStorage].forEach(function (s) { s.removeItem('er_token'); s.removeItem('er_me'); }); } catch (e) { }
    API.token = ''; this.me = null; this.uid = ''; App.boot = null; HST = {};
  },
  berakhir: function (pesan) {
    if (!this.me) return;
    this.hapus(); Router.penjaga = null; toast(pesan || 'Sesi berakhir. Silakan masuk lagi.', 'info'); Masuk.tampil();
  },
  keluar: function () { Router.cekPenjaga().then(function (ok) { if (!ok) return; Sesi.hapus(); location.hash = ''; Masuk.tampil(); }); },
  masuk: function (username, password, ingat) {
    Data.hapusSemua();
    return T('auth.login', { username: username, password: password }, { lengkap: true, sesudah: Sesi.SESUDAH_MASUK }).then(function (res) { return Sesi._setelahMasuk(res, ingat); });
  },
  masukGoogle: function (credential) {
    Data.hapusSemua();
    return T('auth.google', { credential: credential }, { lengkap: true, sesudah: Sesi.SESUDAH_MASUK }).then(function (res) { return Sesi._setelahMasuk(res, true); });
  },
  _setelahMasuk: function (res, ingat) {
    Sesi.simpan(res.data.token, res.data.me, ingat);
    var boot = res.sesudah && res.sesudah[0];
    if (!boot || !boot.ok) return Q('auth.boot', {}, { paksa: true }).then(function (b) { Sesi.terapkanBoot(b); return b; });
    Sesi.terapkanBoot(boot.data); Data.c[Data.kunci('auth.boot', {})] = { d: boot.data, t: Date.now(), h: hashData(boot.data) };
    return boot.data;
  },
  punya: function (peran) { return !!(App.boot && App.boot.me.peran.indexOf(peran) >= 0); }
};

/* =====================================================================
   PILIHAN (kelas, mapel, periode) berdasarkan peran · dari boot (0 panggilan)
   ===================================================================== */
var Pilih = {
  periodeNilai: function (p) { return p ? p.tahun + '|' + p.semester : App.boot.periode.tahun + '|' + App.boot.periode.semester; },
  periodeDari: function (v) { var s = String(v || '').split('|'); return s[0] && s[1] ? { tahun: s[0], semester: s[1] } : { tahun: App.boot.periode.tahun, semester: App.boot.periode.semester }; },
  opsiPeriode: function (nilai) {
    return App.boot.periode.daftar.map(function (p) { var v = p.tahun + '|' + p.semester; return '<option value="' + esc(v) + '"' + (v === nilai ? ' selected' : '') + '>' + esc(p.tahun + ' · ' + p.semester + (v === Pilih.periodeNilai() ? ' (aktif)' : '')) + '</option>'; }).join('');
  },
  kelasNama: function (tahun) { if (!tahun || tahun === App.boot.periode.tahun) return App.boot.kelas.map(function (k) { return k.nama; }); return (App.boot.kelasLama || {})[tahun] || []; },
  kelasWali: function (tahun) { if (Sesi.punya('admin')) return this.kelasNama(tahun); return App.boot.wali.slice(); },
  kelasNilai: function (tahun) {
    if (Sesi.punya('admin')) return this.kelasNama(tahun);
    var s = {}, out = [], urut = this.kelasNama();
    /* hanya kelas yang masih ada: penugasan lama ke kelas yang sudah dihapus admin tidak ikut tampil */
    App.boot.wali.concat(App.boot.ajar.map(function (a) { return a.kelas; })).forEach(function (k) { if (!s[k] && urut.indexOf(k) >= 0) { s[k] = 1; out.push(k); } });
    return out.sort(function (a, b) { return urut.indexOf(a) - urut.indexOf(b); });
  },
  kelasInfo: function (nama) { return App.boot.kelas.filter(function (k) { return k.nama === nama; })[0] || null; },
  tingkat: function (nama) { var k = this.kelasInfo(nama); return (k && k.tingkat) || tingkatDariNama(nama); },
  /* jenis: 'sts' = mapel raport STS, 'sas' = mapel raport SAS, kosong = semua */
  mapelUntuk: function (kelas, jenis) {
    var k = this.kelasInfo(kelas), semua = App.boot.mapel.filter(function (m) { return cocokRaport(m, jenis); }), pisah = function (v) { return String(v || '').split(/[,;|]/).map(function (x) { return x.trim(); }).filter(Boolean); };
    var cocok = !k ? semua : semua.filter(function (m) { var j = pisah(m.jurusan), t = pisah(m.tingkat); return (!j.length || j.indexOf('Semua') >= 0 || (j.indexOf(k.jurusan) >= 0 || (k.jurusanAsli && j.indexOf(k.jurusanAsli) >= 0))) && (!t.length || t.indexOf(k.tingkat) >= 0); });
    if (Sesi.punya('admin') || App.boot.wali.indexOf(kelas) >= 0) return cocok;
    var ajar = App.boot.ajar.filter(function (a) { return a.kelas === kelas; }).map(function (a) { return a.mapel; });
    return cocok.filter(function (m) { return ajar.indexOf(m.kode) >= 0; });
  },
  mapelNama: function (kode) { var m = App.boot.mapel.filter(function (x) { return x.kode === kode; })[0]; return m ? m.nama : kode; },
  opsi: function (daftar, nilai, label) { return daftar.map(function (x) { var v = typeof x === 'object' ? x.v : x, l = typeof x === 'object' ? x.l : (label ? label(x) : x); return '<option value="' + esc(v) + '"' + (String(v) === String(nilai) ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join(''); }
};

/* =====================================================================
   ROUTER INSTAN
   ===================================================================== */
var Halaman = {}, HST = {};
var Router = {
  seq: 0, saatIni: null, penjaga: null, _gulir: {},
  daftar: function (id, def) { Halaman[id] = def; },
  parse: function () {
    var h = location.hash.replace(/^#\/?/, ''), bag = h.split('?'), q = {};
    (bag[1] || '').split('&').forEach(function (x) { if (!x) return; var p = x.split('='); q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); });
    return { id: bag[0] || 'dashboard', q: q };
  },
  url: function (id, q) { var s = Object.keys(q || {}).filter(function (k) { return q[k] !== '' && q[k] !== undefined && q[k] !== null; }).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(q[k]); }).join('&'); return '#/' + id + (s ? '?' + s : ''); },
  ke: function (id, q, ganti) { var u = this.url(id, q); if (ganti) { history.replaceState(null, '', u); this.tampilkan(); } else if (location.hash === u) this.tampilkan(); else location.hash = u; },
  bolehHal: function (id) { return id === 'profil' || (App.boot && App.boot.menu.some(function (m) { return m.id === id; })); },
  cekPenjaga: function () {
    var p = this.penjaga && this.penjaga();
    if (!p) { this.penjaga = null; return Promise.resolve(true); }
    return konfirmasi('Perubahan belum disimpan', p, 'Tinggalkan', 'Tetap di sini').then(function (ok) { if (ok) Router.penjaga = null; return ok; });
  },
  tampilkan: function (opsi) {
    opsi = opsi || {};
    if (!App.boot) return;
    var r = this.parse();
    if (!this.bolehHal(r.id) || !Halaman[r.id]) { if (r.id !== 'dashboard') { this.ke('dashboard', {}, true); return; } }
    var self = this;
    if (!opsi.diam && this.saatIni && this.saatIni.kunciUrl !== location.hash && this.penjaga && this.penjaga()) {
      var tujuan = location.hash, asal = this.saatIni.kunciUrl;
      history.replaceState(null, '', asal);
      this.cekPenjaga().then(function (ok) { if (ok) { history.pushState(null, '', tujuan); self.tampilkan(); } });
      return;
    }
    var def = Halaman[r.id], seq = ++this.seq, isi = $('#isi');
    if (!opsi.diam && this.saatIni) this._gulir[this.saatIni.kunciUrl] = window.scrollY;
    if (!opsi.diam) this.penjaga = null;
    var el = document.createElement('div'); el.className = 'isi-hal';
    var ctx = {
      el: el, q: r.q, id: r.id, seq: seq, st: HST[r.id] = HST[r.id] || {},
      basi: function () { return seq !== Router.seq; },
      on: function (ev, sel, fn) { el.addEventListener(ev, function (e) { var t = e.target.closest && e.target.closest(sel); if (t && el.contains(t)) fn.call(t, e, t); }, ev === 'focus' || ev === 'blur'); },
      aksi: function (nama, fn) { ctx.on('click', '[data-aksi="' + nama + '"]', function (e, t) { e.preventDefault(); fn.call(t, e, t); }); },
      nanti: function (fn) { ctx._nanti.push(fn); }, _nanti: []
    };
    this.saatIni = { id: r.id, ctx: ctx, kunciUrl: location.hash };
    Shell.aktifkan(r.id);
    document.title = (def.judul || 'E-Raport') + ' · E-Raport SMK';
    var kerangkaT = opsi.diam ? null : setTimeout(function () { if (seq === Router.seq) isi.innerHTML = '<div class="isi-hal">' + Kerangka(def.kerangka) + '</div>'; }, 90);
    var lama = isi.firstElementChild;
    if (opsi.ulang && lama) lama.classList.add('meredup');
    Promise.resolve().then(function () { return def.render(ctx); }).then(function () {
      clearTimeout(kerangkaT);
      if (ctx.basi()) return;
      var y = window.scrollY;
      isi.replaceChildren(el);
      if (opsi.diam || opsi.ulang) { el.style.animation = 'none'; window.scrollTo(0, y); }
      else window.scrollTo(0, self._gulir[location.hash] || 0);
      ctx._nanti.forEach(function (f) { try { f(); } catch (e) { console.error(e); } });
    }, function (er) {
      clearTimeout(kerangkaT);
      if (ctx.basi()) return;
      console.error(er);
      el.innerHTML = '<div class="kartu">' + kosong('Gagal memuat halaman', esc(er.message || er), 'error', '<button class="btn utama" onclick="Router.tampilkan({ulang:true})">' + ikon('refresh') + ' Coba lagi</button>') + '</div>';
      isi.replaceChildren(el);
    });
  },
  segarkanDiam: debounce(function () { if (Router.penjaga && Router.penjaga()) return; if (document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && $('#isi').contains(document.activeElement)) return; Router.tampilkan({ diam: true }); }, 120),
  muatUlang: function () { Router.tampilkan({ ulang: true, diam: true }); }
};
window.addEventListener('hashchange', function () { Router.tampilkan(); });
window.addEventListener('beforeunload', function (e) { if (Router.penjaga && Router.penjaga()) { e.preventDefault(); e.returnValue = ''; } });

/* =====================================================================
   KOMPONEN UI
   ===================================================================== */
function toast(pesan, jenis) {
  var w = $('#toast'); if (!w) return;
  var t = document.createElement('div'); t.className = 'toast ' + (jenis || 'ok'); t.setAttribute('role', 'status');
  t.innerHTML = ikon(jenis === 'galat' ? 'error' : jenis === 'info' ? 'info' : 'check_circle') + '<span>' + esc(pesan) + '</span>';
  w.appendChild(t); setTimeout(function () { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(function () { t.remove(); }, 320); }, jenis === 'galat' ? 5200 : 2800);
}
function galatToast(er) { toast(er && er.message ? er.message : String(er), 'galat'); }
function modal(o) {
  var l = document.createElement('div'); l.className = 'latar';
  l.innerHTML = '<div class="modal' + (o.lebar ? ' lebar' : '') + '" role="dialog" aria-modal="true" aria-label="' + esc(o.judul) + '"><div class="mk"><h3>' + esc(o.judul) + '</h3><button class="btn-ikon" data-tutup aria-label="Tutup">' + ikon('close') + '</button></div><div class="mi">' + (o.isi || '') + '</div>' + (o.aksi && o.aksi.length ? '<div class="ma"></div>' : '') + '</div>';
  var m = { el: l, tutup: function (v) { l.remove(); document.removeEventListener('keydown', esc_); if (o.saatTutup) o.saatTutup(v); } };
  var esc_ = function (e) { if (e.key === 'Escape') m.tutup(); };
  (o.aksi || []).forEach(function (a) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'btn ' + (a.kelas || ''); b.innerHTML = a.label;
    b.onclick = function () { if (!a.klik) return m.tutup(); var r = a.klik(m, b); if (r && r.then) { b.classList.add('memuat'); r.then(function () { b.classList.remove('memuat'); }, function (er) { b.classList.remove('memuat'); galatToast(er); }); } };
    $('.ma', l).appendChild(b);
  });
  l.addEventListener('click', function (e) { if (e.target === l || e.target.closest('[data-tutup]')) m.tutup(); });
  document.addEventListener('keydown', esc_);
  document.body.appendChild(l);
  var f = $('input:not([type=hidden]),select,textarea', $('.mi', l)); if (f && !o.tanpaFokus) setTimeout(function () { f.focus(); }, 50);
  if (o.saatBuka) o.saatBuka(m);
  return m;
}
function konfirmasi(judul, pesan, ya, tidak, bahaya) {
  return new Promise(function (ok) {
    modal({ judul: judul, isi: '<p style="margin:0;color:var(--teks-2);line-height:22px">' + pesan + '</p>', tanpaFokus: true, saatTutup: function (v) { ok(!!v); },
      aksi: [{ label: tidak || 'Batal', kelas: 'hantu', klik: function (m) { m.tutup(false); } }, { label: ya || 'Ya', kelas: bahaya ? 'pdf' : 'utama', klik: function (m) { m.tutup(true); } }] });
  });
}
function kosong(judul, pesan, ik, aksi) { return '<div class="kosong"><div class="ik-wadah">' + ikon(ik || 'info', 'b') + '</div><b>' + esc(judul) + '</b><div>' + (pesan || '') + '</div>' + (aksi || '') + '</div>'; }
function Kerangka(jenis) {
  var i = function (h, w) { return '<i style="height:' + h + 'px;' + (w ? 'width:' + w : '') + '"></i>'; };
  if (jenis === 'dash') return '<div class="kerangka">' + i(40, '40%') + '<div class="g-dash"><div class="kerangka">' + i(150) + '<div class="grid g4">' + i(150) + i(150) + i(150) + i(150) + '</div>' + i(260) + '</div><div class="kerangka">' + i(320) + i(220) + '</div></div></div>';
  if (jenis === 'md') return '<div class="kerangka">' + i(40, '40%') + '<div class="md">' + i(460) + i(460) + '</div></div>';
  return '<div class="kerangka">' + i(40, '36%') + i(96) + i(420) + '</div>';
}
function bidang(o) {                                         // {nama, label, nilai, jenis, opsi, wajib, bantu, atribut, lebar}
  var id = 'f_' + o.nama + '_' + Math.random().toString(36).slice(2, 6), v = o.nilai === undefined || o.nilai === null ? '' : o.nilai, kontrol;
  if (o.jenis === 'select') kontrol = '<select class="input" id="' + id + '" name="' + o.nama + '" ' + (o.atribut || '') + '>' + o.opsi + '</select>';
  else if (o.jenis === 'textarea') kontrol = '<textarea class="input" id="' + id + '" name="' + o.nama + '" ' + (o.atribut || '') + '>' + esc(v) + '</textarea>';
  else kontrol = '<input class="input" id="' + id + '" name="' + o.nama + '" type="' + (o.jenis || 'text') + '" value="' + esc(v) + '" ' + (o.atribut || '') + '>';
  return '<div class="bidang" data-bidang="' + o.nama + '"' + (o.lebar ? ' style="grid-column:' + o.lebar + '"' : '') + '><label for="' + id + '">' + esc(o.label) + (o.wajib ? ' <span style="color:var(--merah)">*</span>' : '') + '</label>' + kontrol + (o.bantu ? '<small>' + o.bantu + '</small>' : '') + '<span class="galat" hidden></span></div>';
}
function bacaForm(el) {
  var o = {}; $$('[name]', el).forEach(function (f) { if (f.type === 'checkbox') { if (f.dataset.grup) { o[f.name] = o[f.name] || []; if (f.checked) o[f.name].push(f.value); } else o[f.name] = f.checked; } else if (f.type === 'radio') { if (f.checked) o[f.name] = f.value; } else o[f.name] = f.value; });
  return o;
}
function tampilGalat(el, fields) {
  $$('.bidang', el).forEach(function (b) { b.classList.remove('salah'); var g = $('.galat', b); if (g) g.hidden = true; });
  Object.keys(fields || {}).forEach(function (k) { var b = $('[data-bidang="' + k + '"]', el); if (!b) return; b.classList.add('salah'); var g = $('.galat', b); if (g) { g.textContent = fields[k]; g.hidden = false; } });
}
function simpanForm(el, fn) { return fn().catch(function (er) { if (er.fields) tampilGalat(el, er.fields); throw er; }); }
/* Pratinjau raport di layar sempit (HP/tablet): lembar tetap selebar A4 lalu diperkecil agar utuh, tidak terpotong dan tata letaknya sama dengan hasil cetak. */
/* Lencana kunci input nilai per kelas: STS dan SAS dikunci terpisah oleh admin. ringkas = hanya tampil bila ada yang dikunci. */
function lencanaKunci(k, ringkas) {
  var t = function (j, kunci) { return '<span class="lencana ' + (kunci ? 'abu' : 'hijau') + '">' + ikon(kunci ? 'lock' : 'lock_open', 'k') + j + (kunci ? ' dikunci' : ' terbuka') + '</span>'; };
  if (ringkas) return k.kunci && k.kunciSts ? '<span class="lencana abu">' + ikon('lock', 'k') + 'Dikunci</span>' : k.kunciSts ? '<span class="lencana abu">' + ikon('lock', 'k') + 'STS dikunci</span>' : k.kunci ? '<span class="lencana abu">' + ikon('lock', 'k') + 'SAS dikunci</span>' : '';
  return '<span class="kunci-lencana">' + t('STS', k.kunciSts) + t('SAS', k.kunci) + '</span>';
}
/* Mapel per raport: '' = STS & SAS, 'STS' = STS saja, 'SAS' = SAS saja */
function raportMapel(m) { var r = String((m && m.raport) || '').toUpperCase(); return r === 'STS' || r === 'SAS' ? r : ''; }
function cocokRaport(m, jenis) { var r = raportMapel(m); return jenis === 'sts' ? r !== 'SAS' : jenis === 'sas' ? r !== 'STS' : true; }
function lencanaRaport(m, semua) { var r = raportMapel(m); return r === 'STS' ? '<span class="lencana">STS saja</span>' : r === 'SAS' ? '<span class="lencana oranye">SAS saja</span>' : semua ? '<span class="lencana abu">STS &amp; SAS</span>' : ''; }
/* Mapel induk SAS yang Tugas, UH, dan STS-nya rata-rata sub mapel STS (sama dengan CC.indukRangkum di server). */
function normTeks(v) { return String(v == null ? '' : v).toLowerCase().replace(/[^a-z0-9]/g, ''); }
function indukDariNama(m) { var n = normTeks(m && m.nama), s = normTeks(m && m.singkat); return n.indexOf('dasardasar') === 0 || s === 'ddpk' ? 'Dasar-dasar Program Keahlian' : n.indexOf('konsentrasikeahlian') === 0 || s === 'kk' ? 'Konsentrasi Keahlian' : ''; }
function indukRangkum(m) { return raportMapel(m) !== 'SAS' ? '' : String(m.induk || '').replace(/\s+/g, ' ').trim() || indukDariNama(m); }
/* Opsi mapel untuk select. Di STS, sub-mapel dikelompokkan di bawah judul induknya (optgroup) agar mudah dicari. */
function opsiMapel(daftar, nilai, sts) {
  var html = '', grup = null, urut = daftar;
  if (sts) { urut = []; var sdh = {}; daftar.forEach(function (m) { if (sdh[m.kode]) return; var g = m.induk ? String(m.induk) : ''; (g ? daftar.filter(function (x) { return String(x.induk || '') === g; }) : [m]).forEach(function (x) { sdh[x.kode] = 1; urut.push(x); }); }); }
  urut.forEach(function (m) {
    var g = sts && m.induk ? String(m.induk) : '';
    if (g !== grup) { if (grup) html += '</optgroup>'; if (g) html += '<optgroup label="' + esc(g) + '">'; grup = g; }
    html += '<option value="' + esc(m.kode) + '"' + (m.kode === nilai ? ' selected' : '') + '>' + esc(m.nama) + '</option>';
  });
  return html + (grup ? '</optgroup>' : '');
}
function pasKertas(root) {
  (root || document).querySelectorAll('.lembar-wadah > .kertas.rp').forEach(function (k) {
    var w = k.parentElement, cs = getComputedStyle(w), lebar = w.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), z = Math.min(1, lebar / 796); if (lebar < 100) return;
    if (z < 0.995) { k.classList.add('pas'); k.style.setProperty('--zk', z.toFixed(4)); } else { k.classList.remove('pas'); k.style.removeProperty('--zk'); }
  });
}
window.addEventListener('resize', debounce(function () { pasKertas(); }, 150));
function judulHal(judul, sub, kanan, opsi) {
  opsi = opsi || {};
  return '<div class="judul-hal"><div class="kiri">' + (opsi.eyebrow ? '<div class="eyebrow">' + esc(opsi.eyebrow) + '</div>' : '') + '<h1>' + judul + '</h1>' + (sub ? '<p>' + sub + '</p>' : '') + '</div>' + (kanan ? '<div class="baris">' + kanan + '</div>' : '') + '</div>';
}
function lencanaStatus(s) { return s === 'terbit' ? '<span class="lencana hijau">' + ikon('lock', 'k') + 'Terbit</span>' : s === 'siap' ? '<span class="lencana hijau">Siap cetak</span>' : '<span class="lencana oranye">Belum lengkap</span>'; }

/* ---------- grafik SVG ringan (tanpa pustaka) */
var Grafik = {
  batang: function (data, o) {                             // data: [{label, a, b}] (a = rata-rata, b = tertinggi)
    o = o || {}; var W = Math.max(320, data.length * 74), H = 230, kiri = 30, bawah = 28, atas = 10, maks = 100, lebarKel = (W - kiri) / Math.max(1, data.length);
    var y = function (v) { return atas + (H - atas - bawah) * (1 - Math.min(maks, v || 0) / maks); };
    var s = '<svg class="grafik" viewBox="0 0 ' + W + ' ' + H + '" width="100%" height="' + H + '" role="img" aria-label="' + esc(o.label || 'Grafik') + '" preserveAspectRatio="xMidYMid meet">';
    [0, 25, 50, 75, 100].forEach(function (g) { s += '<line x1="' + kiri + '" x2="' + W + '" y1="' + y(g) + '" y2="' + y(g) + '" stroke="#EEF2F7"/><text x="' + (kiri - 6) + '" y="' + (y(g) + 4) + '" text-anchor="end">' + g + '</text>'; });
    data.forEach(function (d, i) {
      var cx = kiri + lebarKel * i + lebarKel / 2, bw = Math.min(18, lebarKel / 4);
      if (d.a !== null) s += '<rect x="' + (cx - bw - 3) + '" y="' + y(d.a) + '" width="' + bw + '" height="' + (H - bawah - y(d.a)) + '" rx="5" fill="#2563EB"><title>' + esc(d.label) + ' rata-rata ' + fmt.rata(d.a) + '</title></rect>';
      if (d.b !== null) s += '<rect x="' + (cx + 3) + '" y="' + y(d.b) + '" width="' + bw + '" height="' + (H - bawah - y(d.b)) + '" rx="5" fill="#B4C5FF"><title>' + esc(d.label) + ' tertinggi ' + fmt.angka(d.b) + '</title></rect>';
      s += '<text x="' + cx + '" y="' + (H - 8) + '" text-anchor="middle" style="font-weight:600">' + esc(d.label) + '</text>';
    });
    return s + '</svg>';
  },
  donat: function (persen, label, warna) {
    var r = 64, k = 2 * Math.PI * r, p = Math.max(0, Math.min(100, persen || 0));
    return '<div class="donat-wadah"><svg width="168" height="168" viewBox="0 0 168 168" role="img" aria-label="' + esc(label) + ' ' + p + '%"><circle cx="84" cy="84" r="' + r + '" fill="none" stroke="#EAF1FF" stroke-width="16"/><circle cx="84" cy="84" r="' + r + '" fill="none" stroke="' + (warna || '#2563EB') + '" stroke-width="16" stroke-linecap="round" stroke-dasharray="' + (k * p / 100) + ' ' + k + '" transform="rotate(-90 84 84)"/></svg><div class="tengah"><b>' + p + '%</b><small>' + esc(label) + '</small></div></div>';
  },
  mini: function (nilai, warna) {
    var v = (nilai || []).filter(function (x) { return x !== null && !isNaN(x); }); if (v.length < 2) v = [3, 5, 4, 6, 5, 7];
    var mn = Math.min.apply(null, v), mx = Math.max.apply(null, v), rg = mx - mn || 1;
    var pts = v.map(function (x, i) { return (i / (v.length - 1) * 80 + 2).toFixed(1) + ',' + (26 - (x - mn) / rg * 22).toFixed(1); }).join(' ');
    return '<svg class="mini" viewBox="0 0 84 30" aria-hidden="true"><polyline points="' + pts + '" fill="none" stroke="' + warna + '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }
};
function warnaBelum(p) { return p >= 50 ? 'merah' : p >= 25 ? 'oranye' : p > 0 ? '' : 'hijau'; }

/* =====================================================================
   KERANGKA APLIKASI (sidebar, kepala, nav bawah, pencarian, notifikasi)
   ===================================================================== */
/* Tabel bertanda .kartu-hp tampil sebagai kartu di layar HP. Setiap sel diberi label kolomnya
   (data-l) agar CSS bisa menulis judul kecil di kiri nilai. Dijalankan ulang setiap tabel berubah. */
var KartuHp = {
  tandai: function (tb) {
    var th = $$('thead th', tb), lbl = th.map(function (h) { return (h.textContent || '').replace(/[\u25B2\u25BC]/g, '').trim(); });
    th.forEach(function (h) { h.classList.toggle('hp-tampil', !!h.querySelector('input,button')); });
    var iu = tb.dataset.utama ? lbl.indexOf(tb.dataset.utama) : -1;
    if (iu < 0) lbl.some(function (l, i) { if (/^Nama/i.test(l)) { iu = i; return true; } return false; });
    $$('tbody tr', tb).forEach(function (tr) {
      var td = tr.children, n = String(td.length);
      if (td.length !== lbl.length || tr.dataset.hp === n) return;          // baris kosong (colspan) atau sudah ditandai
      tr.dataset.hp = n;
      for (var i = 0; i < td.length; i++) {
        var c = td[i]; c.removeAttribute('data-l'); c.classList.remove('hp-utama', 'hp-pil', 'hp-aksi', 'hp-sembunyi');
        if (c.querySelector('input[data-pil]')) c.classList.add('hp-pil');
        else if (i === iu) c.classList.add('hp-utama');
        else if (!lbl[i] || lbl[i] === 'Aksi') c.classList.add('hp-aksi');
        else if (lbl[i] === 'No') c.classList.add('hp-sembunyi');
        else {
          c.setAttribute('data-l', lbl[i]);
          if (!(c.childNodes.length === 1 && c.firstChild.className === 'hp-isi')) { var w = document.createElement('span'); w.className = 'hp-isi'; while (c.firstChild) w.appendChild(c.firstChild); c.appendChild(w); }
        }
      }
    });
  },
  pasang: function () {
    if (this._mo || !window.MutationObserver) return;
    var jadwal = 0, jalan = function () { jadwal = 0; $$('table.kartu-hp').forEach(KartuHp.tandai); };
    this._mo = new MutationObserver(function () { if (!jadwal) jadwal = requestAnimationFrame(jalan); });
    this._mo.observe(document.body, { childList: true, subtree: true });
  }
};

var Shell = {
  GRUP: { dashboard: 'Utama', 'absen-mapel': 'Utama', 'sts-nilai': 'STS / UTS', 'sts-absensi': 'STS / UTS', 'sts-leger': 'STS / UTS', 'sts-peringkat': 'STS / UTS', 'sts-raport': 'STS / UTS', nilai: 'SAS / UAS', capaian: 'SAS / UAS', absensi: 'SAS / UAS', leger: 'SAS / UAS', peringkat: 'SAS / UAS', raport: 'SAS / UAS', sampul: 'SAS / UAS', transkrip: 'Kelas XII', siswa: 'Administrasi', kurikulum: 'Administrasi', pengaturan: 'Administrasi' },
  pasang: function () {
    var b = App.boot, s = b.set, me = b.me;
    isiBody('<div id="muat"></div><div class="app">' +
      '<aside class="sidebar" aria-label="Navigasi utama"><div class="merek"><div class="logo">' + ikon('school', 'b') + '</div><div><b>E-Raport SMK</b><small>E-Raport ' + esc(b.periode.tahun) + '</small></div></div>' +
      '<div class="kartu-tahun"><div class="ik-wadah">' + ikon('calendar_month') + '</div><div><small>Tahun Ajaran · ' + esc(b.periode.semester) + '</small><b>' + esc(b.periode.tahun) + '</b></div></div>' +
      '<nav class="nav" id="navUtama"></nav><div class="bawah nav"><button class="keluar" data-keluar>' + ikon('logout') + '<span>Keluar</span></button></div></aside>' +
      '<div class="kolom-utama"><header class="kepala"><div class="merek-hp"><div class="logo">' + ikon('school') + '</div><div class="teks"><b>E-Raport SMK</b><small>' + esc(b.periode.tahun + ' · ' + b.periode.semester) + '</small></div></div>' +
      '<div class="cari" id="cari"><svg class="ik"><use href="#i-search"/></svg><input type="search" id="inCari" placeholder="Cari siswa, kelas, mapel, atau menu…" autocomplete="off" aria-label="Pencarian"><kbd>Ctrl K</kbd><div class="hasil-cari" id="hasilCari" hidden></div></div>' +
      '<div class="kanan"><button class="tombol-ikon" id="btnCariHp" aria-label="Cari" style="display:none">' + ikon('search') + '</button>' + Tema.tombol('tombol-ikon') + '<button class="tombol-ikon" id="btnNotif" aria-label="Pengingat">' + ikon('notifications') + '<span class="titik" id="titikNotif" hidden></span></button>' +
      '<button class="profil" id="btnProfil"><span class="avatar">' + esc(inisial(me.nama)) + '</span><span><b>' + esc(me.nama) + '</b><small>' + esc(me.peran.map(function (r) { return { guru: 'Guru Mapel', wali: 'Wali Kelas', admin: 'Administrator' }[r]; }).join(' & ')) + '</small></span>' + ikon('keyboard_arrow_down', 'k') + '</button></div></header>' +
      '<main id="isi" tabindex="-1"></main></div><nav class="navbawah" id="navBawah" aria-label="Navigasi bawah"></nav></div><div id="toast" aria-live="polite"></div>');
    if (window.innerWidth < 768) $('#btnCariHp').style.display = 'grid';
    this.gambarMenu();
    $('[data-keluar]').onclick = function () { Sesi.keluar(); };
    $('#btnProfil').onclick = function (e) { Shell.menuProfil(e.currentTarget); };
    $('#btnNotif').onclick = function (e) { Shell.notif(e.currentTarget); };
    $('#btnCariHp').onclick = function () { $('#cari').classList.add('buka'); $('#inCari').focus(); };
    Cari.pasang();
    Shell.niat();
    KartuHp.pasang();
  },
  gambarMenu: function () {
    var b = App.boot, grup = Shell.GRUP;
    var h = '', g0 = '';
    b.menu.forEach(function (m) { var g = grup[m.id]; if (g !== g0 && g !== 'Utama') h += '<div class="judul-grup">' + g + '</div>'; g0 = g; h += '<a href="#/' + m.id + '" data-menu="' + m.id + '" title="' + esc(m.judul || m.label) + '">' + ikon(m.ikon) + '<span>' + esc(m.label) + '</span></a>'; });
    $('#navUtama').innerHTML = h;
    var ada = b.menu.map(function (m) { return m.id; }), prioritas = ['sts-nilai', 'nilai'].concat(Sesi.punya('guru') ? ['absen-mapel'] : [], ['sts-raport', 'raport', 'capaian', 'sts-absensi', 'absensi', 'siswa', 'kurikulum', 'pengaturan']);   /* guru: absensi dipakai tiap pertemuan, jadi masuk navigasi bawah */
    var utama = ['dashboard'].concat(prioritas.filter(function (id) { return ada.indexOf(id) >= 0; }).slice(0, 3));
    var label = { dashboard: 'Dashboard', 'absen-mapel': 'Absensi', 'sts-nilai': 'Nilai STS', 'sts-absensi': 'Hadir STS', 'sts-leger': 'Leger STS', 'sts-peringkat': 'Rank STS', 'sts-raport': 'Raport STS', nilai: 'Nilai SAS', capaian: 'Capaian', absensi: 'Hadir SAS', leger: 'Leger', peringkat: 'Rank SAS', raport: 'Raport SAS', sampul: 'Cover', siswa: 'Siswa', kurikulum: 'Kurikulum', pengaturan: 'Atur' };
    $('#navBawah').innerHTML = utama.map(function (id) { var m = b.menu.filter(function (x) { return x.id === id; })[0]; return '<a href="#/' + id + '" data-menu="' + id + '" title="' + esc(m.judul || m.label) + '">' + ikon(m.ikon) + '<span>' + (label[id] || m.label) + '</span></a>'; }).join('') + '<button id="btnLainnya">' + ikon('more_horiz') + '<span>Lainnya</span></button>';
    $('#btnLainnya').onclick = function () { Shell.laci(); };
    if (this._aktif) this.aktifkan(this._aktif);
  },
  aktifkan: function (id) { this._aktif = id; $$('[data-menu]').forEach(function (a) { a.classList.toggle('aktif', a.dataset.menu === id); }); },
  laci: function () {
    var b = App.boot, l = document.createElement('div'); l.className = 'laci';
    var me = b.me, g0 = '', menu = b.menu.map(function (m) { var g = Shell.GRUP[m.id], h = (g !== g0 && g !== 'Utama' ? '<div class="judul-grup">' + g + '</div>' : ''); g0 = g; return h + '<a href="#/' + m.id + '" class="' + (Shell._aktif === m.id ? 'aktif' : '') + '">' + ikon(m.ikon) + '<span>' + esc(m.label) + '</span></a>'; }).join('');
    l.innerHTML = '<div class="isi" role="dialog" aria-label="Menu lainnya"><div class="laci-kepala"><div class="merek"><div class="logo">' + ikon('school', 'b') + '</div><div><b>E-Raport SMK</b><small>' + esc(App.boot.set.NAMA_SINGKAT || 'SMK Media Informatika') + '</small></div></div><button class="tombol-ikon" data-tutup aria-label="Tutup menu">' + ikon('close') + '</button></div>' +
      '<div class="laci-profil"><span class="avatar">' + esc(inisial(me.nama)) + '</span><div><b>' + esc(me.nama) + '</b><small>' + esc(b.periode.tahun + ' · Semester ' + b.periode.semester) + '</small></div></div>' +
      '<nav class="nav">' + menu + '<div class="judul-grup">Akun</div><button data-profil>' + ikon('key') + '<span>Ganti password</span></button><button class="keluar" data-keluar>' + ikon('logout') + '<span>Keluar</span></button></nav></div>';
    l.addEventListener('click', function (e) { if (e.target === l || e.target.closest('a') || e.target.closest('[data-tutup]')) l.remove(); if (e.target.closest('[data-keluar]')) { l.remove(); Sesi.keluar(); } if (e.target.closest('[data-profil]')) { l.remove(); Profil.gantiSandi(); } });
    document.body.appendChild(l);
  },
  muncul: function (jangkar, html, lebar) {
    $$('.menu-muncul').forEach(function (m) { m.remove(); });
    var r = jangkar.getBoundingClientRect(), m = document.createElement('div'); m.className = 'menu-muncul'; m.innerHTML = html;
    m.style.top = (r.bottom + 8 + window.scrollY) + 'px'; m.style.right = Math.max(10, window.innerWidth - r.right) + 'px'; if (lebar) m.style.width = lebar + 'px';
    document.body.appendChild(m);
    setTimeout(function () { var tutup = function (e) { if (!m.contains(e.target)) { m.remove(); document.removeEventListener('click', tutup); } }; document.addEventListener('click', tutup); }, 0);
    m.addEventListener('click', function (e) { if (e.target.closest('a,button')) setTimeout(function () { m.remove(); }, 0); });
    return m;
  },
  menuProfil: function (j) {
    var me = App.boot.me;
    var m = this.muncul(j, '<div class="info"><b>' + esc(me.nama) + '</b><small>' + esc(me.username || '') + (me.email ? ' · ' + esc(me.email) : '') + '</small></div><hr>' +
      '<button data-k="sandi">' + ikon('key') + ' Ganti password</button><button data-k="segar">' + ikon('refresh') + ' Segarkan data</button><hr><button data-k="keluar" style="color:var(--merah)">' + ikon('logout') + ' Keluar</button>' +
      '<hr><div class="info"><small>Versi ' + VERSI + (DEMO ? ' · Mode demo' : (API.versiServer ? ' · Server ' + esc(API.versiServer) + ' · ' + API.lastMs + ' ms' : '')) + '</small></div>');
    m.addEventListener('click', function (e) {
      var k = e.target.closest('[data-k]'); if (!k) return;
      if (k.dataset.k === 'sandi') Profil.gantiSandi();
      if (k.dataset.k === 'keluar') Sesi.keluar();
      if (k.dataset.k === 'segar') { Data.hapusSemua(); Q('auth.boot', {}, { paksa: true }).then(function (b) { Sesi.terapkanBoot(b); Shell.gambarMenu(); Router.muatUlang(); toast('Data disegarkan dari server.'); }).catch(galatToast); }
    });
  },
  notif: function (j) {
    var list = Pengingat.daftar();
    this.muncul(j, '<div class="info"><b>Pengingat</b><small>Dihitung dari data terbaru</small></div><hr>' + (list.length ? '<div class="pengingat" style="padding:4px">' + list.map(Pengingat.html).join('') + '</div>' : '<div class="info"><small>Tidak ada pengingat. Semua beres. ✓</small></div>'), 340);
  },
  niat: function () {                                       // prefetch saat kursor/jari mendekati menu
    var niat = {};
    ['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
      document.addEventListener(ev, function (e) {
        var a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a || !App.boot) return;
        var r = a.getAttribute('href').slice(2).split('?'), id = r[0], d = Halaman[id];
        if (!d || !d.muat || Date.now() - (niat[a.getAttribute('href')] || 0) < 30000) return;
        niat[a.getAttribute('href')] = Date.now();
        var q = {}; (r[1] || '').split('&').forEach(function (x) { if (x) { var p = x.split('='); q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ''); } });
        try { Data.prefetch(d.muat(q), true); } catch (er) { }
      }, { passive: true });
    });
  },
  prefetchPeran: function () {
    var daftar = [];
    App.boot.menu.slice(0, 6).forEach(function (m) { var d = Halaman[m.id]; if (d && d.muat) try { daftar = daftar.concat(d.muat({})); } catch (e) { } });
    Data.prefetch(daftar);
  }
};

/* ---------- pengingat (dari data dashboard yang sudah ada di cache) */
var Pengingat = {
  daftar: function () {
    var out = [], g = Data.ada('dash.guru', {}), w = Data.ada('dash.wali', {}), a = Data.ada('dash.admin', {});
    if (g) { if (g.kartu.belum) out.push({ ik: 'edit_note', w: 'w-oranye', judul: g.kartu.belum + ' nilai belum lengkap', sub: 'Lengkapi tugas, UH, STS, dan SAS', ke: '#/nilai' }); if (g.kartu.cpBelum) out.push({ ik: 'fact_check', w: 'w-ungu', judul: 'Lengkapi ' + g.kartu.cpBelum + ' capaian', sub: g.cpBelum.slice(0, 2).join(', '), ke: '#/capaian' }); }
    if (w && w.kelas) { if (w.kartu.absen < w.kartu.siswa) out.push({ ik: 'event_available', w: 'w-oranye', judul: (w.kartu.siswa - w.kartu.absen) + ' absensi belum diisi', sub: 'Kelas ' + w.kelas, ke: '#/absensi' }); }
    if (a) { if (a.kartu.cpBelum) out.push({ ik: 'warning', w: 'w-oranye', judul: a.kartu.cpBelum + ' capaian belum lengkap', sub: 'Mapel × tingkat tanpa deskripsi', ke: '#/capaian' }); if (a.statusPerlu) out.push({ ik: 'edit_note', w: 'w-merah', judul: a.statusPerlu + ' mapel belum tuntas dinilai', sub: 'Lihat status input di dashboard', ke: '#/dashboard' }); }
    var bt = App.boot && App.boot.set.BATAS_INPUT; if (bt) { var sisa = Math.ceil((new Date(bt + 'T23:59:59') - new Date()) / 864e5); if (sisa >= 0 && sisa <= 7) out.unshift({ ik: 'schedule', w: 'w-merah', judul: 'Batas input nilai ' + (sisa === 0 ? 'hari ini' : sisa + ' hari lagi'), sub: fmt.tgl(bt, true), ke: '#/nilai' }); }
    var t = $('#titikNotif'); if (t) t.hidden = !out.length;
    return out;
  },
  html: function (p) { return '<a href="' + p.ke + '"><span class="ik-wadah ' + p.w + '">' + ikon(p.ik) + '</span><span><b>' + esc(p.judul) + '</b><small>' + esc(p.sub || '') + '</small></span>' + ikon('chevron_right', 'k') + '</a>'; }
};

/* ---------- pencarian global (Ctrl+K) */
var Cari = {
  data: null,
  pasang: function () {
    var inp = $('#inCari'), box = $('#hasilCari'), sorot = 0;
    var muat = function () { if (Cari.data) return; Q('cari.indeks', {}).then(function (d) { Cari.data = d; if (inp.value) cari(); }).catch(function () { }); };
    var cari = function () {
      var q = inp.value.trim().toLowerCase(); if (!q) { box.hidden = true; return; }
      var b = App.boot, h = '', n = 0, tambah = function (grup, items) { if (!items.length) return; h += '<div class="grup">' + grup + '</div>' + items.join(''); n += items.length; };
      tambah('Menu', b.menu.filter(function (m) { return ((m.judul || m.label) + ' ' + m.label + ' ' + (Shell.GRUP[m.id] || '')).toLowerCase().indexOf(q) >= 0; }).slice(0, 5).map(function (m) { return '<a href="#/' + m.id + '">' + ikon(m.ikon) + esc(m.judul || m.label) + '</a>'; }));
      tambah('Kelas', b.kelas.filter(function (k) { return k.nama.toLowerCase().indexOf(q) >= 0; }).slice(0, 5).map(function (k) { var ke = Sesi.punya('admin') || b.wali.indexOf(k.nama) >= 0 ? Router.url('leger', { kelas: k.nama }) : Router.url('nilai', { kelas: k.nama }); return '<a href="' + ke + '">' + ikon('school') + esc(k.nama) + '<small>Wali: ' + esc(k.waliNama || '–') + '</small></a>'; }));
      tambah('Mata pelajaran', b.mapel.filter(function (m) { return (m.nama + ' ' + m.kode).toLowerCase().indexOf(q) >= 0; }).slice(0, 5).map(function (m) { return '<a href="' + Router.url(Sesi.punya('guru') || Sesi.punya('admin') ? 'capaian' : 'leger', { mapel: m.kode }) + '">' + ikon('menu_book') + esc(m.nama) + '<small>' + esc(m.kode) + '</small></a>'; }));
      if (Cari.data) tambah('Siswa', Cari.data.siswa.filter(function (s) { return s.n.toLowerCase().indexOf(q) >= 0 || String(s.s).indexOf(q) >= 0; }).slice(0, 8).map(function (s) {
        var ke = s.a === 'admin' ? Router.url('raport', { kelas: s.k, nisn: s.s }) : s.a === 'wali' ? Router.url('raport', { kelas: s.k, nisn: s.s }) : Router.url('nilai', { kelas: s.k });
        return '<a href="' + ke + '">' + ikon('person') + esc(s.n) + '<small>' + esc(s.k) + ' · ' + esc(s.s) + '</small></a>'; }));
      else h += '<div class="grup">Memuat data siswa…</div>';
      box.innerHTML = n ? h : '<div class="grup">Tidak ada hasil untuk "' + esc(q) + '"</div>' + h; box.hidden = false; sorot = 0; var a = $$('a', box); if (a[0]) a[0].classList.add('sorot');
    };
    inp.addEventListener('focus', muat);
    inp.addEventListener('input', debounce(cari, 80));
    inp.addEventListener('keydown', function (e) {
      var a = $$('a', box); if (e.key === 'Escape') { inp.blur(); box.hidden = true; $('#cari').classList.remove('buka'); return; }
      if (!a.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); a[sorot].classList.remove('sorot'); sorot = (sorot + (e.key === 'ArrowDown' ? 1 : -1) + a.length) % a.length; a[sorot].classList.add('sorot'); a[sorot].scrollIntoView({ block: 'nearest' }); }
      if (e.key === 'Enter') { e.preventDefault(); location.hash = a[sorot].getAttribute('href'); inp.value = ''; box.hidden = true; inp.blur(); $('#cari').classList.remove('buka'); }
    });
    box.addEventListener('click', function (e) { if (e.target.closest('a')) { inp.value = ''; box.hidden = true; $('#cari').classList.remove('buka'); } });
    document.addEventListener('click', function (e) { if (!$('#cari').contains(e.target) && e.target.id !== 'btnCariHp' && !e.target.closest('#btnCariHp')) { box.hidden = true; $('#cari').classList.remove('buka'); } });
    document.addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (window.innerWidth < 768) $('#cari').classList.add('buka'); inp.focus(); } });
  }
};

/* ---------- profil */
var Profil = {
  gantiSandi: function () {
    modal({ judul: 'Ganti password', isi: '<form class="grid" onsubmit="return false">' + bidang({ nama: 'lama', label: 'Password lama', jenis: 'password', atribut: 'autocomplete="current-password"' }) +
      bidang({ nama: 'baru', label: 'Password baru', jenis: 'password', bantu: 'Minimal 8 karakter, berisi huruf dan angka.', atribut: 'autocomplete="new-password"' }) + bidang({ nama: 'ulang', label: 'Ulangi password baru', jenis: 'password', atribut: 'autocomplete="new-password"' }) + '</form>',
      aksi: [{ label: 'Batal', kelas: 'hantu' }, { label: 'Simpan password', kelas: 'utama', klik: function (m) {
        var f = bacaForm(m.el); if (f.baru !== f.ulang) { tampilGalat(m.el, { ulang: 'Tidak sama dengan password baru.' }); return; }
        return simpanForm(m.el, function () { return T('auth.gantiSandi', { lama: f.lama, baru: f.baru }).then(function (d) { API.token = d.token; Sesi.simpanToken(d.token); m.tutup(); toast('Password berhasil diganti.'); }); });
      } }] });
  }
};

/* =====================================================================
   BOOT APLIKASI
   ===================================================================== */
function mulaiApp() {
  Shell.pasang();
  if (!location.hash || location.hash === '#' || location.hash === '#/') history.replaceState(null, '', '#/dashboard');
  Router.tampilkan();
  setTimeout(function () { Shell.prefetchPeran(); Pengingat.daftar(); }, 300);
  API.hangatkan('app');
}
function boot() {
  Tema.pasang();
  if (Sesi.muat()) {
    var lama = Sesi.bootTersimpan();
    if (lama) {                                              // F5: tampil seketika dari boot tersimpan, segarkan diam-diam
      Sesi.terapkanBoot(lama); Data.pulihkanSesi(); mulaiApp();
      API.panggil('auth.boot', {}, { diam: true }).then(function (b) {
        Data.c[Data.kunci('auth.boot', {})] = { d: b, t: Date.now(), h: hashData(b) };
        if (hashData(b) !== hashData(lama)) { Sesi.terapkanBoot(b); Shell.gambarMenu(); Router.segarkanDiam(); }
      }).catch(function (er) { if (er.code === 'AUTH_REQUIRED') Sesi.berakhir(er.message); });
      return;
    }
    isiBody('<div class="layar-masuk"><div class="kerangka" style="width:min(440px,100%)"><i style="height:380px"></i></div></div><div id="toast"></div>');
    Q('auth.boot', {}).then(function (b) { Sesi.terapkanBoot(b); mulaiApp(); }).catch(function (er) { if (er.code !== 'AUTH_REQUIRED') { Masuk.tampil(); galatToast(er); } });
    return;
  }
  Masuk.tampil();
}
if (document.readyState === 'complete') setTimeout(boot, 0); else document.addEventListener('DOMContentLoaded', boot);   // tunggu semua skrip defer
if ('serviceWorker' in navigator && location.protocol === 'https:' && !DEMO) window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () { }); });
