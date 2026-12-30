import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { canonicalizeAccessCode, createAccessCode, createOpaqueToken, createPublicSlug, digestAccessCode, digestOpaqueToken, digestSessionToken } from "../security/credentials";
import { consumeRateLimit } from "./rate-limit";
import { getPrisma } from "./db";
import { getServerEnv } from "./env";
import { sendOneTimeLinkEmail } from "./email-transport";
import type { Locale } from "../i18n";
import type { StreetCustomization } from "../scene/customization";

const SESSION_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;
const VERIFY_LIFETIME_MS = 24 * 60 * 60 * 1000;
const RECOVERY_LIFETIME_MS = 15 * 60 * 1000;
const IDEMPOTENCY_LIFETIME_MS = 24 * 60 * 60 * 1000;

export type AuthRequestContext = { clientIp: string; origin: string; locale?: Locale };
export type CreateRequestContext = AuthRequestContext & { idempotencyKey: string };
export type CreateStreetResult =
  | { kind: "created"; publicSlug: string; ownerName: string; accessCode: string; sessionToken: string; sessionExpiresAt: Date; emailVerificationPending: boolean; emailDeliveryFailed: boolean }
  | { kind: "replayed" }
  | { kind: "conflict" };
export type RecoveryResult =
  | { kind: "recovered"; publicSlug: string; ownerName: string; accessCode: string; sessionToken: string; sessionExpiresAt: Date }
  | { kind: "verified" }
  | { kind: "invalid" };

export class RateLimitExceededError extends Error {
  constructor(readonly retryAfterSeconds: number) {
    super("Rate limit exceeded.");
  }
}

async function assertAllowed(purpose: string, key: string, limit: number, windowSeconds: number): Promise<void> {
  const result = await consumeRateLimit({ purpose, key, limit, windowSeconds });
  if (!result.allowed) throw new RateLimitExceededError(result.retryAfterSeconds);
}

function requestDigest(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value), "utf8").digest("hex");
}

function sessionExpiry(now = new Date()): Date {
  return new Date(now.getTime() + SESSION_LIFETIME_MS);
}

function isUniqueConstraint(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}

async function existingCreateResult(key: string, digest: string): Promise<CreateStreetResult | null> {
  const record = await getPrisma().idempotencyRecord.findUnique({ where: { scope_requestKey: { scope: "street-create", requestKey: key } } });
  if (!record) return null;
  return record.requestDigest === digest ? { kind: "replayed" } : { kind: "conflict" };
}

export async function createStreet(input: { ownerName: string; email?: string; customization?: StreetCustomization }, context: CreateRequestContext): Promise<CreateStreetResult> {
  await assertAllowed("street-create-ip", context.clientIp, 5, 60 * 60);
  const idempotencyKey = context.idempotencyKey.trim();
  if (idempotencyKey.length < 8 || idempotencyKey.length > 128) return { kind: "conflict" };

  const ownerName = input.ownerName.trim();
  const email = input.email?.trim().toLowerCase() || undefined;
  const digest = requestDigest({ ownerName, email, customization: input.customization });
  const existing = await existingCreateResult(idempotencyKey, digest);
  if (existing) return existing;

  const env = getServerEnv();
  const now = new Date();
  const sessionExpiresAt = sessionExpiry(now);

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const accessCode = createAccessCode();
    const publicSlug = createPublicSlug();
    const sessionToken = createOpaqueToken();
    const verificationToken = email ? createOpaqueToken() : undefined;
    const streetId = randomUUID();

    try {
      await getPrisma().$transaction(async (tx) => {
        await tx.street.create({
          data: {
            id: streetId,
            publicSlug,
            ownerName,
            accessCodeDigest: digestAccessCode(accessCode, env.ACCESS_CODE_PEPPER),
            email,
            ...input.customization,
          },
        });
        await tx.session.create({
          data: { streetId, tokenDigest: digestSessionToken(sessionToken, env.SESSION_TOKEN_PEPPER), expiresAt: sessionExpiresAt },
        });
        await tx.idempotencyRecord.create({
          data: {
            scope: "street-create",
            requestKey: idempotencyKey,
            requestDigest: digest,
            resourceId: streetId,
            expiresAt: new Date(now.getTime() + IDEMPOTENCY_LIFETIME_MS),
          },
        });
        if (email && verificationToken) {
          await tx.emailToken.create({
            data: {
              streetId,
              purpose: "verify",
              targetEmail: email,
              tokenDigest: digestOpaqueToken(verificationToken),
              expiresAt: new Date(now.getTime() + VERIFY_LIFETIME_MS),
            },
          });
        }
      });

      let emailDeliveryFailed = false;
      if (email && verificationToken) {
        try {
          await sendOneTimeLinkEmail({ to: email, purpose: "verify", token: verificationToken, requestOrigin: context.origin, locale: context.locale });
        } catch {
          emailDeliveryFailed = true;
        }
      }

      return {
        kind: "created",
        publicSlug,
        ownerName,
        accessCode,
        sessionToken,
        sessionExpiresAt,
        emailVerificationPending: Boolean(email),
        emailDeliveryFailed,
      };
    } catch (error) {
      if (!isUniqueConstraint(error)) throw error;
      const replay = await existingCreateResult(idempotencyKey, digest);
      if (replay) return replay;
    }
  }

  throw new Error("Could not create a unique street.");
}

