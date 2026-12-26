export { default } from "@/app/(ar)/recover/verify/page";
export const dynamic = "force-dynamic";
export const revalidate = 0;
import { buildPageMetadata, siteOrigin } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({ locale: "en", kind: "verify", origin: siteOrigin() });
