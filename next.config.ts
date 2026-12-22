import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    unoptimized: true,
  },
  webpack: (config) => {
    // tesseract.js optional Node fallback cleanly ignored in client bundles
    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
      path: false,
    };
    return config;
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            // Allow Voqalize WebAssembly avatar runtime from cdn.voqalize.com
            key: "Content-Security-Policy-Report-Only",
            value:
              "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' https://cdn.voqalize.com https://unpkg.com; connect-src 'self' https://cdn.voqalize.com https://signal.voqalize.com https://app.voqalize.com https://*.supabase.co wss:; img-src 'self' data: blob: https://cdn.voqalize.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; worker-src 'self' blob:; media-src 'self' blob:;",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
