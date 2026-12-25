import { getPublicStreet } from "@/lib/server/street-service";
import { apiError, apiResponse } from "@/lib/server/http";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }): Promise<Response> {
  const { slug } = await params;
  if (!/^[A-Za-z0-9_-]{20,36}$/.test(slug)) return apiError("NOT_FOUND", "الحارة مش موجودة.", 404);
  try {
    const street = await getPublicStreet(slug);
    if (!street) return apiError("NOT_FOUND", "الحارة مش موجودة.", 404);
    return apiResponse(street, 200, { "Cache-Control": "no-store" });
  } catch {
    return apiError("UNAVAILABLE", "مش قادرين نفتح الحارة دلوقتي.", 503);
  }
}
