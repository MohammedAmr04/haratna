import "server-only";
import { createHash, randomUUID } from "node:crypto";
import type { DecorationColor, DecorationType } from "@/generated/prisma/client";
import type { OwnerMessage, PublicDecoration } from "../demo/public-street";
import { sceneSlots } from "../scene/slots";
import { consumeRateLimit } from "./rate-limit";
import { getPrisma } from "./db";

export type DecorationInput = { type: DecorationType; color: DecorationColor; senderName?: string; isAnonymous: boolean; message: string };
export type DecorationSubmitResult = { kind: "created" | "replayed"; decoration: PublicDecoration; decorationCount: number } | { kind: "conflict" } | { kind: "capacity" } | { kind: "not-found" };

export class DecorationRateLimitError extends Error {
  constructor(readonly retryAfterSeconds: number) { super("Decoration request limit reached."); }
}
export class MessagesLockedError extends Error {}
export class EidScheduleRequiredError extends Error {}

function payloadDigest(input: DecorationInput): string {
  return createHash("sha256").update(JSON.stringify(input), "utf8").digest("hex");
}

export async function submitDecoration(publicSlug: string, input: DecorationInput, context: { clientIp: string; idempotencyKey: string }): Promise<DecorationSubmitResult> {
  const [street, config] = await Promise.all([
    getPrisma().street.findUnique({ where: { publicSlug }, select: { id: true } }),
    getPrisma().productConfig.findUnique({ where: { id: "ramadan-default" }, select: { unlockAt: true, eidUnlockAt: true } }),
  ]);
  if (!street) return { kind: "not-found" };
  const now = new Date();
  const releaseAt = config?.unlockAt && now >= config.unlockAt
    ? config.eidUnlockAt
    : config?.unlockAt ?? null;
  if (config?.unlockAt && now >= config.unlockAt && !config.eidUnlockAt) throw new EidScheduleRequiredError();
  const key = context.idempotencyKey.trim();
  if (key.length < 8 || key.length > 128) return { kind: "conflict" };
  const ipLimit = await consumeRateLimit({ purpose: "decoration-submit-ip-street", key: `${context.clientIp}:${street.id}`, limit: 10, windowSeconds: 60 * 60 });
  const streetLimit = await consumeRateLimit({ purpose: "decoration-submit-street", key: street.id, limit: 40, windowSeconds: 60 });
  if (!ipLimit.allowed || !streetLimit.allowed) throw new DecorationRateLimitError(Math.max(ipLimit.retryAfterSeconds, streetLimit.retryAfterSeconds));
  const scope = `decoration:${publicSlug}`;
  const digest = payloadDigest(input);

  return getPrisma().$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Street" WHERE "id" = ${street.id}::uuid FOR UPDATE`;
    const previous = await tx.idempotencyRecord.findUnique({ where: { scope_requestKey: { scope, requestKey: key } } });
    if (previous) {
      if (previous.requestDigest !== digest || !previous.resourceId) return { kind: "conflict" };
      const decoration = await tx.decoration.findUnique({ where: { id: previous.resourceId }, select: { id: true, slotId: true, type: true, color: true, streetId: true } });
      if (!decoration || decoration.streetId !== street.id) return { kind: "conflict" };
      const decorationCount = await tx.decoration.count({ where: { streetId: street.id } });
      return { kind: "replayed", decoration: { id: decoration.id, slotId: decoration.slotId, type: decoration.type, color: decoration.color }, decorationCount };
    }

    const occupied = await tx.decoration.findMany({ where: { streetId: street.id }, select: { slotId: true } });
    const occupiedIds = new Set(occupied.map((item) => item.slotId));
    const slot = sceneSlots.find((candidate) => !occupiedIds.has(candidate.id) && candidate.supportedTypes.includes(input.type));
    if (!slot) return { kind: "capacity" };
    const id = randomUUID();
    await tx.decoration.create({
      data: { id, streetId: street.id, slotId: slot.id, type: input.type, color: input.color, senderName: input.isAnonymous ? null : input.senderName ?? null, isAnonymous: input.isAnonymous, message: input.message, releaseAt },
    });
    await tx.idempotencyRecord.create({ data: { scope, requestKey: key, requestDigest: digest, resourceId: id, expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) } });
    const decorationCount = await tx.decoration.count({ where: { streetId: street.id } });
    return { kind: "created", decoration: { id, slotId: slot.id, type: input.type, color: input.color }, decorationCount };
  });
}

