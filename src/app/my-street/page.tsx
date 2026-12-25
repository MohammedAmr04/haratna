import { OwnerDashboard } from "@/components/product/OwnerDashboard";
import { ownerMessageFixture } from "@/lib/demo/owner-fixture";

export default function OwnerStreetPage() {
  return <OwnerDashboard ownerName="أمينة" initialMessages={ownerMessageFixture} />;
}
