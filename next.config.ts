import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,

  // Keamanan: header respons tingkat aplikasi (defense-in-depth).
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-DNS-Prefetch-Control", value: "off" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
          {
            key: "Content-Security-Policy",
            value:
              "default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https:; connect-src 'self' https://rrblgddxkrylakuynswz.supabase.co https://unpkg.com https://cdn.jsdelivr.net; frame-src 'self' https://rrblgddxkrylakuynswz.supabase.co; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
          },
        ],
      },
    ];
  },

  turbopack: {
    rules: {
      "globals.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },

  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "rrblgddxkrylakuynswz.supabase.co",
        pathname: "/storage/v1/object/public/univ-logo/**", 
      },
      {
        protocol: "https",
        hostname: "rrblgddxkrylakuynswz.supabase.co",
        pathname: "/storage/v1/object/public/pemateri/**",
      },
      {
        protocol: "https",
        hostname: "rrblgddxkrylakuynswz.supabase.co",
        pathname: "/storage/v1/object/public/lembaga/**",
      },
      {
        protocol: "https",
        hostname: "rrblgddxkrylakuynswz.supabase.co",
        pathname: "/storage/v1/object/public/news/**",
      },
      {
        protocol: "https",
        hostname: "rrblgddxkrylakuynswz.supabase.co",
        pathname: "/storage/v1/object/public/Program/Thumbnail/**",
      },
    ],
  },
};

export default nextConfig;