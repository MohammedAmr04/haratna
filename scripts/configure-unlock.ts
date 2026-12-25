import "dotenv/config";
import { getPrisma } from "../src/lib/server/db";
import { parseConfirmedUtcUnlock } from "../src/lib/validation/unlock";

const unlockAt = parseConfirmedUtcUnlock(process.env.RAMADAN_UNLOCK_AT, process.env.CONFIRM_RAMADAN_UNLOCK_AT);

const prisma = getPrisma();
try {
  const existing = await prisma.productConfig.findUnique({ where: { id: "ramadan-default" }, select: { unlockAt: true } });
  if (existing?.unlockAt && existing.unlockAt <= new Date()) {
    throw new Error("The message reveal has already started; this command will not change it.");
  }

  await prisma.productConfig.upsert({
    where: { id: "ramadan-default" },
    create: { id: "ramadan-default", unlockAt },
    update: { unlockAt },
  });
  console.info("Ramadan unlock timestamp configured.");
} finally {
  await prisma.$disconnect();
}
