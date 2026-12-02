import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // v40: PGlite (the local database when DATABASE_URL is not set) loads its own WebAssembly files, so it is not bundled.
  serverExternalPackages: ["@electric-sql/pglite"],
  experimental: {
    // v39: added for vinext, which applied this limit to every multipart POST. v40: plain Next applies it to server
    // actions only; the API routes keep their own limits (/api/uploads 25 MB, the opening video 40 MB), and on Vercel
    // files over 4 MB go straight to Blob (app/lib/upload-client.ts).
    serverActions: { bodySizeLimit: "41mb" },
  },
};

export default nextConfig;
