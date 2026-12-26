import { renderOwnerStreetPage } from "@/app/(ar)/my-street/page";
import { buildPageMetadata, siteOrigin } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({ locale: "en", kind: "owner", origin: siteOrigin() });

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default function EnglishOwnerStreetPage() {
  return renderOwnerStreetPage("en");
}
