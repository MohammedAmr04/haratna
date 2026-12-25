import { notFound } from "next/navigation";
import { GuestStreetExperience } from "@/components/product/GuestStreetExperience";
import { publicFixture } from "@/lib/demo/public-fixture";

export default async function PublicStreetPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (slug !== publicFixture.publicSlug) notFound();
  return <GuestStreetExperience street={publicFixture} />;
}
