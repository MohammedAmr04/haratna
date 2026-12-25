import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { OwnerDashboard } from "@/components/product/OwnerDashboard";
import { resolveSession } from "@/lib/server/auth-service";
import { getOwnerStreetSummary } from "@/lib/server/street-service";
import { sessionCookieName } from "@/lib/server/http";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function OwnerStreetPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(sessionCookieName())?.value;
  if (!token) redirect("/access");

  let session;
  let sessionUnavailable = false;
  try {
    session = await resolveSession(token);
  } catch {
    sessionUnavailable = true;
  }
  if (sessionUnavailable) return <UnavailableOwnerPage />;
  if (!session) redirect("/access");

  let summary;
  let summaryUnavailable = false;
  try {
    summary = await getOwnerStreetSummary(session.streetId);
  } catch {
    summaryUnavailable = true;
  }
  if (summaryUnavailable || !summary) return <UnavailableOwnerPage />;
  return <OwnerDashboard
    ownerName={summary.ownerName}
    publicSlug={summary.publicSlug}
    decorationCount={summary.decorationCount}
    isUnlocked={summary.isUnlocked}
    unlockAt={summary.unlockAt?.toISOString() ?? null}
    hasEmail={summary.hasEmail}
    emailVerified={summary.emailVerified}
  />;
}

function UnavailableOwnerPage() {
  return <main className="product-shell"><section className="neutral-confirmation" role="alert"><strong>مش قادرين نفتح لوحة الحارة دلوقتي.</strong><span>حاولي تاني بعد شوية.</span><Link className="primary-button" href="/access">ارجعي للدخول</Link></section></main>;
}