export type OwnerMessagesResult = {
  serverNow: Date;
  ramadan: { locked: boolean; unlockAt: Date | null; count: number; messages?: OwnerMessage[] };
  eid: { locked: boolean; unlockAt: Date | null; count: number; messages?: OwnerMessage[] };
};

export async function getOwnerMessages(streetId: string): Promise<OwnerMessagesResult> {
  const config = await getPrisma().productConfig.findUnique({ where: { id: "ramadan-default" }, select: { unlockAt: true, eidUnlockAt: true } });
  const serverNow = new Date();
  const unlockAt = config?.unlockAt ?? null;
  const eidUnlockAt = config?.eidUnlockAt ?? null;
  const ramadanOpen = unlockAt !== null && serverNow >= unlockAt;
  const eidOpen = eidUnlockAt !== null && serverNow >= eidUnlockAt;
  const [ramadanCount, eidCount, messages] = await Promise.all([
    getPrisma().decoration.count({ where: { streetId, OR: [{ releaseAt: null }, ...(unlockAt ? [{ releaseAt: unlockAt }] : [])] } }),
    eidUnlockAt ? getPrisma().decoration.count({ where: { streetId, releaseAt: eidUnlockAt } }) : Promise.resolve(0),
    getPrisma().decoration.findMany({ where: { streetId, OR: [
      ...(ramadanOpen ? [{ releaseAt: null }, ...(unlockAt ? [{ releaseAt: unlockAt }] : [])] : []),
      ...(eidOpen && eidUnlockAt ? [{ releaseAt: eidUnlockAt }] : []),
    ] }, orderBy: { createdAt: "asc" }, take: 200,
    select: { id: true, slotId: true, type: true, color: true, message: true, senderName: true, isAnonymous: true, openedAt: true, createdAt: true, releaseAt: true },
    }),
  ]);
  return {
    serverNow,
    ramadan: { locked: !ramadanOpen, unlockAt, count: ramadanCount, ...(ramadanOpen ? { messages: messages.filter((item) => item.releaseAt === null || item.releaseAt.getTime() === unlockAt?.getTime()) } : {}) },
    eid: { locked: !eidOpen, unlockAt: eidUnlockAt, count: eidCount, ...(eidOpen ? { messages: messages.filter((item) => item.releaseAt?.getTime() === eidUnlockAt?.getTime()) } : {}) },
  };
}

export async function getOwnerMessage(streetId: string, messageId: string): Promise<OwnerMessage | null> {
  const config = await getPrisma().productConfig.findUnique({ where: { id: "ramadan-default" }, select: { unlockAt: true, eidUnlockAt: true } });
  const decoration = await getPrisma().decoration.findFirst({ where: { id: messageId, streetId }, select: { releaseAt: true } });
  if (!decoration) return null;
  const revealAt = decoration.releaseAt ?? config?.unlockAt ?? null;
  if (!revealAt || new Date() < revealAt) throw new MessagesLockedError();
  return getPrisma().decoration.findFirst({
    where: { id: messageId, streetId },
    select: { id: true, slotId: true, type: true, color: true, message: true, senderName: true, isAnonymous: true, openedAt: true, createdAt: true },
  });
}

export async function markOwnerMessageOpened(streetId: string, messageId: string): Promise<boolean> {
  const decoration = await getPrisma().decoration.findFirst({ where: { id: messageId, streetId }, select: { releaseAt: true } });
  if (!decoration) return false;
  const config = await getPrisma().productConfig.findUnique({ where: { id: "ramadan-default" }, select: { unlockAt: true } });
  const revealAt = decoration.releaseAt ?? config?.unlockAt ?? null;
  if (!revealAt || new Date() < revealAt) throw new MessagesLockedError();
  const result = await getPrisma().decoration.updateMany({ where: { id: messageId, streetId, openedAt: null }, data: { openedAt: new Date() } });
  if (result.count === 1) return true;
  return Boolean(await getPrisma().decoration.findFirst({ where: { id: messageId, streetId }, select: { id: true } }));
}

export async function deleteOwnerMessage(streetId: string, messageId: string): Promise<boolean> {
  const result = await getPrisma().decoration.deleteMany({ where: { id: messageId, streetId } });
  return result.count === 1;
}
