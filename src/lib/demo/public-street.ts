import { sceneSlots, type OrnamentType } from "../scene/slots";
import { defaultStreetCustomization, type StreetCustomization } from "../scene/customization";

export type PublicDecoration = {
  id: string;
  slotId: string;
  type: OrnamentType;
  color: string;
};

export type OwnerDecorationPreview = PublicDecoration & {
  senderName: string | null;
  isAnonymous: boolean;
};

export type DecorationWithMessage = PublicDecoration & {
  message?: string;
  senderName?: string;
  isAnonymous?: boolean;
};

export type OwnerMessage = OwnerDecorationPreview & {
  message: string;
  openedAt: Date | null;
  createdAt: Date;
};

export type PublicStreet = {
  publicSlug: string;
  ownerName: string;
  layoutVersion: "v1";
  theme: "default";
  customization: StreetCustomization;
  decorationCount: number;
  decorations: PublicDecoration[];
};

export function toPublicStreet(input: {
  publicSlug: string;
  ownerName: string;
  decorations: DecorationWithMessage[];
  customization?: StreetCustomization;
}): PublicStreet {
  const decorations = input.decorations.map(({ id, slotId, type, color }) => ({ id, slotId, type, color }));
  return {
    publicSlug: input.publicSlug,
    ownerName: input.ownerName,
    layoutVersion: "v1",
    theme: "default",
    customization: input.customization ?? defaultStreetCustomization,
    decorationCount: decorations.length,
    decorations,
  };
}

export function addPublicDecoration(
  current: PublicDecoration[],
  type: OrnamentType,
  color: string,
): [PublicDecoration[] | null, PublicDecoration | null] {
  const occupiedSlots = new Set(current.map((decoration) => decoration.slotId));
  const slot = sceneSlots.find((candidate) => !occupiedSlots.has(candidate.id));
  if (!slot) return [null, null];

  const decoration: PublicDecoration = {
    id: `dec-${current.length + 1}`,
    slotId: slot.id,
    type,
    color,
  };
  return [[...current, decoration], decoration];
}
