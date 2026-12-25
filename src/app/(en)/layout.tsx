import type { Metadata, Viewport } from "next";
import { AnalyticsConsent } from "@/components/product/AnalyticsConsent";
import { PublicOriginProvider } from "@/components/product/PublicOriginProvider";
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

export default function EnglishLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" dir="ltr"><body><PublicOriginProvider origin={siteOrigin()}>{children}<AnalyticsConsent /></PublicOriginProvider></body></html>;
}
