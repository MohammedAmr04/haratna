export { default } from "@/app/(ar)/recover/page";
import { buildPageMetadata, siteOrigin } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({ locale: "en", kind: "recover", origin: siteOrigin() });
