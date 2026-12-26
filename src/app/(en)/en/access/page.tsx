export { default } from "@/app/(ar)/access/page";
import { buildPageMetadata, siteOrigin } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({ locale: "en", kind: "access", origin: siteOrigin() });
