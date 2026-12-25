import { accessCodeRequestSchema } from "@/lib/validation/auth";
import { authenticateOwner, RateLimitExceededError } from "@/lib/server/auth-service";
import { apiError, apiResponse, clientIpKey, readJson, requestOrigin, sameOriginRequest, withSessionCookie } from "@/lib/server/http";

export async function POST(request: Request): Promise<Response> {
  if (!sameOriginRequest(request)) return apiError("FORBIDDEN", "الطلب مش مسموح.", 403);
  const input = await readJson(request, accessCodeRequestSchema);
  if (!input) return apiError("VALIDATION", "راجعي الكود وحاولي تاني.", 400);

  try {
    const owner = await authenticateOwner(input.accessCode, { clientIp: clientIpKey(request), origin: requestOrigin(request) });
    if (!owner) return apiError("INVALID_CREDENTIALS", "الكود مش مظبوط. راجعيه وجربي تاني.", 401);
    return withSessionCookie(apiResponse({ publicSlug: owner.publicSlug }, 200), owner.sessionToken, owner.sessionExpiresAt);
  } catch (error) {
    if (error instanceof RateLimitExceededError) return apiError("RATE_LIMITED", "محاولات كتير. استني شوية وجربي تاني.", 429, { "Retry-After": String(error.retryAfterSeconds) });
    return apiError("UNAVAILABLE", "مش قادرين نفتح الحارة دلوقتي. جربي تاني بعد شوية.", 503);
  }
}
