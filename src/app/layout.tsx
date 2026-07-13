import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

// فونت متغیر وزیرمتن (یک فایل، تمام وزن‌ها از ۱۰۰ تا ۹۰۰)
// Next.js این فونت را در زمان build خودکار بهینه و self-host می‌کند.
const vazirmatn = localFont({
  src: "../fonts/Vazirmatn[wght].woff2",
  variable: "--font-vazirmatn",
  display: "swap",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: "سامانه ثبت هزینه‌های روزانه",
  description: "مدیریت و تحلیل هزینه‌های شخصی به زبان فارسی",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fa" dir="rtl" data-scroll-behavior="smooth" className={vazirmatn.variable}>
      <body className="font-sans antialiased bg-background text-foreground">
        {children}
      </body>
    </html>
  );
}
