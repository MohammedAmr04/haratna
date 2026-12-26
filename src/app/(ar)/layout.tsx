import type { Metadata, Viewport } from "next";
import { AnalyticsConsent } from "@/components/product/AnalyticsConsent";
import { PublicOriginProvider } from "@/components/product/PublicOriginProvider";
import { RamadanAudioProvider } from "@/components/product/RamadanAudioProvider";
import { NextIntlClientProvider } from "next-intl";
import messages from "../../../messages/ar-EG.json";
import { siteOrigin } from "@/lib/seo/metadata";
import "../globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin()),
};

export const viewport: Viewport = {
  themeColor: "#10182b",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl">
      <body><NextIntlClientProvider locale="ar-EG" messages={messages}><RamadanAudioProvider><PublicOriginProvider origin={siteOrigin()}>{children}<AnalyticsConsent /></PublicOriginProvider></RamadanAudioProvider></NextIntlClientProvider></body>
    </html>
  );
}
