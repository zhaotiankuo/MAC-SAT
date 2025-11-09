import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    // 明确指定当前项目为工作根目录，保证静态资源从 next-app/public 提供
    root: __dirname,
  },
};

export default nextConfig;
