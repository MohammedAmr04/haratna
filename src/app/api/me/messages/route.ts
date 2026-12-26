import { resolveSession } from "@/lib/server/auth-service";
import { getOwnerMessages } from "@/lib/server/decoration-service";
import { apiError, apiResponse, readSessionToken } from "@/lib/server/http";

export async function GET(request: Request): Promise<Response> {
  const token = readSessionToken(request);
  if (!token) return apiError("UNAUTHORIZED", "سجّل الدخول بكود الحارة أولًا.", 401);
  try {
    const session = await resolveSession(token);
    if (!session) return apiError("UNAUTHORIZED", "سجّل الدخول بكود الحارة أولًا.", 401);
    return apiResponse(await getOwnerMessages(session.streetId));
  } catch {
    return apiError("UNAVAILABLE", "مش قادرين نفتح الرسائل دلوقتي.", 503);
  }
}
