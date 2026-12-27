import "server-only";
import { Prisma } from "@/generated/prisma/client";
import type { Locale } from "@/lib/i18n";
import { getPrisma } from "./db";
import { sendAdminOtpEmail } from "./email-transport";
import { adminOtpMatches, createAdminOtpCode, digestAdminOtp, getAdminEmail, hashAdminPassword } from "./admin-auth";
import { consumeRateLimit } from "./rate-limit";

export type AdminOtpPurpose = "activation" | "reset";
export type AdminOtpRequestResult = { kind: "accepted" } | { kind: "rate-limited"; retryAfterSeconds: number };

export class AdminEmailUnavailableError extends Error {
  constructor() { super("Admin email is not configured."); }
}

function hasPrismaCode(error: unknown, code: string): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === code;
}

async function lockOtpPurpose(tx: Prisma.TransactionClient, purpose: AdminOtpPurpose): Promise<void> {
  await tx.$queryRaw`SELECT 1 AS locked FROM (SELECT pg_advisory_xact_lock(hashtext(${`haratna-admin-otp:${purpose}`})::bigint)) AS otp_lock`;
}

export async function requestAdminOtp(input: { purpose: AdminOtpPurpose; clientIp: string; locale: Locale }): Promise<AdminOtpRequestResult> {
  const email = getAdminEmail();
  if (!email) throw new AdminEmailUnavailableError();

  const [ipLimit, emailLimit] = await Promise.all([
    consumeRateLimit({ purpose: `admin-otp-${input.purpose}-ip`, key: input.clientIp, limit: 3, windowSeconds: 15 * 60 }),
    consumeRateLimit({ purpose: `admin-otp-${input.purpose}-email`, key: email, limit: 5, windowSeconds: 60 * 60 }),
  ]);
  if (!ipLimit.allowed || !emailLimit.allowed) return { kind: "rate-limited", retryAfterSeconds: Math.max(ipLimit.allowed ? 0 : ipLimit.retryAfterSeconds, emailLimit.allowed ? 0 : emailLimit.retryAfterSeconds) };

  const prisma = getPrisma();
  const delivered = await prisma.$transaction(async (tx) => {
    // Hold a database lock until SMTP has accepted this message so concurrent
    // requests cannot deliver an older code after a newer challenge is stored.
    await lockOtpPurpose(tx, input.purpose);
    const account = await tx.adminAccount.findUnique({ where: { id: "primary" }, select: { id: true } });
    if ((input.purpose === "activation" && account) || (input.purpose === "reset" && !account)) return true;

    const code = createAdminOtpCode();
    const codeDigest = digestAdminOtp(input.purpose, code);
    const now = new Date();
    await tx.adminOtp.upsert({
      where: { purpose: input.purpose },
      create: { purpose: input.purpose, codeDigest, expiresAt: new Date(now.getTime() + 10 * 60 * 1000), createdAt: now },
      update: { codeDigest, attempts: 0, expiresAt: new Date(now.getTime() + 10 * 60 * 1000), consumedAt: null, createdAt: now },
    });

    try {
      await sendAdminOtpEmail({ purpose: input.purpose, code, locale: input.locale });
      return true;
    } catch {
      await tx.adminOtp.updateMany({ where: { purpose: input.purpose, codeDigest, consumedAt: null }, data: { consumedAt: new Date() } });
      return false;
    }
  }, { timeout: 30_000 });
  if (!delivered) throw new AdminEmailUnavailableError();
  return { kind: "accepted" };
}

export async function completeAdminOtp(input: { purpose: AdminOtpPurpose; code: string; password: string }): Promise<boolean> {
  const passwordDigest = await hashAdminPassword(input.password);
  const prisma = getPrisma();
  const now = new Date();

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await prisma.$transaction(async (tx) => {
        await lockOtpPurpose(tx, input.purpose);
        const challenge = await tx.adminOtp.findUnique({ where: { purpose: input.purpose } });
        if (!challenge || challenge.consumedAt || challenge.expiresAt <= now || challenge.attempts >= 5) return false;

        if (!adminOtpMatches(input.purpose, input.code, challenge.codeDigest)) {
          const attempts = challenge.attempts + 1;
          await tx.adminOtp.updateMany({
            where: { purpose: input.purpose, codeDigest: challenge.codeDigest, consumedAt: null, expiresAt: { gt: now }, attempts: { lt: 5 } },
            data: { attempts: { increment: 1 }, ...(attempts >= 5 ? { consumedAt: now } : {}) },
          });
          return false;
        }

        const claimed = await tx.adminOtp.updateMany({
          where: { purpose: input.purpose, codeDigest: challenge.codeDigest, consumedAt: null, expiresAt: { gt: now }, attempts: { lt: 5 } },
          data: { consumedAt: now },
        });
        if (claimed.count !== 1) return false;

        const account = await tx.adminAccount.findUnique({ where: { id: "primary" }, select: { id: true } });
        if (input.purpose === "activation") {
          if (account) return false;
          await tx.adminAccount.create({ data: { id: "primary", passwordDigest } });
        } else {
          if (!account) return false;
          await tx.adminAccount.update({ where: { id: "primary" }, data: { passwordDigest } });
        }
        return true;
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error) {
      if (hasPrismaCode(error, "P2002")) return false;
      if (hasPrismaCode(error, "P2034") && attempt < 2) continue;
      const errorName = error instanceof Error ? error.name : "UnknownError";
      const errorCode = typeof error === "object" && error !== null && "code" in error ? String(error.code) : "none";
      console.error(`Admin OTP completion failed (${errorName}, ${errorCode})`);
      throw error;
    }
  }
  return false;
}
