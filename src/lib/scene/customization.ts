import { z } from "zod";

export const streetCustomizationSchema = z.object({
  buildingPalette: z.enum(["sand", "terracotta", "blue"]),
  atmosphere: z.enum(["sunset", "night", "suhoor"]),
  facadeStyle: z.enum(["arches", "mashrabiya", "rooftops"]),
  characterPreset: z.enum(["none", "mesaharaty", "lantern-carrier", "neighbor", "storyteller"]),
  characterColor: z.enum(["gold", "terracotta", "emerald", "blue"]),
}).strict();

export type StreetCustomization = z.infer<typeof streetCustomizationSchema>;

export const defaultStreetCustomization: StreetCustomization = {
  buildingPalette: "sand",
  atmosphere: "night",
  facadeStyle: "arches",
  characterPreset: "none",
  characterColor: "gold",
};
