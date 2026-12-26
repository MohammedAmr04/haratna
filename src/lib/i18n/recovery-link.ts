export function parseRecoveryLink(search: string): { token: string | null; purpose: "verify" | "recover" | null } {
  const query = new URLSearchParams(search.replace(/^[?#]/, ""));
  const token = query.get("token");
  const purpose = query.get("purpose");
  if (!token || token.length > 128 || (purpose !== "verify" && purpose !== "recover")) return { token: null, purpose: null };
  return { token, purpose };
}
