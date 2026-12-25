import { notFound } from "next/navigation";
import Link from "next/link";
import { GuestStreetExperience } from "@/components/product/GuestStreetExperience";
import type { PublicStreet } from "@/lib/demo/public-street";
import { backendApiUrl } from "@/lib/server/backend-api";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function PublicStreetPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^[A-Za-z0-9_-]{20,36}$/.test(slug)) notFound();

  let response: Response;
  try {
    response = await fetch(backendApiUrl(`/api/streets/${encodeURIComponent(slug)}`), { cache: "no-store" });
  } catch {
    return <main className="product-shell"><section className="neutral-confirmation" role="alert"><strong>مش قادرين نفتح الحارة دلوقتي.</strong><span>جربي تاني بعد شوية.</span><Link className="primary-button" href="/">ارجعي للرئيسية</Link></section></main>;
  }
  if (response.status === 404) notFound();
  if (!response.ok) return <main className="product-shell"><section className="neutral-confirmation" role="alert"><strong>مش قادرين نفتح الحارة دلوقتي.</strong><span>جربي تاني بعد شوية.</span><Link className="primary-button" href="/">ارجعي للرئيسية</Link></section></main>;

  const result = await response.json() as { data: PublicStreet };
  const street = result.data;
  if (!street) notFound();
  return <GuestStreetExperience street={street} />;
}
