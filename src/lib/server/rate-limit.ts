import "server-only";
import { createHmac } from "node:crypto";
import { getPrisma } from "./db";
import { getServerEnv } from "./env";

export type RateLimitOptions = {
  purpose: string;
  key: string;
  limit: number;
  windowSeconds: number;
  now?: Date;
};

export type RateLimitResult = { allowed: boolean; retryAfterSeconds: number };

export async function consumeRateLimit(options: RateLimitOptions): Promise<RateLimitResult> {
  if (!Number.isInteger(options.limit) || options.limit < 1 || options.windowSeconds < 1) {
    throw new Error("Invalid rate-limit configuration.");
  }

  const { RATE_LIMIT_PEPPER } = getServerEnv();
  const keyDigest = createHmac("sha256", RATE_LIMIT_PEPPER)
    .update(`${options.purpose}:${options.key.slice(0, 512)}`, "utf8")
    .digest("hex");
  const windowMs = options.windowSeconds * 1000;
  const now = options.now ?? new Date();
  const windowStart = new Date(Math.floor(now.getTime() / windowMs) * windowMs);
  const expiresAt = new Date(windowStart.getTime() + windowMs);
  const [bucket] = await getPrisma().$queryRaw<Array<{ count: number }>>`
    INSERT INTO "RateLimitBucket" ("keyDigest", "purpose", "windowStart", "count", "expiresAt")
    VALUES (${keyDigest}, ${options.purpose}, ${windowStart}, 1, ${expiresAt})
    ON CONFLICT ("keyDigest", "purpose", "windowStart")
    DO UPDATE SET "count" = "RateLimitBucket"."count" + 1
    RETURNING "count"
  `;

  return {
    allowed: bucket.count <= options.limit,
    retryAfterSeconds: Math.max(1, Math.ceil((expiresAt.getTime() - now.getTime()) / 1000)),
  };
}
