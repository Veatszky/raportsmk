/* =====================================================================
   demo.js · Adaptor mode demo (dimuat HANYA bila mode demo aktif).
   Menjalankan logika yang sama persis dengan server (js/logika.js)
   memakai database di memori + localStorage, latensi buatan 84–140 ms.
   Data demo adalah data contoh fiktif, bukan data siswa sungguhan.
   ===================================================================== */
var Demo = (function () {
  var KUNCI = 'eraport-demo-v8', st = null, siapP = null, simpanT = null;
  function muatSkrip(src) { return new Promise(function (ok, gagal) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { gagal(new Error('Gagal memuat ' + src)); }; document.head.appendChild(s); }); }
  function hashTeks(s) { var h1 = 0x811c9dc5, h2 = 0x01000193; for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619); h2 = Math.imul(h2 ^ c, 2246822519) ^ (h2 >>> 13); } return (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36); }
  function b64(s) { return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return decodeURIComponent(escape(atob(s))); }
  function simpan() { clearTimeout(simpanT); simpanT = setTimeout(function () { try { localStorage.setItem(KUNCI, JSON.stringify(st)); } catch (e) { } }, 250); }
  function tabel(t) { return st.db[t]; }
  var DB = {
    tabs: function () { return Object.keys(st.db); },
    ada: function (t) { return !!st.db[t]; },
    all: function (t) { return tabel(t).rows.filter(function (r) { return !r.__kosong; }); },
    get: function (t, id) { var T = tabel(t), kf = T.head.indexOf('id') >= 0 ? 'id' : T.head[0]; for (var i = 0; i < T.rows.length; i++) if (!T.rows[i].__kosong && String(T.rows[i][kf]) === String(id)) return T.rows[i]; return null; },
    insert: function (t, rows) { var T = tabel(t); rows.forEach(function (r) { var o = {}; T.head.forEach(function (h) { o[h] = r[h] === undefined ? '' : r[h]; }); T.rows.push(o); }); },
    update: function (t, id, patch) { var r = DB.get(t, id); if (!r) throw new Error('Baris ' + id + ' tidak ada di ' + t); Object.keys(patch).forEach(function (k) { if (tabel(t).head.indexOf(k) >= 0) r[k] = patch[k]; }); },
    hapus: function (t, id) { var r = DB.get(t, id); if (r) { Object.keys(r).forEach(function (k) { r[k] = ''; }); r.__kosong = true; } },
    pastikan: function (t, head) { if (!st.db[t]) st.db[t] = { head: head.slice(), rows: [] }; else head.forEach(function (h) { if (st.db[t].head.indexOf(h) < 0) st.db[t].head.push(h); }); }
  };
  function pasangEnv() {
    CC.env = {
      db: DB,
      kunci: function (fn) { var cadangan = JSON.stringify(st.db); CC._m = {}; try { var r = fn(); simpan(); return r; } catch (e) { st.db = JSON.parse(cadangan); throw e; } },
      now: function () { return new Date(); },
      uuid: function () { return (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)); },
      hmac: function (s) { return hashTeks(st.rahasia.SESSION_SECRET + '|' + s); },
      hashPass: function (p, salt) { return hashTeks(salt + '|' + p + '|' + salt); },
      b64: b64, unb64: unb64,
      rahasia: { get: function (k) { return st.rahasia[k] || ''; }, set: function (k, v) { st.rahasia[k] = String(v); simpan(); }, del: function (k) { delete st.rahasia[k]; simpan(); } },
      cache: { get: function (k) { var c = st.cache[k]; return c && c.x > Date.now() ? c.v : null; }, put: function (k, v, ttl) { st.cache[k] = { v: String(v), x: Date.now() + ttl * 1000 }; } },
      simpanBerkas: function (jalur, nama) { return 'demo-' + hashTeks(jalur.join('/') + nama); },
      verifikasiGoogle: function () { throw CC.galat('VALIDATION', 'Login Google tidak tersedia di mode demo.'); },
      logGalat: function (a, e) { console.error('[demo] ' + a, e); }
    };
  }
  function benih() {
    var tahun = '2026/2027', smt = 'Ganjil';
    st = { db: {}, rahasia: { SESSION_SECRET: hashTeks(String(Math.random()) + Date.now()), EMERGENCY_USER: 'darurat' }, cache: {} };
    pasangEnv();
    Object.keys(CC.SKEMA).forEach(function (t) { if (!/_[PM]$/.test(t)) DB.pastikan(t, CC.SKEMA[t]); });
    var d = CC.contohData(tahun, smt, 12), per = { kode: tahun.replace('/', '-') + '_' + smt };
    DB.pastikan('Nilai_' + per.kode, CC.SKEMA.Nilai_P); DB.pastikan('Raport_' + per.kode, CC.SKEMA.Raport_P); DB.pastikan('STS_' + per.kode, CC.SKEMA.STS_P); DB.pastikan('Absen_' + per.kode, CC.SKEMA.Absen_P);
    DB.insert('Mapel', d.mapel); DB.insert('Kelas', d.kelas); DB.insert('Pengguna', d.pengguna); DB.insert('Penugasan', d.penugasan); DB.insert('Siswa', d.siswa);
    DB.insert('CapaianPembelajaran', d.cp); DB.insert('Agenda', d.agenda); DB.insert('Nilai_' + per.kode, d.nilai); DB.insert('Raport_' + per.kode, d.raport); DB.insert('STS_' + per.kode, d.sts); DB.insert('Absen_' + per.kode, d.absen); DB.insert('Transkrip', d.transkrip);
    DB.insert('Pengaturan', [{ id: 'TAHUN_AKTIF', kunci: 'TAHUN_AKTIF', nilai: tahun }, { id: 'SEMESTER_AKTIF', kunci: 'SEMESTER_AKTIF', nilai: smt }, { id: 'BATAS_INPUT', kunci: 'BATAS_INPUT', nilai: d.batasInput },
      { id: 'TELP', kunci: 'TELP', nilai: '(021) 5467890' }, { id: 'WEBSITE', kunci: 'WEBSITE', nilai: 'www.smkmediainformatika.sch.id' }, { id: 'KEPSEK', kunci: 'KEPSEK', nilai: 'Drs. H. Ahmad Fauzi, M.Pd.' }, { id: 'NIP_KEPSEK', kunci: 'NIP_KEPSEK', nilai: '19680512 199403 1 008' }]);
    var salt = 'demo-salt'; d.pengguna.forEach(function (u) { st.rahasia['PW_' + u.id] = salt + '$' + CC.env.hashPass('demo12345', salt); });
    st.rahasia.EMERGENCY_SALT = salt; st.rahasia.EMERGENCY_PASS_HASH = CC.env.hashPass('demo12345', salt);
    simpan();
  }
  function init() {
    try { var raw = localStorage.getItem(KUNCI); if (raw) st = JSON.parse(raw); } catch (e) { st = null; }
    if (st && st.db && st.db.Pengguna) pasangEnv(); else benih();
  }
  function jalankan(req) {
    if (req.action === 'batch') {
      var calls = (req.payload && req.payload.calls) || [];
      return { ok: true, data: calls.slice(0, 10).map(function (c) { var a = CC.A[c.action]; if (!a || a.tulis) return { ok: false, error: { code: 'VALIDATION', message: 'Batch hanya untuk aksi baca.' } }; return CC.handle({ action: c.action, token: req.token, payload: c.payload || {} }); }) };
    }
    var p = req.payload || {}, sesudah = p._sesudah; delete p._sesudah; delete p._fresh;
    var res = CC.handle(req);
    if (res.ok && sesudah) { var tok = res.tokenBaru || (res.data && res.data.token) || req.token; res.sesudah = sesudah.slice(0, 6).map(function (c) { var a = CC.A[c[0]]; if (!a || a.tulis) return { ok: false, error: { code: 'VALIDATION', message: '_sesudah hanya untuk aksi baca.' } }; return CC.handle({ action: c[0], token: tok, payload: c[1] || {} }); }); }
    return res;
  }
  return {
    siap: function () { if (!siapP) siapP = (window.CC && CC.handle ? Promise.resolve() : muatSkrip('js/logika.js?v=' + VERSI)).then(init); return siapP; },
    kirim: function (req) {
      var t0 = performance.now(), salinan = JSON.parse(JSON.stringify(req));
      return jeda(84 + Math.random() * 56).then(function () {
        var res = jalankan(salinan); res = JSON.parse(JSON.stringify(res)); res.ms = Math.round(performance.now() - t0); res.v = CC.VERSI + '-demo'; return res;
      });
    },
    reset: function () { try { localStorage.removeItem(KUNCI); } catch (e) { } }
  };
})();
