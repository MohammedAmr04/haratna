import "server-only";
import type { PublicStreet } from "../demo/public-street";
import { toPublicStreet, type PublicDecoration } from "../demo/public-street";
import { getPrisma } from "./db";

export async function getPublicStreet(publicSlug: string): Promise<PublicStreet | null> {
  const street = await getPrisma().street.findUnique({
    where: { publicSlug },
    select: {
      publicSlug: true,
      ownerName: true,
      decorations: { select: { id: true, slotId: true, type: true, color: true }, orderBy: { createdAt: "asc" } },
    },
  });
  if (!street) return null;

  const decorations: PublicDecoration[] = street.decorations.map((decoration) => ({
    id: decoration.id,
    slotId: decoration.slotId,
    type: decoration.type,
    color: decoration.color,
  }));
  return toPublicStreet({ publicSlug: street.publicSlug, ownerName: street.ownerName, decorations });
}

export async function getOwnerStreetSummary(streetId: string): Promise<{
  publicSlug: string;
  ownerName: string;
  decorationCount: number;
  unlockAt: Date | null;
  serverNow: Date;
  emailVerified: boolean;
  hasEmail: boolean;
  isUnlocked: boolean;
}> {
  const [street, productConfig] = await Promise.all([
    getPrisma().street.findUniqueOrThrow({
      where: { id: streetId },
      select: { publicSlug: true, ownerName: true, email: true, emailVerifiedAt: true, _count: { select: { decorations: true } } },
    }),
    getPrisma().productConfig.findUnique({ where: { id: "ramadan-default" }, select: { unlockAt: true } }),
  ]);
  const serverNow = new Date();
  const unlockAt = productConfig?.unlockAt ?? null;
  return {
    publicSlug: street.publicSlug,
    ownerName: street.ownerName,
    decorationCount: street._count.decorations,
    unlockAt,
    serverNow,
    emailVerified: Boolean(street.emailVerifiedAt),
    hasEmail: Boolean(street.email),
    isUnlocked: unlockAt !== null && serverNow >= unlockAt,
  };
}
