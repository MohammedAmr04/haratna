import { streetCreateRequestSchema } from "@/lib/validation/auth";
import { createStreet, RateLimitExceededError } from "@/lib/server/auth-service";
import { apiError, apiResponse, clientIpKey, readJson, requestIdempotencyKey, requestOrigin, sameOriginRequest, withSessionCookie } from "@/lib/server/http";
import { localeFromHeader } from "@/lib/i18n";

export async function POST(request: Request): Promise<Response> {
  if (!sameOriginRequest(request)) return apiError("FORBIDDEN", "الطلب مش مسموح.", 403);
  const input = await readJson(request, streetCreateRequestSchema);
  if (!input) return apiError("VALIDATION", "تحقق من الاسم والبريد الإلكتروني.", 400);
  const idempotencyKey = requestIdempotencyKey(request);
  if (!idempotencyKey) return apiError("IDEMPOTENCY_REQUIRED", "حصلت مشكلة. ابدأي المحاولة من جديد.", 400);

  try {
    const result = await createStreet(input, { clientIp: clientIpKey(request), origin: requestOrigin(request), idempotencyKey, locale: localeFromHeader(request.headers.get("accept-language")) });
    if (result.kind === "replayed") return apiError("CREATE_REPLAYED", "النتيجة الأولى مش متاحة للعرض تاني. لو أضفتي إيميل، اطلبي استعادة الكود.", 409);
    if (result.kind === "conflict") return apiError("IDEMPOTENCY_CONFLICT", "المحاولة دي اتسجلت قبل كده. ابدأي طلبًا جديدًا.", 409);
    const response = apiResponse({
      publicSlug: result.publicSlug,
      ownerName: result.ownerName,
      accessCode: result.accessCode,
      emailVerificationPending: result.emailVerificationPending,
      emailDeliveryFailed: result.emailDeliveryFailed,
    }, 201);
    return withSessionCookie(response, result.sessionToken, result.sessionExpiresAt);
  } catch (error) {
    if (error instanceof RateLimitExceededError) return apiError("RATE_LIMITED", "محاولات كثيرة. انتظر قليلًا ثم أعد المحاولة.", 429, { "Retry-After": String(error.retryAfterSeconds) });
    return apiError("UNAVAILABLE", "تعذر تجهيز الحارة الآن. أعد المحاولة بعد قليل.", 503);
  }
}