export async function authenticateOwner(publicSlug: string, accessCode: string, context: AuthRequestContext): Promise<{
  publicSlug: string;
  ownerName: string;
  sessionToken: string;
  sessionExpiresAt: Date;
} | null> {
  await assertAllowed("auth-access-ip", context.clientIp, 5, 15 * 60);
  const canonical = canonicalizeAccessCode(accessCode);
  if (!canonical) return null;
  const env = getServerEnv();
  const codeDigest = digestAccessCode(canonical, env.ACCESS_CODE_PEPPER);
  await assertAllowed("auth-access-code", codeDigest, 5, 15 * 60);

  const street = await getPrisma().street.findFirst({
    where: { publicSlug, accessCodeDigest: codeDigest },
    select: { id: true, publicSlug: true, ownerName: true },
  });
  if (!street) return null;

  const sessionToken = createOpaqueToken();
  const sessionExpiresAt = sessionExpiry();
  await getPrisma().session.create({
    data: {
      streetId: street.id,
      tokenDigest: digestSessionToken(sessionToken, env.SESSION_TOKEN_PEPPER),
      expiresAt: sessionExpiresAt,
    },
  });

  return { publicSlug: street.publicSlug, ownerName: street.ownerName, sessionToken, sessionExpiresAt };
}

export async function resolveSession(sessionToken: string): Promise<{ streetId: string; publicSlug: string; ownerName: string } | null> {
  if (!sessionToken || sessionToken.length > 128) return null;
  const env = getServerEnv();
  const session = await getPrisma().session.findFirst({
    where: {
      tokenDigest: digestSessionToken(sessionToken, env.SESSION_TOKEN_PEPPER),
      revokedAt: null,
      expiresAt: { gt: new Date() },
    },
    select: { streetId: true, street: { select: { publicSlug: true, ownerName: true } } },
  });
  if (!session) return null;
  return { streetId: session.streetId, publicSlug: session.street.publicSlug, ownerName: session.street.ownerName };
}

