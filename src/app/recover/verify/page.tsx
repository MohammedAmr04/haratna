import { RecoveryVerification } from "@/components/product/RecoveryFlow";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function RecoveryVerificationPage({ searchParams }: { searchParams: Promise<{ token?: string; purpose?: string }> }) {
  const query = await searchParams;
  const purpose = query.purpose === "verify" || query.purpose === "recover" ? query.purpose : null;
  return <RecoveryVerification initialToken={query.token ?? null} initialPurpose={purpose} />;
}
