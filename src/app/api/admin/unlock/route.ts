import { z } from "zod";
import { apiError, apiResponse, readJson, sameOriginRequest } from "@/lib/server/http";
import { isAdminRequest } from "@/lib/server/admin-auth";
import { getPrisma } from "@/lib/server/db";
import { cairoMidnightFromDate } from "@/lib/validation/unlock";

const schema = z.strictObject({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) });

export async function POST(request: Request): Promise<Response> {
  if (!sameOriginRequest(request)) return apiError("FORBIDDEN", "الطلب مش مسموح.", 403);
  try {
    if (!await isAdminRequest(request)) return apiError("UNAUTHORIZED", "سجل دخول الأدمن الأول.", 401);
    const input = await readJson(request, schema);
    if (!input) return apiError("VALIDATION", "اختار يوم صالح لفتح الرسائل.", 400);
    const unlockAt = cairoMidnightFromDate(input.date);
    const prisma = getPrisma();
    const current = await prisma.productConfig.findUnique({ where: { id: "ramadan-default" }, select: { unlockAt: true, eidUnlockAt: true } });
    if (current?.unlockAt && current.unlockAt <= new Date()) return apiError("ALREADY_OPEN", "الرسائل اتفتحت بالفعل.", 409);
    if (!current?.eidUnlockAt || current.eidUnlockAt <= unlockAt) return apiError("EID_SCHEDULE_REQUIRED", "حدد موعد العيد بعد موعد فتح رمضان الأول.", 409);
    await prisma.$transaction(async (tx) => {
      if (current?.unlockAt) await tx.decoration.updateMany({ where: { releaseAt: current.unlockAt }, data: { releaseAt: unlockAt } });
      await tx.productConfig.upsert({ where: { id: "ramadan-default" }, create: { id: "ramadan-default", unlockAt }, update: { unlockAt } });
    });
    return apiResponse({ unlockAt });
  } catch (error) {
    if (error instanceof Error && (error.message === "Invalid unlock date." || error.message === "Unlock date must be in the future.")) return apiError("VALIDATION", "اختار يوم جاي لفتح الرسائل.", 400);
    return apiError("UNAVAILABLE", "تعذر حفظ موعد فتح الرسائل.", 503);
  }
}
