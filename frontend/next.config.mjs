/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  experimental: {
    proxyTimeout: 600000, // 10 minutes for long EVO2 generation
  },
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: 'http://127.0.0.1:5536/api/:path*',
      },
      {
        source: '/health',
        destination: 'http://127.0.0.1:5536/health',
      },
    ];
  },
};

export default nextConfig;
