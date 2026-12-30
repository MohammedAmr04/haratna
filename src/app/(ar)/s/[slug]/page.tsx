import { notFound, redirect } from "next/navigation";
import { cookies } from "next/headers";
import Link from "next/link";
import { GuestStreetExperience } from "@/components/product/GuestStreetExperience";
import type { PublicStreet } from "@/lib/demo/public-street";
import { backendApiUrl } from "@/lib/server/backend-api";
import { localePath, type Locale } from "@/lib/i18n";
import { buildPageMetadata, siteOrigin } from "@/lib/seo/metadata";
import { messageFor } from "@/lib/i18n/messages";
import { isPublicSlug } from "@/lib/public-slug";
import { sessionCookieName } from "@/lib/server/http";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return buildPageMetadata({ locale: "ar-EG", kind: "street", slug, origin: siteOrigin() });
}

export async function renderPublicStreetPage({ params, locale }: { params: Promise<{ slug: string }>; locale: Locale }) {
  const { slug } = await params;
  if (!isPublicSlug(slug)) notFound();

  const token = (await cookies()).get(sessionCookieName())?.value;
  if (token) {
    let ownsStreet = false;
    try {
      const ownerResponse = await fetch(backendApiUrl("/api/me/street"), {
        headers: { cookie: `${sessionCookieName()}=${encodeURIComponent(token)}` },
        cache: "no-store",
      });
      if (ownerResponse.ok) {
        const owner = await ownerResponse.json() as { data?: { publicSlug?: string } };
        ownsStreet = owner.data?.publicSlug === slug;
      }
    } catch { ownsStreet = false; }
    if (ownsStreet) redirect(localePath(locale, "/my-street"));
  }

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
  return <main className="product-shell"><section className="neutral-confirmation" role="alert"><strong>{messageFor(locale, "server-street-error-title")}</strong><span>{messageFor(locale, "server-street-error-body")}</span><Link className="primary-button" href={localePath(locale, "/")}>{messageFor(locale, "server-home")}</Link></section></main>;
}
