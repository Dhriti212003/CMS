import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Images are served and already WebP-optimized via /api/media/[id]
    unoptimized: true,
  },
  serverExternalPackages: ["mongoose", "sharp", "bcryptjs"],
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
