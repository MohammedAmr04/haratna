import { RecoveryVerification } from "@/components/product/RecoveryFlow";
import { buildPageMetadata, siteOrigin } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({ locale: "ar-EG", kind: "verify", origin: siteOrigin() });

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default function RecoveryVerificationPage() {
  return <RecoveryVerification />;
}
