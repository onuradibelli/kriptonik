/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  distDir: 'dist',
  images: {
    unoptimized: true,
  },
  trailingSlash: true,
  eslint: {
    // Rapor P1-6: ESLint yapılandırması eklendi — artık build'de çalışsın (0 hata hedefi korunur)
    ignoreDuringBuilds: false,
  },
};

export default nextConfig;
