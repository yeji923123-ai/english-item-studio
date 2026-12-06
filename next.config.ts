import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // 개발 서버를 localhost가 아닌 내부망 IP(예: http://10.x.x.x:3000)로 열어도
  // 클라이언트 JS/HMR이 차단되지 않도록 사설 IP 대역을 허용합니다.
  allowedDevOrigins: ["10.*.*.*", "192.168.*.*", "172.*.*.*"],
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
