import { z } from "zod";
import { apiError, apiResponse, clientIpKey, readJson, sameOriginRequest } from "@/lib/server/http";
import { consumeRateLimit } from "@/lib/server/rate-limit";
import { getAdminDashboardSecret, isAdminRequest, verifyAdminCredential, withAdminCookie, withoutAdminCookie } from "@/lib/server/admin-auth";

const requestSchema = z.object({ secret: z.string().min(1).max(256) }).strict();

export async function GET(request: Request): Promise<Response> {
  try {
    return apiResponse({ authenticated: isAdminRequest(request) });
  } catch {
    return apiError("UNAVAILABLE", "تعذر التحقق من جلسة الإدارة.", 503);
  }
}

export async function POST(request: Request): Promise<Response> {
  if (!sameOriginRequest(request)) return apiError("FORBIDDEN", "الطلب مش مسموح.", 403);
  const expected = getAdminDashboardSecret();
  if (!expected) return apiError("ADMIN_UNAVAILABLE", "دخول لوحة الإدارة غير مفعّل.", 503);
  const input = await readJson(request, requestSchema);
  if (!input) return apiError("VALIDATION", "بيانات الدخول غير صحيحة.", 400);

  try {
    const limit = await consumeRateLimit({ purpose: "admin-login-ip", key: clientIpKey(request), limit: 5, windowSeconds: 15 * 60 });
    if (!limit.allowed) return apiError("RATE_LIMITED", "محاولات كثيرة. حاول تاني بعد شوية.", 429, { "Retry-After": String(limit.retryAfterSeconds) });
    if (!verifyAdminCredential(input.secret, expected)) return apiError("INVALID_CREDENTIALS", "بيانات الدخول غير صحيحة.", 401);
    return withAdminCookie(apiResponse({ authenticated: true }));
  } catch {
    return apiError("UNAVAILABLE", "تعذر فتح لوحة الإدارة الآن.", 503);
  }
}

export async function DELETE(request: Request): Promise<Response> {
  if (!sameOriginRequest(request)) return apiError("FORBIDDEN", "الطلب مش مسموح.", 403);
  return withoutAdminCookie(apiResponse({ authenticated: false }));
}
