import { renderPublicStreetPage } from "@/app/(ar)/s/[slug]/page";
import { buildPageMetadata, siteOrigin } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return buildPageMetadata({ locale: "en", kind: "street", slug, origin: siteOrigin() });
}

export default function EnglishPublicStreetPage({ params }: { params: Promise<{ slug: string }> }) {
  return renderPublicStreetPage({ params, locale: "en" });
}
