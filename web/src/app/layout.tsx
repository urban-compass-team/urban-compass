import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic } from "next/font/google";
import "./globals.css";

const plexArabic = IBM_Plex_Sans_Arabic({
  variable: "--font-plex-arabic",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "700"],
});

export const metadata: Metadata = {
  title: "بوصلة العمران — نموذج أولي",
  description: "نموذج أولي لخريطة تفاعلية لمدينة الرياض. البيانات المعروضة غير متحقق منها.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#2f6b55",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ar" dir="rtl" className={`${plexArabic.variable} h-full overflow-hidden antialiased`}>
      {/* overflow-hidden: the app fills the viewport and panels scroll internally,
          so the page itself must never scroll (e.g. via wheel scroll-chaining). */}
      <body className="h-full overflow-hidden">{children}</body>
    </html>
  );
}
