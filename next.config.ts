import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: [
    "exceljs",
    "pdfmake",
    "@foliojs-fork/fontkit",
  ],

  outputFileTracingExcludes: {
    "*": [
      "uploads/**",
      "src/fonts/**",
    ],
  },

  // تنظیمات امنیتی برای تولید
  poweredByHeader: false,

  // تصاویر
  images: {
    remotePatterns: [],
  },

  // فشرده‌سازی پاسخ‌ها
  compress: true,
};

export default nextConfig;