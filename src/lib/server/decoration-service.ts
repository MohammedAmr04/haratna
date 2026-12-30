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

function payloadDigest(input: DecorationInput): string {
  return createHash("sha256").update(JSON.stringify(input), "utf8").digest("hex");
}

export async function submitDecoration(publicSlug: string, input: DecorationInput, context: { clientIp: string; idempotencyKey: string }): Promise<DecorationSubmitResult> {
  const street = await getPrisma().street.findUnique({ where: { publicSlug }, select: { id: true } });
  if (!street) return { kind: "not-found" };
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
      data: { id, streetId: street.id, slotId: slot.id, type: input.type, color: input.color, senderName: input.isAnonymous ? null : input.senderName ?? null, isAnonymous: input.isAnonymous, message: input.message },
    });
    await tx.idempotencyRecord.create({ data: { scope, requestKey: key, requestDigest: digest, resourceId: id, expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) } });
    const decorationCount = await tx.decoration.count({ where: { streetId: street.id } });
    return { kind: "created", decoration: { id, slotId: slot.id, type: input.type, color: input.color }, decorationCount };
  });
}

export type OwnerMessagesResult = { locked: true; unlockAt: Date | null; serverNow: Date; count: number } | { locked: false; unlockAt: Date; serverNow: Date; messages: OwnerMessage[] };

export async function getOwnerMessages(streetId: string): Promise<OwnerMessagesResult> {
  const config = await getPrisma().productConfig.findUnique({ where: { id: "ramadan-default" }, select: { unlockAt: true } });
  const serverNow = new Date();
  const unlockAt = config?.unlockAt ?? null;
  if (!unlockAt || serverNow < unlockAt) {
    const count = await getPrisma().decoration.count({ where: { streetId } });
    return { locked: true, unlockAt, serverNow, count };
  }
  const messages = await getPrisma().decoration.findMany({
    where: { streetId }, orderBy: { createdAt: "asc" }, take: 200,
    select: { id: true, slotId: true, type: true, color: true, message: true, senderName: true, isAnonymous: true, openedAt: true, createdAt: true },
  });
  return { locked: false, unlockAt, serverNow, messages };
}

export async function getOwnerMessage(streetId: string, messageId: string): Promise<OwnerMessage | null> {
  const config = await getPrisma().productConfig.findUnique({ where: { id: "ramadan-default" }, select: { unlockAt: true } });
  if (!config?.unlockAt || new Date() < config.unlockAt) throw new MessagesLockedError();
  return getPrisma().decoration.findFirst({
    where: { id: messageId, streetId },
    select: { id: true, slotId: true, type: true, color: true, message: true, senderName: true, isAnonymous: true, openedAt: true, createdAt: true },
  });
}

export async function markOwnerMessageOpened(streetId: string, messageId: string): Promise<boolean> {
  const config = await getPrisma().productConfig.findUnique({ where: { id: "ramadan-default" }, select: { unlockAt: true } });
  if (!config?.unlockAt || new Date() < config.unlockAt) throw new MessagesLockedError();
  const result = await getPrisma().decoration.updateMany({ where: { id: messageId, streetId, openedAt: null }, data: { openedAt: new Date() } });
  if (result.count === 1) return true;
  return Boolean(await getPrisma().decoration.findFirst({ where: { id: messageId, streetId }, select: { id: true } }));
}

export async function deleteOwnerMessage(streetId: string, messageId: string): Promise<boolean> {
  const result = await getPrisma().decoration.deleteMany({ where: { id: messageId, streetId } });
  return result.count === 1;
}
