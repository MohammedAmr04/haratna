import { decorationSubmissionSchema } from "@/lib/validation/decorations";
import { DecorationRateLimitError, EidScheduleRequiredError, submitDecoration } from "@/lib/server/decoration-service";
import { apiError, apiResponse, clientIpKey, readJson, requestIdempotencyKey, sameOriginRequest } from "@/lib/server/http";
import { isPublicSlug } from "@/lib/public-slug";

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }): Promise<Response> {
  if (!sameOriginRequest(request)) return apiError("FORBIDDEN", "الطلب مش مسموح.", 403);
  const { slug } = await params;
  if (!isPublicSlug(slug)) return apiError("NOT_FOUND", "الحارة مش موجودة.", 404);
  const input = await readJson(request, decorationSubmissionSchema);
  if (!input) return apiError("VALIDATION", "تحقق من بيانات الزينة والرسالة.", 400);
  const idempotencyKey = requestIdempotencyKey(request);
  if (!idempotencyKey) return apiError("IDEMPOTENCY_REQUIRED", "حصلت مشكلة. ابدأي المحاولة من جديد.", 400);
  try {
    const result = await submitDecoration(slug, input, { clientIp: clientIpKey(request), idempotencyKey });
    if (result.kind === "not-found") return apiError("NOT_FOUND", "الحارة مش موجودة.", 404);
    if (result.kind === "conflict") return apiError("IDEMPOTENCY_CONFLICT", "تم تسجيل المحاولة. ابدأ طلبًا جديدًا.", 409);
    if (result.kind === "capacity") return apiError("CAPACITY", "الحارة ممتلئة. الرسالة ما زالت محفوظة في النموذج.", 409);
    return apiResponse({ decoration: result.decoration, decorationCount: result.decorationCount }, result.kind === "created" ? 201 : 200);
  } catch (error) {
    if (error instanceof DecorationRateLimitError) return apiError("RATE_LIMITED", "محاولات كثيرة. انتظر قليلًا ثم أعد المحاولة.", 429, { "Retry-After": String(error.retryAfterSeconds) });
    if (error instanceof EidScheduleRequiredError) return apiError("EID_SCHEDULE_REQUIRED", "موعد فتح رسائل العيد لسه مش متحدد.", 409);
    return apiError("UNAVAILABLE", "تعذر تعليق الزينة الآن. أعد المحاولة بعد قليل.", 503);
  }
}
