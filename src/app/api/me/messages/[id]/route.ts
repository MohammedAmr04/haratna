import { resolveSession } from "@/lib/server/auth-service";
import { deleteOwnerMessage, getOwnerMessage, markOwnerMessageOpened, MessagesLockedError } from "@/lib/server/decoration-service";
import { messageIdSchema, openedMessageSchema } from "@/lib/validation/decorations";
import { apiError, apiResponse, readJson, readSessionToken, sameOriginRequest } from "@/lib/server/http";

async function ownerId(request: Request): Promise<string | null> {
  const token = readSessionToken(request);
  if (!token) return null;
  const session = await resolveSession(token);
  return session?.streetId ?? null;
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  const { id } = await params;
  if (!messageIdSchema.safeParse(id).success) return apiError("NOT_FOUND", "الزينة مش موجودة.", 404);
  try {
    const streetId = await ownerId(request);
    if (!streetId) return apiError("UNAUTHORIZED", "سجّل الدخول بكود الحارة أولًا.", 401);
    const message = await getOwnerMessage(streetId, id);
    return message ? apiResponse(message) : apiError("NOT_FOUND", "الزينة مش موجودة.", 404);
  } catch (error) {
    if (error instanceof MessagesLockedError) return apiError("LOCKED", "الرسائل لسه مقفولة.", 403);
    return apiError("UNAVAILABLE", "مش قادرين نفتح الرسالة دلوقتي.", 503);
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  if (!sameOriginRequest(request)) return apiError("FORBIDDEN", "الطلب مش مسموح.", 403);
  const { id } = await params;
  if (!messageIdSchema.safeParse(id).success) return apiError("NOT_FOUND", "الزينة مش موجودة.", 404);
  const input = await readJson(request, openedMessageSchema);
  if (!input) return apiError("VALIDATION", "الطلب مش صالح.", 400);
  try {
    const streetId = await ownerId(request);
    if (!streetId) return apiError("UNAUTHORIZED", "سجّل الدخول بكود الحارة أولًا.", 401);
    if (!await markOwnerMessageOpened(streetId, id)) return apiError("NOT_FOUND", "الزينة مش موجودة.", 404);
    return apiResponse({ opened: true });
  } catch (error) {
    if (error instanceof MessagesLockedError) return apiError("LOCKED", "الرسائل لسه مقفولة.", 403);
    return apiError("UNAVAILABLE", "مش قادرين نحدّث الرسالة دلوقتي.", 503);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  if (!sameOriginRequest(request)) return apiError("FORBIDDEN", "الطلب مش مسموح.", 403);
  const { id } = await params;
  if (!messageIdSchema.safeParse(id).success) return apiError("NOT_FOUND", "الزينة مش موجودة.", 404);
  try {
    const streetId = await ownerId(request);
    if (!streetId) return apiError("UNAUTHORIZED", "سجّل الدخول بكود الحارة أولًا.", 401);
    if (!await deleteOwnerMessage(streetId, id)) return apiError("NOT_FOUND", "الزينة مش موجودة.", 404);
    return new Response(null, { status: 204, headers: { "Cache-Control": "private, no-store, max-age=0", "Pragma": "no-cache", "Referrer-Policy": "no-referrer" } });
  } catch {
    return apiError("UNAVAILABLE", "مش قادرين نحذف الزينة دلوقتي.", 503);
  }
}
