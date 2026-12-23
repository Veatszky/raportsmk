/* Dijalankan otomatis sebelum "next build".
   Bila Environment Variable GAS_API_URL diisi di Vercel, public/js/config.js ditulis ulang dengan URL itu.
   Bila kosong, config.js dibiarkan apa adanya (isi manual di berkasnya). */
const fs = require('fs');
const path = require('path');

const url = (process.env.GAS_API_URL || '').trim();
const berkas = path.join(__dirname, '..', 'public', 'js', 'config.js');

if (!url) {
  console.log('[config] GAS_API_URL kosong: public/js/config.js dipakai apa adanya.');
  process.exit(0);
}
if (!/^https:\/\/script\.google\.com\/(a\/macros\/[^/]+|macros)\/s\/[^/]+\/exec$/.test(url)) {
  console.error('[config] GAS_API_URL tidak valid. Harus berbentuk https://script.google.com/macros/s/XXXX/exec');
  process.exit(1);
}
const isi = '/* Ditulis otomatis saat build dari Environment Variable GAS_API_URL. */\n' +
  'window.CONFIG = {\n  GAS_API_URL: ' + JSON.stringify(url) + ',\n  USE_MOCK: false\n};\n';
fs.writeFileSync(berkas, isi);
console.log('[config] public/js/config.js ditulis dari GAS_API_URL.');
