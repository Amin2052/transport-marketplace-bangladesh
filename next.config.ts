import type { NextConfig } from "next";

const extraOrigins = (process.env.ALLOWED_ORIGINS ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const previewHosts = [
  "localhost:3000",
  "127.0.0.1:3000",
  "pv-d5b6e4d54e5a-a37l-ca7eeefc-42bb-4dd6-9761-d69f1604dbc0.freebuff.site",
  "y2wu2gh0i5-3000.agent37.app",
];

const allowedOrigins = [...new Set([...previewHosts, ...extraOrigins])];

const nextConfig: NextConfig = {
  experimental: {
    serverActions: { bodySizeLimit: "8mb", allowedOrigins },
  },
  allowedDevOrigins: allowedOrigins,
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "geolocation=(self)" },
        ],
      },
    ];
  },
};

export default nextConfig;
