import { recoveryRequestSchema } from "@/lib/validation/auth";
import { requestRecovery } from "@/lib/server/auth-service";
import { apiError, apiResponse, clientIpKey, readJson, requestIdempotencyKey, requestOrigin, sameOriginRequest } from "@/lib/server/http";
import { localeFromHeader } from "@/lib/i18n";

export async function POST(request: Request): Promise<Response> {
  if (!sameOriginRequest(request)) return apiError("FORBIDDEN", "الطلب مش مسموح.", 403);
  const input = await readJson(request, recoveryRequestSchema);
  if (!input) return apiError("VALIDATION", "اكتبي إيميل صحيح.", 400);
  const idempotencyKey = requestIdempotencyKey(request);
  if (!idempotencyKey) return apiError("IDEMPOTENCY_REQUIRED", "حصلت مشكلة. جربي إرسال الطلب مرة تانية.", 400);

  try {
    await requestRecovery(input.email, { clientIp: clientIpKey(request), origin: requestOrigin(request), idempotencyKey, locale: localeFromHeader(request.headers.get("accept-language")) });
    return apiResponse({ accepted: true }, 202);
  } catch {
    return apiError("UNAVAILABLE", "مش قادرين نستقبل الطلب دلوقتي. جربي تاني بعد شوية.", 503);
  }
}
