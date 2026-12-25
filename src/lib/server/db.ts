import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../generated/prisma/client";
import { getServerEnv } from "./env";

const globalForPrisma = globalThis as typeof globalThis & { haratnaPrisma?: PrismaClient };

export function getPrisma(): PrismaClient {
  if (!globalForPrisma.haratnaPrisma) {
    const adapter = new PrismaPg({ connectionString: getServerEnv().DATABASE_URL });
    globalForPrisma.haratnaPrisma = new PrismaClient({ adapter });
  }
  return globalForPrisma.haratnaPrisma;
}
