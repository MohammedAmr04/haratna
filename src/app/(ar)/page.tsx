import SceneExperience from "@/components/scene/SceneExperience";
import { LandingAnalytics } from "@/components/product/LandingAnalytics";
import { buildPageMetadata, siteOrigin } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({ locale: "ar-EG", kind: "home", origin: siteOrigin() });

export default function Home() {
  return <><LandingAnalytics /><SceneExperience /></>;
}
