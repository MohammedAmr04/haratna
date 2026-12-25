import { verifyTokenRequestSchema } from "@/lib/validation/auth";
import { redeemEmailToken } from "@/lib/server/auth-service";
import { apiError, apiResponse, readJson, sameOriginRequest, withSessionCookie } from "@/lib/server/http";

export async function POST(request: Request): Promise<Response> {
  if (!sameOriginRequest(request)) return apiError("FORBIDDEN", "الطلب مش مسموح.", 403);
  const input = await readJson(request, verifyTokenRequestSchema);
  if (!input) return apiError("INVALID_TOKEN", "الرابط مش صالح أو انتهت مدته.", 400);

  try {
    const result = await redeemEmailToken(input.token, input.purpose);
    if (result.kind === "invalid") return apiError("INVALID_TOKEN", "الرابط مش صالح أو انتهت مدته.", 400);
    if (result.kind === "verified") return apiResponse({ verified: true }, 200);
    const response = apiResponse({ recovered: true, publicSlug: result.publicSlug, ownerName: result.ownerName, accessCode: result.accessCode }, 200);
    return withSessionCookie(response, result.sessionToken, result.sessionExpiresAt);
  } catch {
    return apiError("UNAVAILABLE", "مش قادرين نأكد الرابط دلوقتي. جربي تاني بعد شوية.", 503);
  }
}
