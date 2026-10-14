import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: false,
  turbopack: {
    root: __dirname,
  },
  // Agar Next.js pakai root saintek-landing saat ada banyak lockfile (mis. di folder skripsi)
  images: {
    // Perlu agar next/image bisa fetch dari Strapi di localhost (127.0.0.1)
    dangerouslyAllowLocalIP: true,
    remotePatterns: [
      // Strapi lokal (dev) — localhost dan 127.0.0.1 agar server-side fetch jalan
      {
        protocol: "http",
        hostname: "localhost",
        port: "1337",
        pathname: "/**",
      },
      {
        protocol: "http",
        hostname: "127.0.0.1",
        port: "1337",
        pathname: "/**",
      },
      // Strapi production (cms.saintekmu.ac.id)
      {
        protocol: "https",
        hostname: "cms.saintekmu.ac.id",
        pathname: "/**",
      },
      // Strapi Cloud (hostname spesifik + wildcard)
      {
        protocol: "https",
        hostname: "kind-dinosaurs-ea7b5c91fa.strapiapp.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "**.strapiapp.com",
        pathname: "/**",
      },
      // Strapi dari env (ditambah otomatis saat build)
      ...(process.env.NEXT_PUBLIC_STRAPI_URL
        ? (() => {
          const u = new URL(process.env.NEXT_PUBLIC_STRAPI_URL);
          const base = {
            pathname: "/**" as const,
            hostname: u.hostname,
          };
          // Skip jika sudah ada di list di atas
          if (u.hostname === "cms.saintekmu.ac.id" || u.hostname.endsWith(".strapiapp.com")) return [];
          if (u.protocol === "https:") {
            return [{ protocol: "https" as const, ...base }];
          }
          if (u.port && u.port !== "80") {
            return [{ protocol: "http" as const, ...base, port: u.port }];
          }
          return [{ protocol: "http" as const, ...base }];
        })()
        : []),
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
