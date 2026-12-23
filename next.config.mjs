/** E-Raport SMK di Vercel (Next.js).
 *  Aplikasinya tetap berkas statis di folder public/ (sama persis dengan versi GitHub Pages).
 *  Next.js hanya menyajikannya: alamat "/" diarahkan ke public/index.html tanpa mengubah URL. */
/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,
  poweredByHeader: false,
  async rewrites() {
    return {
      beforeFiles: [{ source: '/', destination: '/index.html' }],
    };
  },
  async headers() {
    const tanpaCache = [{ key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' }];
    return [
      // berkas pembuka & service worker selalu diambil baru, supaya versi baru langsung terpakai
      { source: '/', headers: tanpaCache },
      { source: '/index.html', headers: tanpaCache },
      { source: '/js/config.js', headers: tanpaCache },
      { source: '/sw.js', headers: [...tanpaCache, { key: 'Service-Worker-Allowed', value: '/' }] },
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ];
  },
};

export default nextConfig;
