import { revokeSession } from "@/lib/server/auth-service";
import { apiError, readSessionToken, sameOriginRequest, withoutSessionCookie } from "@/lib/server/http";

export async function POST(request: Request): Promise<Response> {
  if (!sameOriginRequest(request)) return apiError("FORBIDDEN", "الطلب مش مسموح.", 403);
  const sessionToken = readSessionToken(request);
  if (sessionToken) {
    try {
      await revokeSession(sessionToken);
    } catch {
      return apiError("UNAVAILABLE", "مش قادرين نسجل الخروج دلوقتي.", 503);
    }
  }
  const response = new Response(null, { status: 204, headers: { "Cache-Control": "private, no-store, max-age=0", "Pragma": "no-cache", "Referrer-Policy": "no-referrer" } });
  return withoutSessionCookie(response);
}
