import { RecoveryFlow } from "@/components/product/RecoveryFlow";
import { buildPageMetadata, siteOrigin } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({ locale: "ar-EG", kind: "recover", origin: siteOrigin() });

export default function RecoverPage() {
  return <RecoveryFlow />;
}
