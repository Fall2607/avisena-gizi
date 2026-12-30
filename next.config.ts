import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      // Foto nota maksimal 5 MB + overhead form data
      bodySizeLimit: "6mb",
      // Izinkan Server Actions dari domain production di balik proxy Cloudflare + Coolify
      allowedOrigins: ["cimahi-gizi.avisenahospitals.com"],
    },
  },
  serverExternalPackages: ["exceljs"],
};

export default nextConfig;

