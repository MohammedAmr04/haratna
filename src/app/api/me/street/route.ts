import { resolveSession } from "@/lib/server/auth-service";
import { getOwnerStreetSummary, updateOwnerStreetCustomization } from "@/lib/server/street-service";
import { apiError, apiResponse, readJson, readSessionToken, sameOriginRequest } from "@/lib/server/http";
import { streetCustomizationSchema } from "@/lib/scene/customization";

export async function GET(request: Request): Promise<Response> {
  const sessionToken = readSessionToken(request);
  if (!sessionToken) return apiError("UNAUTHORIZED", "سجّل الدخول بكود الحارة أولًا.", 401);
  try {
    const session = await resolveSession(sessionToken);
    if (!session) return apiError("UNAUTHORIZED", "سجّل الدخول بكود الحارة أولًا.", 401);
    const summary = await getOwnerStreetSummary(session.streetId);
    return apiResponse(summary, 200);
  } catch {
    return apiError("UNAVAILABLE", "مش قادرين نفتح لوحة الحارة دلوقتي.", 503);
  }
}

export async function PATCH(request: Request): Promise<Response> {
  if (!sameOriginRequest(request)) return apiError("FORBIDDEN", "الطلب مش مسموح.", 403);
  const sessionToken = readSessionToken(request);
  if (!sessionToken) return apiError("UNAUTHORIZED", "سجّل الدخول بكود الحارة أولًا.", 401);
  const customization = await readJson(request, streetCustomizationSchema);
  if (!customization) return apiError("INVALID_INPUT", "اختيارات التخصيص مش صالحة.", 400);
  try {
    const session = await resolveSession(sessionToken);
    if (!session) return apiError("UNAUTHORIZED", "سجّل الدخول بكود الحارة أولًا.", 401);
    await updateOwnerStreetCustomization(session.streetId, customization);
    return apiResponse(customization, 200);
  } catch {
    return apiError("UNAVAILABLE", "مش قادرين نحفظ شكل الحارة دلوقتي.", 503);
  }
}
