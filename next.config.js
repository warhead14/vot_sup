/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Убеждаемся, что CSS компилируется
  experimental: {
    optimizeCss: false,
    serverComponentsExternalPackages: ['better-sqlite3'],
  },
  webpack: (config) => {
    config.externals.push({
      'better-sqlite3': 'commonjs better-sqlite3',
    });
    return config;
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
};

module.exports = nextConfig;
