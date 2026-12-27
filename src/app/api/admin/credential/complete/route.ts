import { z } from "zod";
import { apiError, apiResponse, clientIpKey, readJson, sameOriginRequest } from "@/lib/server/http";
import { consumeRateLimit } from "@/lib/server/rate-limit";
import { completeAdminOtp } from "@/lib/server/admin-credential-service";

const requestSchema = z.object({
  purpose: z.enum(["activation", "reset"]),
  code: z.string().regex(/^\d{6}$/),
  password: z.string().min(12).max(256),
}).strict();

export async function POST(request: Request): Promise<Response> {
  if (!sameOriginRequest(request)) return apiError("FORBIDDEN", "الطلب مش مسموح.", 403);
  const input = await readJson(request, requestSchema);
  if (!input) return apiError("VALIDATION", "كود التفعيل أو كلمة المرور غير صالحين.", 400);

  try {
    const limit = await consumeRateLimit({ purpose: "admin-otp-complete-ip", key: clientIpKey(request), limit: 10, windowSeconds: 15 * 60 });
    if (!limit.allowed) return apiError("RATE_LIMITED", "محاولات كثيرة. حاول تاني بعد شوية.", 429, { "Retry-After": String(limit.retryAfterSeconds) });
    if (!await completeAdminOtp(input)) return apiError("INVALID_ADMIN_OTP", "الكود غير صحيح أو انتهت صلاحيته.", 400);
    return apiResponse({ updated: true });
  } catch {
    return apiError("UNAVAILABLE", "تعذر تحديث كلمة المرور دلوقتي.", 503);
  }
}
