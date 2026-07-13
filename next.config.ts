import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Puppeteer از Chromium داخلی برای رندر PDF استفاده می‌کند؛
  // این پکیج باید سمت سرور اجرا شود، نه در باندل کلاینت.
  serverExternalPackages: ["puppeteer", "exceljs"],
};

export default nextConfig;
