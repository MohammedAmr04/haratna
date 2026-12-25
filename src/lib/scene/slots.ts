export type OrnamentType = "lantern" | "crescent" | "star" | "bunting" | "heart" | "drum";

export type OrnamentSlot = {
  id: string;
  position: [number, number, number];
  rotation: [number, number, number];
  supportedTypes: OrnamentType[];
};

const allTypes: OrnamentType[] = ["lantern", "crescent", "star", "bunting", "heart", "drum"];

// Stable proof-of-concept catalog. Keep this file free of Three.js imports for later server reuse.
export const sceneSlots: OrnamentSlot[] = Array.from({ length: 12 }, (_, index) => {
  const x = -2.45 + index * 0.445;
  const layer = index % 3;
  return {
    id: `v1-rope-a-${String(index + 1).padStart(2, "0")}`,
    position: [x, 1.18 + Math.sin((index / 11) * Math.PI) * 0.12, 0.72 + (layer - 1) * 0.1],
    rotation: [0, 0, 0],
    supportedTypes: allTypes,
  };
});

export const sampleOrnaments: { slotId: string; type: OrnamentType; color: string }[] = [
  { slotId: "v1-rope-a-02", type: "lantern", color: "#e9b65b" },
  { slotId: "v1-rope-a-04", type: "star", color: "#e9b65b" },
  { slotId: "v1-rope-a-06", type: "heart", color: "#c96b62" },
  { slotId: "v1-rope-a-08", type: "crescent", color: "#e9b65b" },
  { slotId: "v1-rope-a-10", type: "drum", color: "#477f77" },
  { slotId: "v1-rope-a-12", type: "bunting", color: "#d08050" },
];

const ornamentCycle: { type: OrnamentType; color: string }[] = [
  { type: "lantern", color: "#e9b65b" },
  { type: "crescent", color: "#e9b65b" },
  { type: "star", color: "#e9b65b" },
  { type: "bunting", color: "#d08050" },
  { type: "heart", color: "#c96b62" },
  { type: "drum", color: "#477f77" },
];

export const fullCapacityOrnaments = sceneSlots.map((slot, index) => ({
  slotId: slot.id,
  ...ornamentCycle[index % ornamentCycle.length],
}));
