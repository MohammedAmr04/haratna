import { getPrisma } from "../src/lib/server/db";

const prisma = getPrisma();
const now = new Date();
const [sessions, tokens, idempotency, rateLimits] = await Promise.all([
  prisma.session.deleteMany({ where: { OR: [{ expiresAt: { lte: now } }, { revokedAt: { not: null } }] } }),
  prisma.emailToken.deleteMany({ where: { OR: [{ expiresAt: { lte: now } }, { usedAt: { not: null } }] } }),
  prisma.idempotencyRecord.deleteMany({ where: { expiresAt: { lte: now } } }),
  prisma.rateLimitBucket.deleteMany({ where: { expiresAt: { lte: now } } }),
]);
console.info(`Expired records removed: sessions=${sessions.count}, tokens=${tokens.count}, idempotency=${idempotency.count}, rateLimits=${rateLimits.count}`);
await prisma.$disconnect();
