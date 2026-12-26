import { buildPageMetadata, siteOrigin } from "@/lib/seo/metadata";

export { default } from "@/app/(ar)/page";
export const metadata = buildPageMetadata({ locale: "en", kind: "home", origin: siteOrigin() });
