import { CreateStreetFlow } from "@/components/product/CreateStreetFlow";
import { buildPageMetadata, siteOrigin } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({ locale: "ar-EG", kind: "create", origin: siteOrigin() });

export default function CreatePage() {
  return <CreateStreetFlow />;
}
