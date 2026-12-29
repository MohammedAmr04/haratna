import type { OrnamentType } from "./slots";

const colorByName: Record<string, string> = {
  gold: "#e9b65b",
  terracotta: "#ac5941",
  emerald: "#397d77",
  cream: "#f5e5c8",
  blue: "#627fa7",
};

const scaleByType: Record<OrnamentType, number> = {
  lantern: 0.9,
  crescent: 0.72,
  star: 0.9,
  bunting: 0.9,
  heart: 0.72,
  drum: 0.88,
};

export function ornamentColor(value: string): string {
  return colorByName[value] ?? value;
}

export function ornamentScale(type: OrnamentType): number {
  return scaleByType[type];
}
