import type { OrnamentType } from "./slots";

const colorByName: Record<string, string> = {
  gold: "#e9b65b",
  terracotta: "#ac5941",
  emerald: "#397d77",
  cream: "#f5e5c8",
  blue: "#627fa7",
};

const scaleByType: Record<OrnamentType, number> = {
  lantern: 1.02,
  crescent: 0.88,
  star: 1.02,
  bunting: 1.02,
  heart: 0.88,
  drum: 1,
};

export function ornamentColor(value: string): string {
  return colorByName[value] ?? value;
}

export function ornamentScale(type: OrnamentType): number {
  return scaleByType[type];
}
