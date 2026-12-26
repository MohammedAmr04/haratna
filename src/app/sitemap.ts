import type { MetadataRoute } from "next";
import { siteOrigin, sitemapEntries } from "@/lib/seo/metadata";

export default function sitemap(): MetadataRoute.Sitemap {
  return sitemapEntries(siteOrigin());
}
