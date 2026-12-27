import { apiError, apiResponse } from "@/lib/server/http";
import { getPrisma } from "@/lib/server/db";

export async function GET(): Promise<Response> {
  try {
    const account = await getPrisma().adminAccount.findUnique({ where: { id: "primary" }, select: { id: true } });
    return apiResponse({ activated: Boolean(account) });
  } catch {
    return apiError("UNAVAILABLE", "تعذر التحقق من حالة لوحة الإدارة.", 503);
  }
}
