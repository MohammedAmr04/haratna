import { resolveSession } from "@/lib/server/auth-service";
import { getOwnerStreetSummary } from "@/lib/server/street-service";
import { apiError, apiResponse, readSessionToken } from "@/lib/server/http";

export async function GET(request: Request): Promise<Response> {
  const sessionToken = readSessionToken(request);
  if (!sessionToken) return apiError("UNAUTHORIZED", "سجّل الدخول بكود الحارة أولًا.", 401);
  try {
    const session = await resolveSession(sessionToken);
    if (!session) return apiError("UNAUTHORIZED", "سجّل الدخول بكود الحارة أولًا.", 401);
    const summary = await getOwnerStreetSummary(session.streetId);
    return apiResponse(summary, 200);
  } catch {
    return apiError("UNAVAILABLE", "مش قادرين نفتح لوحة الحارة دلوقتي.", 503);
  }
}
