import type { Metadata, MetadataRoute } from "next";
import { localePath, type Locale } from "../i18n";

export type PageKind = "home" | "create" | "street" | "access" | "recover" | "verify" | "owner";

const copy: Record<Locale, Record<PageKind, { title: string; description: string }>> = {
  "ar-EG": {
    home: { title: "حارتنا — رمضان بيحلى بناسه", description: "اعمل حارتك الرمضانية المصرية، شارك رابطها مع أصحابك، وخليهم ينوّروها بزينة ورسائل خاصة." },
    create: { title: "اعمل حارتك | حارتنا", description: "ابدأ حارتك الرمضانية وشاركها مع أصحابك." },
    street: { title: "حارة مستنيا زينتك | حارتنا", description: "ادخل الحارة، اختار زينة وسيب كلمة حلوة لصاحبها في رمضان. رسالتك بتفضل خاصة." },
    access: { title: "ادخل بكود حارتك | حارتنا", description: "ادخل إلى حارتك باستخدام كودك الخاص." },
    recover: { title: "استعادة كود الحارة | حارتنا", description: "اطلب رابط استعادة كود حارتك من إيميلك المؤكد." },
    verify: { title: "تأكيد الرابط | حارتنا", description: "أكد رابط إيميل حارتك أو استعادة الكود." },
    owner: { title: "لوحة حارتك | حارتنا", description: "إدارة حارتك ورسائلك الخاصة." },
  },
  en: {
    home: { title: "Haratna — Ramadan is brighter together", description: "Create an Egyptian Ramadan street, share it with friends, and brighten it with decorations and private messages." },
    create: { title: "Create your street | Haratna", description: "Start your Ramadan street and share it with friends." },
    street: { title: "A street awaits your decoration | Haratna", description: "Visit this Ramadan street, choose a decoration, and leave a kind private message for its owner." },
    access: { title: "Enter your street code | Haratna", description: "Return to your street using your private access code." },
    recover: { title: "Recover your street code | Haratna", description: "Request a recovery link from your verified email." },
    verify: { title: "Confirm your link | Haratna", description: "Confirm your street email or code recovery link." },
    owner: { title: "Your street dashboard | Haratna", description: "Manage your street and private messages." },
  },
};

export function siteOrigin(): string {
  const configured = process.env.APP_ORIGIN;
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
  const { title, description } = copy[locale][kind];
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
      images: [{ url: imageUrl, width: 1200, height: 630, alt: locale === "en" ? "Haratna's Egyptian Ramadan street with lanterns and festive bunting" : "حارة مصرية رمضانية مزينة بالفوانيس والزينة" }],
    },
    twitter: { card: "summary_large_image" as const, title, description, images: [imageUrl] },
  };
  return metadata satisfies Metadata;
}

export function sitemapEntries(origin: string): MetadataRoute.Sitemap {
  return [{ url: `${origin}/` }, { url: `${origin}/en` }];
}
