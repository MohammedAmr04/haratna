import { z } from "zod";
import { apiError, apiResponse, clientIpKey, readJson, sameOriginRequest } from "@/lib/server/http";
import { AdminEmailUnavailableError, requestAdminOtp } from "@/lib/server/admin-credential-service";
import type { Locale } from "@/lib/i18n";

const requestSchema = z.object({ purpose: z.enum(["activation", "reset"]) }).strict();

function requestLocale(request: Request): Locale {
  return request.headers.get("accept-language")?.toLowerCase().startsWith("en") ? "en" : "ar-EG";
}

export async function POST(request: Request): Promise<Response> {
  if (!sameOriginRequest(request)) return apiError("FORBIDDEN", "الطلب مش مسموح.", 403);
  const input = await readJson(request, requestSchema);
  if (!input) return apiError("VALIDATION", "الطلب غير صالح.", 400);

  try {
    const result = await requestAdminOtp({ purpose: input.purpose, clientIp: clientIpKey(request), locale: requestLocale(request) });
    if (result.kind === "rate-limited") return apiError("RATE_LIMITED", "محاولات كثيرة. حاول تاني بعد شوية.", 429, { "Retry-After": String(result.retryAfterSeconds) });
    return apiResponse({ accepted: true }, 202);
  } catch (error) {
    if (error instanceof AdminEmailUnavailableError) return apiError("ADMIN_EMAIL_UNAVAILABLE", "تعذر إرسال كود التفعيل دلوقتي.", 503);
    return apiError("UNAVAILABLE", "تعذر إرسال كود التفعيل دلوقتي.", 503);
  }
}
