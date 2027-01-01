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
    if (!input) return apiError("VALIDATION", "اختار يوم صالح لفتح رسائل العيد.", 400);
    const eidUnlockAt = cairoMidnightFromDate(input.date);
    const prisma = getPrisma();
    const current = await prisma.productConfig.findUnique({ where: { id: "ramadan-default" }, select: { unlockAt: true, eidUnlockAt: true } });
    if (current?.eidUnlockAt && current.eidUnlockAt <= new Date()) return apiError("ALREADY_OPEN", "رسائل العيد اتفتحت بالفعل.", 409);
    if (current?.unlockAt && current.unlockAt >= eidUnlockAt) return apiError("DATE_ORDER", "موعد العيد لازم يكون بعد موعد فتح رمضان.", 409);
    await prisma.$transaction(async (tx) => {
      if (current?.eidUnlockAt) await tx.decoration.updateMany({ where: { releaseAt: current.eidUnlockAt }, data: { releaseAt: eidUnlockAt } });
      await tx.productConfig.upsert({ where: { id: "ramadan-default" }, create: { id: "ramadan-default", eidUnlockAt }, update: { eidUnlockAt } });
    });
    return apiResponse({ eidUnlockAt });
  } catch (error) {
    if (error instanceof Error && (error.message === "Invalid unlock date." || error.message === "Unlock date must be in the future.")) return apiError("VALIDATION", "اختار يوم جاي لفتح رسائل العيد.", 400);
    return apiError("UNAVAILABLE", "تعذر حفظ موعد فتح رسائل العيد.", 503);
  }
}
