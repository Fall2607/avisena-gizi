import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      // Foto nota maksimal 5 MB + overhead form data
      bodySizeLimit: "6mb",
    },
  },
  serverExternalPackages: ["exceljs"],
};

export default nextConfig;

