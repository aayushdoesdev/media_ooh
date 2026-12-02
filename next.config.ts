import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // v40: PGlite (the local database when DATABASE_URL is not set) loads its own WebAssembly files, so it is not bundled.
  serverExternalPackages: ["@electric-sql/pglite"],
  experimental: {
    // v39: vinext applies this limit to every multipart POST before it routes the request, so without it any upload
    // over 1 MB was refused with "Payload Too Large", even by API routes that allow more (/api/uploads 25 MB, the home
    // opening video 40 MB). The routes keep their own, smaller limits.
    serverActions: { bodySizeLimit: "41mb" },
  },
};

export default nextConfig;
