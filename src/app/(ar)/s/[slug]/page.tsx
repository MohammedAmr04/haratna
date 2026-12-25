import { notFound } from "next/navigation";
import Link from "next/link";
import { GuestStreetExperience } from "@/components/product/GuestStreetExperience";
import type { PublicStreet } from "@/lib/demo/public-street";
import { backendApiUrl } from "@/lib/server/backend-api";
import { localePath, type Locale } from "@/lib/i18n";
import { buildPageMetadata, siteOrigin } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return buildPageMetadata({ locale: "ar-EG", kind: "street", slug, origin: siteOrigin() });
}

export async function renderPublicStreetPage({ params, locale }: { params: Promise<{ slug: string }>; locale: Locale }) {
  const { slug } = await params;
  if (!/^[A-Za-z0-9_-]{20,36}$/.test(slug)) notFound();

  let response: Response;
  try {
    response = await fetch(backendApiUrl(`/api/streets/${encodeURIComponent(slug)}`), { cache: "no-store" });
  } catch {
    return <Unavailable locale={locale} />;
  }
  if (response.status === 404) notFound();
  if (!response.ok) return <Unavailable locale={locale} />;

  const result = await response.json() as { data: PublicStreet };
  const street = result.data;
  if (!street) notFound();
  return <GuestStreetExperience street={street} />;
}

export default function PublicStreetPage({ params }: { params: Promise<{ slug: string }> }) {
  return renderPublicStreetPage({ params, locale: "ar-EG" });
}

function Unavailable({ locale }: { locale: Locale }) {
  return <main className="product-shell"><section className="neutral-confirmation" role="alert"><strong>{locale === "en" ? "We can't open this street right now." : "مش قادرين نفتح الحارة دلوقتي."}</strong><span>{locale === "en" ? "Please try again soon." : "جربي تاني بعد شوية."}</span><Link className="primary-button" href={localePath(locale, "/")}>{locale === "en" ? "Back to home" : "ارجعي للرئيسية"}</Link></section></main>;
}
