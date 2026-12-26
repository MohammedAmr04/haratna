import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { OwnerDashboard } from "@/components/product/OwnerDashboard";
import { backendApiUrl } from "@/lib/server/backend-api";
import { sessionCookieName } from "@/lib/server/http";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function OwnerStreetPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(sessionCookieName())?.value;
  if (!token) redirect("/access");

  let response: Response;
  try {
    response = await fetch(backendApiUrl("/api/me/street"), {
      headers: { cookie: `${sessionCookieName()}=${encodeURIComponent(token)}` },
      cache: "no-store",
    });
  } catch {
    return <UnavailableOwnerPage />;
  }
  if (response.status === 401) redirect("/access");
  if (!response.ok) return <UnavailableOwnerPage />;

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
    return <UnavailableOwnerPage />;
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

function UnavailableOwnerPage() {
  return <main className="product-shell"><section className="neutral-confirmation" role="alert"><strong>تعذر فتح لوحة الحارة الآن.</strong><span>أعد المحاولة بعد قليل.</span><Link className="primary-button" href="/access">دخول الحارة</Link></section></main>;
}
