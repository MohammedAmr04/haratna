import { requestEmailVerification, RateLimitExceededError } from "@/lib/server/auth-service";
import { apiError, apiResponse, clientIpKey, readSessionToken, requestOrigin, sameOriginRequest } from "@/lib/server/http";
import { localeFromHeader } from "@/lib/i18n";

export async function POST(request: Request): Promise<Response> {
  if (!sameOriginRequest(request)) return apiError("FORBIDDEN", "الطلب مش مسموح.", 403);
  const sessionToken = readSessionToken(request);
  if (!sessionToken) return apiError("UNAUTHORIZED", "سجّل الدخول بكود الحارة أولًا.", 401);

  try {
    const accepted = await requestEmailVerification(sessionToken, { clientIp: clientIpKey(request), origin: requestOrigin(request), locale: localeFromHeader(request.headers.get("accept-language")) });
    return apiResponse({ accepted }, 202);
  } catch (error) {
    if (error instanceof RateLimitExceededError) return apiError("RATE_LIMITED", "محاولات كثيرة. انتظر قليلًا ثم أعد المحاولة.", 429, { "Retry-After": String(error.retryAfterSeconds) });
    return apiError("UNAVAILABLE", "مش قادرين نبعت رسالة التأكيد دلوقتي.", 503);
  }
}
