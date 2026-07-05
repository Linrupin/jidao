/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // 生产部署在 http://47.100.44.56/fund/ 路径下
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || '',
};

export default nextConfig;
