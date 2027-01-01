import "server-only";
import type { PublicStreet } from "../demo/public-street";
import { toPublicStreet, type OwnerDecorationPreview, type PublicDecoration } from "../demo/public-street";
import { getPrisma } from "./db";
import { defaultStreetCustomization, streetCustomizationSchema, type StreetCustomization } from "../scene/customization";

export async function getPublicStreet(publicSlug: string): Promise<PublicStreet | null> {
  const street = await getPrisma().street.findUnique({
    where: { publicSlug },
    select: {
      publicSlug: true,
      ownerName: true,
      buildingPalette: true,
      atmosphere: true,
      facadeStyle: true,
      characterPreset: true,
      characterColor: true,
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
  const customization = streetCustomizationSchema.safeParse({
    buildingPalette: street.buildingPalette,
    atmosphere: street.atmosphere,
    facadeStyle: street.facadeStyle,
    characterPreset: street.characterPreset,
    characterColor: street.characterColor,
  });
  return toPublicStreet({
    publicSlug: street.publicSlug,
    ownerName: street.ownerName,
    decorations,
    customization: customization.success ? customization.data : defaultStreetCustomization,
  });
}

export async function getOwnerStreetSummary(streetId: string): Promise<{
  publicSlug: string;
  ownerName: string;
  decorationCount: number;
  decorations: OwnerDecorationPreview[];
  unlockAt: Date | null;
  eidUnlockAt: Date | null;
  serverNow: Date;
  emailVerified: boolean;
  hasEmail: boolean;
  isUnlocked: boolean;
  customization: StreetCustomization;
}> {
  const [street, productConfig] = await Promise.all([
    getPrisma().street.findUniqueOrThrow({
      where: { id: streetId },
      select: {
        publicSlug: true, ownerName: true, email: true, emailVerifiedAt: true,
        buildingPalette: true, atmosphere: true, facadeStyle: true, characterPreset: true, characterColor: true,
        decorations: {
          select: { id: true, slotId: true, type: true, color: true, senderName: true, isAnonymous: true },
          orderBy: { createdAt: "asc" },
        },
      },
    }),
    getPrisma().productConfig.findUnique({ where: { id: "ramadan-default" }, select: { unlockAt: true, eidUnlockAt: true } }),
  ]);
  const serverNow = new Date();
  const unlockAt = productConfig?.unlockAt ?? null;
  return {
    publicSlug: street.publicSlug,
    ownerName: street.ownerName,
    decorationCount: street.decorations.length,
    decorations: street.decorations,
    unlockAt,
    eidUnlockAt: productConfig?.eidUnlockAt ?? null,
    serverNow,
    emailVerified: Boolean(street.emailVerifiedAt),
    hasEmail: Boolean(street.email),
    isUnlocked: unlockAt !== null && serverNow >= unlockAt,
    customization: {
      buildingPalette: street.buildingPalette as StreetCustomization["buildingPalette"],
      atmosphere: street.atmosphere as StreetCustomization["atmosphere"],
      facadeStyle: street.facadeStyle as StreetCustomization["facadeStyle"],
      characterPreset: street.characterPreset as StreetCustomization["characterPreset"],
      characterColor: street.characterColor as StreetCustomization["characterColor"],
    },
  };
}

export async function updateOwnerStreetCustomization(streetId: string, customization: StreetCustomization): Promise<void> {
  await getPrisma().street.update({ where: { id: streetId }, data: customization });
}
