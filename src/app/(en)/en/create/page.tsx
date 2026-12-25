export { default } from "@/app/(ar)/create/page";
import { buildPageMetadata, siteOrigin } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({ locale: "en", kind: "create", origin: siteOrigin() });
