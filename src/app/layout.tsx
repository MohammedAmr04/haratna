import type { Metadata, Viewport } from "next";
import { AnalyticsConsent } from "@/components/product/AnalyticsConsent";
import "./globals.css";

export const metadata: Metadata = {
  title: "حارتنا — رمضان بيحلى بناسه",
  description: "حارة مصرية صغيرة بتتزين بزينة أصحابها ورسائلهم.",
};

export const viewport: Viewport = {
  themeColor: "#10182b",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}<AnalyticsConsent /></body>
    </html>
  );
}
