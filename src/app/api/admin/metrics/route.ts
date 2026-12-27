import { z } from "zod";
import { apiError, apiResponse } from "@/lib/server/http";
import { isAdminRequest } from "@/lib/server/admin-auth";
import { getAdminMetrics, type AdminAnalyticsDays } from "@/lib/server/admin-analytics-service";

const daysSchema = z.enum(["7", "30", "90"]);

export async function GET(request: Request): Promise<Response> {
  try {
    if (!await isAdminRequest(request)) return apiError("UNAUTHORIZED", "سجل دخول الأدمن الأول.", 401);
    const value = new URL(request.url).searchParams.get("days");
    const parsed = daysSchema.safeParse(value);
    if (!parsed.success) return apiError("VALIDATION", "اختار مدة 7 أو 30 أو 90 يوم.", 400);
    const days = Number(parsed.data) as AdminAnalyticsDays;
    return apiResponse(await getAdminMetrics(days));
  } catch {
    return apiError("UNAVAILABLE", "تعذر تحميل المؤشرات دلوقتي.", 503);
  }
}