export async function revokeSession(sessionToken: string): Promise<void> {
  if (!sessionToken || sessionToken.length > 128) return;
  const env = getServerEnv();
  await getPrisma().session.updateMany({
    where: { tokenDigest: digestSessionToken(sessionToken, env.SESSION_TOKEN_PEPPER), revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function requestRecovery(emailInput: string, context: CreateRequestContext): Promise<void> {
  const email = emailInput.trim().toLowerCase();
  const emailDigest = createHash("sha256").update(email, "utf8").digest("hex");
  const ipLimit = await consumeRateLimit({ purpose: "auth-recover-ip", key: context.clientIp, limit: 3, windowSeconds: 60 * 60 });
  const emailLimit = await consumeRateLimit({ purpose: "auth-recover-email", key: emailDigest, limit: 3, windowSeconds: 60 * 60 });
  if (!ipLimit.allowed || !emailLimit.allowed) return;

  const requestKey = context.idempotencyKey.trim();
  if (requestKey.length < 8 || requestKey.length > 128) return;
  const digest = requestDigest({ email });
  const now = new Date();
  const tokenRows = await getPrisma().$transaction(async (tx) => {
    const prior = await tx.idempotencyRecord.findUnique({ where: { scope_requestKey: { scope: "recovery-request", requestKey } } });
    if (prior) return [];

    const streets = await tx.street.findMany({
      where: { email, emailVerifiedAt: { not: null } },
      select: { id: true },
      take: 10,
    });
    const pending = streets.map((street) => ({ streetId: street.id, token: createOpaqueToken() }));
    for (const item of pending) {
      await tx.emailToken.create({
        data: {
          streetId: item.streetId,
          purpose: "recover",
          targetEmail: email,
          tokenDigest: digestOpaqueToken(item.token),
          expiresAt: new Date(now.getTime() + RECOVERY_LIFETIME_MS),
        },
      });
    }
    await tx.idempotencyRecord.create({
      data: {
        scope: "recovery-request",
        requestKey,
        requestDigest: digest,
        expiresAt: new Date(now.getTime() + IDEMPOTENCY_LIFETIME_MS),
      },
    });
    return pending;
  }).catch((error: unknown) => {
    if (isUniqueConstraint(error)) return [];
    throw error;
  });

  for (const item of tokenRows) {
    try {
      await sendOneTimeLinkEmail({ to: email, purpose: "recover", token: item.token, requestOrigin: context.origin, locale: context.locale });
    } catch {
      // The HTTP response stays neutral whether the address matches or delivery fails.
    }
  }
}

export async function requestEmailVerification(sessionToken: string, context: AuthRequestContext): Promise<boolean> {
  const session = await resolveSession(sessionToken);
  if (!session) return false;
  await assertAllowed("auth-verify-email", `${context.clientIp}:${session.streetId}`, 3, 60 * 60);

  const street = await getPrisma().street.findUnique({
    where: { id: session.streetId },
    select: { id: true, email: true, emailVerifiedAt: true },
  });
  if (!street?.email || street.emailVerifiedAt) return false;

  const token = createOpaqueToken();
  await getPrisma().emailToken.create({
    data: {
      streetId: street.id,
      purpose: "verify",
      targetEmail: street.email,
      tokenDigest: digestOpaqueToken(token),
      expiresAt: new Date(Date.now() + VERIFY_LIFETIME_MS),
    },
  });
  try {
    await sendOneTimeLinkEmail({ to: street.email, purpose: "verify", token, requestOrigin: context.origin, locale: context.locale });
  } catch {
    return false;
  }
  return true;
}

export async function redeemEmailToken(token: string, purpose: "verify" | "recover"): Promise<RecoveryResult> {
  if (token.length < 40 || token.length > 200) return { kind: "invalid" };
  const now = new Date();
  const env = getServerEnv();

  if (purpose === "verify") {
    const result = await getPrisma().$transaction(async (tx) => {
      const row = await tx.emailToken.findFirst({
        where: { tokenDigest: digestOpaqueToken(token), purpose, usedAt: null, expiresAt: { gt: now } },
        select: { id: true, streetId: true, targetEmail: true },
      });
      if (!row) return false;
      const street = await tx.street.findFirst({
        where: { id: row.streetId, email: row.targetEmail },
        select: { id: true },
      });
      if (!street) return false;
      const consumed = await tx.emailToken.updateMany({ where: { id: row.id, usedAt: null, expiresAt: { gt: now } }, data: { usedAt: now } });
      if (consumed.count !== 1) return false;
      await tx.emailToken.updateMany({ where: { streetId: street.id, purpose: "verify", usedAt: null }, data: { usedAt: now } });
      await tx.street.update({ where: { id: street.id }, data: { emailVerifiedAt: now } });
      return true;
    });
    return result ? { kind: "verified" } : { kind: "invalid" };
  }

  const newAccessCode = createAccessCode();
  const sessionToken = createOpaqueToken();
  const sessionExpiresAt = sessionExpiry(now);
  const result = await getPrisma().$transaction(async (tx) => {
    const row = await tx.emailToken.findFirst({
      where: { tokenDigest: digestOpaqueToken(token), purpose: "recover", usedAt: null, expiresAt: { gt: now } },
      select: { id: true, streetId: true, targetEmail: true },
    });
    if (!row) return null;
    const street = await tx.street.findFirst({
      where: { id: row.streetId, email: row.targetEmail, emailVerifiedAt: { not: null } },
      select: { id: true, publicSlug: true, ownerName: true },
    });
    if (!street) return null;
    const consumed = await tx.emailToken.updateMany({ where: { id: row.id, usedAt: null, expiresAt: { gt: now } }, data: { usedAt: now } });
    if (consumed.count !== 1) return null;

    await tx.street.update({
      where: { id: street.id },
      data: { accessCodeDigest: digestAccessCode(newAccessCode, env.ACCESS_CODE_PEPPER) },
    });
    await tx.session.updateMany({ where: { streetId: street.id, revokedAt: null }, data: { revokedAt: now } });
    await tx.emailToken.updateMany({
      where: { streetId: street.id, purpose: "recover", usedAt: null },
      data: { usedAt: now },
    });
    await tx.session.create({
      data: { streetId: street.id, tokenDigest: digestSessionToken(sessionToken, env.SESSION_TOKEN_PEPPER), expiresAt: sessionExpiresAt },
    });
    return street;
  });

  if (!result) return { kind: "invalid" };
  return { kind: "recovered", publicSlug: result.publicSlug, ownerName: result.ownerName, accessCode: newAccessCode, sessionToken, sessionExpiresAt };
}
