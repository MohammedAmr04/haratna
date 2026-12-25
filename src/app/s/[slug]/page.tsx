import { notFound } from "next/navigation";
import Link from "next/link";
import { GuestStreetExperience } from "@/components/product/GuestStreetExperience";
import { getPublicStreet } from "@/lib/server/street-service";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function PublicStreetPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^[A-Za-z0-9_-]{20,36}$/.test(slug)) notFound();

  let street;
  try {
    street = await getPublicStreet(slug);
  } catch {
    return <main className="product-shell"><section className="neutral-confirmation" role="alert"><strong>مش قادرين نفتح الحارة دلوقتي.</strong><span>جربي تاني بعد شوية.</span><Link className="primary-button" href="/">ارجعي للرئيسية</Link></section></main>;
  }
  if (!street) notFound();
  return <GuestStreetExperience street={street} />;
}
