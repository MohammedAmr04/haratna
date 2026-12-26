import type { Metadata, MetadataRoute } from "next";
import { localePath, type Locale } from "../i18n";
import { messageFor, type MessageKey } from "../i18n/messages";

export type PageKind = "home" | "create" | "street" | "access" | "recover" | "verify" | "owner";

const seoKeys: Record<PageKind, [MessageKey, MessageKey]> = {
  home: ["seo-home-title", "seo-home-description"],
  create: ["seo-create-title", "seo-create-description"],
  street: ["seo-street-title", "seo-street-description"],
  access: ["seo-access-title", "seo-access-description"],
  recover: ["seo-recover-title", "seo-recover-description"],
  verify: ["seo-verify-title", "seo-verify-description"],
  owner: ["seo-owner-title", "seo-owner-description"],
};

export function siteOrigin(): string {
  const previewOrigin = process.env.VERCEL_ENV === "preview" && process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : undefined;
  const configured = process.env.APP_ORIGIN ?? previewOrigin;
  if (!configured && process.env.NODE_ENV === "production") throw new Error("APP_ORIGIN is required for production metadata.");
  const url = new URL(configured ?? "http://localhost:3000");
  if (process.env.NODE_ENV === "production" && url.protocol !== "https:") throw new Error("APP_ORIGIN must be HTTPS in production.");
  if (url.pathname !== "/" || url.search || url.hash) throw new Error("APP_ORIGIN must be an origin without a path or query.");
  return url.origin;
}

export function buildPageMetadata({ locale, kind, origin, slug }: { locale: Locale; kind: PageKind; origin: string; slug?: string }) {
  const path = kind === "home" ? "/" : kind === "street" && slug ? `/s/${encodeURIComponent(slug)}` : kind === "verify" ? "/recover/verify" : kind === "owner" ? "/my-street" : `/${kind}`;
  const url = new URL(localePath(locale, path), origin).toString();
  const imageUrl = new URL(locale === "en" ? "/og-en.png" : "/og-ar.png", origin).toString();
  const [titleKey, descriptionKey] = seoKeys[kind];
  const title = messageFor(locale, titleKey);
  const description = messageFor(locale, descriptionKey);
  const indexable = kind === "home";
  const metadata = {
    title,
    description,
    robots: { index: indexable, follow: indexable },
    alternates: indexable ? { canonical: url, languages: { "ar-EG": `${origin}/`, en: `${origin}/en`, "x-default": `${origin}/` } } : { canonical: url },
    openGraph: {
      type: "website" as const,
      siteName: locale === "en" ? "Haratna" : "حارتنا",
      locale: locale === "en" ? "en_US" : "ar_EG",
      title,
      description,
      url,
      images: [{ url: imageUrl, width: 1200, height: 630, alt: messageFor(locale, "seo-og-alt") }],
    },
    twitter: { card: "summary_large_image" as const, title, description, images: [imageUrl] },
  };
  return metadata satisfies Metadata;
}

export function sitemapEntries(origin: string): MetadataRoute.Sitemap {
  return [{ url: `${origin}/` }, { url: `${origin}/en` }];
}
