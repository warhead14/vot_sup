/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Убеждаемся, что CSS компилируется
  experimental: {
    optimizeCss: false,
  },
};

module.exports = nextConfig;
