import type { NextConfig } from "next";

const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

const config: NextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  images: { qualities: [75, 95] },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        source: "/downloads/SoundiSetup-7.0.exe",
        headers: [{
          key: "Content-Disposition",
          value: 'attachment; filename="SoundiSetup-7.0.exe"',
        }],
      },
    ];
  },
};

export default config;
