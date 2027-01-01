import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { getPrisma } from "./db";

export type AdminAnalyticsDays = 7 | 30 | 90;
export type DailyMetric = { day: string; count: number };
export type AdminMetrics = {
  totals: {
    streets: number;
    decorations: number;
    emailAddresses: number;
    verifiedEmailAddresses: number;
    verifiedEmailRate: number;
    unlockState: "unconfigured" | "scheduled" | "open";
    unlockAt: Date | null;
    eidUnlockAt: Date | null;
  };
  series: { streets: DailyMetric[]; decorations: DailyMetric[] };
};

async function dailySeries(prisma: Prisma.TransactionClient, table: "Street" | "Decoration", days: AdminAnalyticsDays): Promise<DailyMetric[]> {
  const rows = table === "Street"
    ? await prisma.$queryRaw<Array<{ day: string; count: number }>>`
    WITH days AS (
      SELECT generate_series(
        date_trunc('day', NOW() AT TIME ZONE 'Africa/Cairo') - make_interval(days => ${days - 1}),
        date_trunc('day', NOW() AT TIME ZONE 'Africa/Cairo'),
        INTERVAL '1 day'
      ) AS day
    ), counts AS (
      SELECT date_trunc('day', "createdAt" AT TIME ZONE 'Africa/Cairo') AS day, COUNT(*)::int AS count
      FROM "Street"
      WHERE "createdAt" >= (
        date_trunc('day', NOW() AT TIME ZONE 'Africa/Cairo') - make_interval(days => ${days - 1})
      ) AT TIME ZONE 'Africa/Cairo'
      GROUP BY 1
    )
    SELECT to_char(days.day, 'YYYY-MM-DD') AS day, COALESCE(counts.count, 0)::int AS count
    FROM days
    LEFT JOIN counts ON counts.day = days.day
    ORDER BY days.day
  `
    : await prisma.$queryRaw<Array<{ day: string; count: number }>>`
    WITH days AS (
      SELECT generate_series(
        date_trunc('day', NOW() AT TIME ZONE 'Africa/Cairo') - make_interval(days => ${days - 1}),
        date_trunc('day', NOW() AT TIME ZONE 'Africa/Cairo'),
        INTERVAL '1 day'
      ) AS day
    ), counts AS (
      SELECT date_trunc('day', "createdAt" AT TIME ZONE 'Africa/Cairo') AS day, COUNT(*)::int AS count
      FROM "Decoration"
      WHERE "createdAt" >= (
        date_trunc('day', NOW() AT TIME ZONE 'Africa/Cairo') - make_interval(days => ${days - 1})
      ) AT TIME ZONE 'Africa/Cairo'
      GROUP BY 1
    )
    SELECT to_char(days.day, 'YYYY-MM-DD') AS day, COALESCE(counts.count, 0)::int AS count
    FROM days
    LEFT JOIN counts ON counts.day = days.day
    ORDER BY days.day
  `;
  return rows;
}

export async function getAdminMetrics(days: AdminAnalyticsDays): Promise<AdminMetrics> {
  const prisma = getPrisma();
  const { streets, decorations, emailAddresses, verifiedEmailAddresses, productConfig, streetsByDay, decorationsByDay } = await prisma.$transaction(async (tx) => {
    const [streets, decorations, emailAddresses, verifiedEmailAddresses, productConfig, streetsByDay, decorationsByDay] = await Promise.all([
      tx.street.count(),
      tx.decoration.count(),
      tx.street.count({ where: { email: { not: null } } }),
      tx.street.count({ where: { email: { not: null }, emailVerifiedAt: { not: null } } }),
      tx.productConfig.findUnique({ where: { id: "ramadan-default" }, select: { unlockAt: true, eidUnlockAt: true } }),
      dailySeries(tx, "Street", days),
      dailySeries(tx, "Decoration", days),
    ]);
    return { streets, decorations, emailAddresses, verifiedEmailAddresses, productConfig, streetsByDay, decorationsByDay };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
  const unlockAt = productConfig?.unlockAt ?? null;

  return {
    totals: {
      streets,
      decorations,
      emailAddresses,
      verifiedEmailAddresses,
      verifiedEmailRate: emailAddresses === 0 ? 0 : Math.round((verifiedEmailAddresses / emailAddresses) * 1000) / 10,
      unlockState: unlockAt === null ? "unconfigured" : unlockAt.getTime() <= Date.now() ? "open" : "scheduled",
      unlockAt,
      eidUnlockAt: productConfig?.eidUnlockAt ?? null,
    },
    series: { streets: streetsByDay, decorations: decorationsByDay },
  };
}
