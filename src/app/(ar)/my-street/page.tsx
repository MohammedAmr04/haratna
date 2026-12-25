import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { OwnerDashboard } from "@/components/product/OwnerDashboard";
import { backendApiUrl } from "@/lib/server/backend-api";
import { sessionCookieName } from "@/lib/server/http";
import { localePath, type Locale } from "@/lib/i18n";
import { buildPageMetadata, siteOrigin } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({ locale: "ar-EG", kind: "owner", origin: siteOrigin() });

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function renderOwnerStreetPage(locale: Locale) {
  const cookieStore = await cookies();
  const token = cookieStore.get(sessionCookieName())?.value;
  if (!token) redirect(localePath(locale, "/access"));

  let response: Response;
  try {
    response = await fetch(backendApiUrl("/api/me/street"), {
      headers: { cookie: `${sessionCookieName()}=${encodeURIComponent(token)}` },
      cache: "no-store",
    });
  } catch {
    return <UnavailableOwnerPage locale={locale} />;
  }
  if (response.status === 401) redirect(localePath(locale, "/access"));
  if (!response.ok) return <UnavailableOwnerPage locale={locale} />;

  let summary: {
    ownerName: string;
    publicSlug: string;
    decorationCount: number;
    isUnlocked: boolean;
    unlockAt: string | null;
    hasEmail: boolean;
    emailVerified: boolean;
  };
  try {
    const result = await response.json() as { data: typeof summary };
    summary = result.data;
  } catch {
    return <UnavailableOwnerPage locale={locale} />;
  }
  return <OwnerDashboard
    ownerName={summary.ownerName}
    publicSlug={summary.publicSlug}
    decorationCount={summary.decorationCount}
    isUnlocked={summary.isUnlocked}
    unlockAt={summary.unlockAt}
    hasEmail={summary.hasEmail}
    emailVerified={summary.emailVerified}
  />;
}

export default function OwnerStreetPage() {
  return renderOwnerStreetPage("ar-EG");
}

function UnavailableOwnerPage({ locale }: { locale: Locale }) {
  return <main className="product-shell"><section className="neutral-confirmation" role="alert"><strong>{locale === "en" ? "We can't open your street dashboard right now." : "مش قادرين نفتح لوحة الحارة دلوقتي."}</strong><span>{locale === "en" ? "Please try again soon." : "حاولي تاني بعد شوية."}</span><Link className="primary-button" href={localePath(locale, "/access")}>{locale === "en" ? "Back to access" : "ارجعي للدخول"}</Link></section></main>;
}
