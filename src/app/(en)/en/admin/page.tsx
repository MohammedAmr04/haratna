import type { Metadata } from "next";
import { AdminDashboard } from "@/components/product/AdminDashboard";
import { ProductShell } from "@/components/product/SiteHeader";
import { siteOrigin } from "@/lib/seo/metadata";

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin()),
  title: "Haratna Admin Dashboard",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <ProductShell width="wide"><AdminDashboard /></ProductShell>;
}
