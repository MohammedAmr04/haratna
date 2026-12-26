import { AccessFlow } from "@/components/product/AccessFlow";
import { buildPageMetadata, siteOrigin } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({ locale: "ar-EG", kind: "access", origin: siteOrigin() });

export default function AccessPage() {
  return <AccessFlow />;
}
