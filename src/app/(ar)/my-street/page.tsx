import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { OwnerDashboard } from "@/components/product/OwnerDashboard";
import { backendApiUrl } from "@/lib/server/backend-api";
import { sessionCookieName } from "@/lib/server/http";
import { localePath, type Locale } from "@/lib/i18n";
import { messageFor } from "@/lib/i18n/messages";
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
    decorations: import("@/lib/demo/public-street").OwnerDecorationPreview[];
    isUnlocked: boolean;
    unlockAt: string | null;
    eidUnlockAt: string | null;
    hasEmail: boolean;
    emailVerified: boolean;
    customization: import("@/lib/scene/customization").StreetCustomization;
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
    decorations={summary.decorations}
    isUnlocked={summary.isUnlocked}
    unlockAt={summary.unlockAt}
    eidUnlockAt={summary.eidUnlockAt}
    hasEmail={summary.hasEmail}
    emailVerified={summary.emailVerified}
    customization={summary.customization}
  />;
}

export default function OwnerStreetPage() {
  return renderOwnerStreetPage("ar-EG");
}

function UnavailableOwnerPage({ locale }: { locale: Locale }) {
  return <main className="product-shell"><section className="neutral-confirmation" role="alert"><strong>{messageFor(locale, "server-owner-error-title")}</strong><span>{messageFor(locale, "server-owner-error-body")}</span><Link className="primary-button" href={localePath(locale, "/access")}>{messageFor(locale, "server-access")}</Link></section></main>;
}
