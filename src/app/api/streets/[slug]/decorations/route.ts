import { decorationSubmissionSchema } from "@/lib/validation/decorations";
import { DecorationRateLimitError, submitDecoration } from "@/lib/server/decoration-service";
import { apiError, apiResponse, clientIpKey, readJson, requestIdempotencyKey, sameOriginRequest } from "@/lib/server/http";

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }): Promise<Response> {
  if (!sameOriginRequest(request)) return apiError("FORBIDDEN", "الطلب مش مسموح.", 403);
  const { slug } = await params;
  if (!/^[A-Za-z0-9_-]{20,36}$/.test(slug)) return apiError("NOT_FOUND", "الحارة مش موجودة.", 404);
  const input = await readJson(request, decorationSubmissionSchema);
  if (!input) return apiError("VALIDATION", "راجعي بيانات الزينة والرسالة.", 400);
  const idempotencyKey = requestIdempotencyKey(request);
  if (!idempotencyKey) return apiError("IDEMPOTENCY_REQUIRED", "حصلت مشكلة. ابدأي المحاولة من جديد.", 400);
  try {
    const result = await submitDecoration(slug, input, { clientIp: clientIpKey(request), idempotencyKey });
    if (result.kind === "not-found") return apiError("NOT_FOUND", "الحارة مش موجودة.", 404);
    if (result.kind === "conflict") return apiError("IDEMPOTENCY_CONFLICT", "المحاولة دي اتسجلت قبل كده. جربي طلبًا جديدًا.", 409);
    if (result.kind === "capacity") return apiError("CAPACITY", "الحارة امتلت. رسالتك لسه محفوظة في النموذج.", 409);
    return apiResponse({ decoration: result.decoration, decorationCount: result.decorationCount }, result.kind === "created" ? 201 : 200);
  } catch (error) {
    if (error instanceof DecorationRateLimitError) return apiError("RATE_LIMITED", "محاولات كتير. استني شوية وجربي تاني.", 429, { "Retry-After": String(error.retryAfterSeconds) });
    return apiError("UNAVAILABLE", "مش قادرين نعلّق الزينة دلوقتي. جربي تاني بعد شوية.", 503);
  }
}
