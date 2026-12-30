export type OrnamentType = "lantern" | "crescent" | "star" | "bunting" | "heart" | "drum";

export type OrnamentSlot = {
  id: string;
  position: [number, number, number];
  rotation: [number, number, number];
  supportedTypes: OrnamentType[];
};

const allTypes: OrnamentType[] = ["lantern", "crescent", "star", "bunting", "heart", "drum"];

export const decorationCapacity = 200;

// Keep the original twelve IDs and positions intact for streets already in use.
export const additionalRopes = [
  { id: "b", y: 1.05, z: 1.62, count: 24 },
  { id: "c", y: 1.42, z: 1.43, count: 24 },
  { id: "d", y: 1.79, z: 1.23, count: 24 },
  { id: "e", y: 2.16, z: 1.03, count: 24 },
  { id: "f", y: 2.52, z: 0.57, count: 23 },
  { id: "g", y: 2.55, z: -0.14, count: 23 },
  { id: "h", y: 2.32, z: -0.87, count: 23 },
  { id: "i", y: 1.98, z: -1.5, count: 23 },
] as const;

// Stable proof-of-concept catalog. Keep this file free of Three.js imports for later server reuse.
const originalSlots: OrnamentSlot[] = Array.from({ length: 12 }, (_, index) => {
  const x = -2.45 + index * 0.445;
  const layer = index % 3;
  return {
    id: `v1-rope-a-${String(index + 1).padStart(2, "0")}`,
    position: [x, 1.18 + Math.sin((index / 11) * Math.PI) * 0.12, 0.72 + (layer - 1) * 0.1],
    rotation: [0, 0, 0],
    supportedTypes: allTypes,
  };
});

export const sceneSlots: OrnamentSlot[] = [
  ...originalSlots,
  ...additionalRopes.flatMap((rope) => Array.from({ length: rope.count }, (_, index) => {
    const progress = (index + 0.5) / rope.count;
    return {
      id: `v1-rope-${rope.id}-${String(index + 1).padStart(2, "0")}`,
      position: [-2.7 + progress * 5.4, rope.y - 0.3 * progress * (1 - progress) - 0.1, rope.z] as [number, number, number],
      rotation: [0, 0, 0] as [number, number, number],
      supportedTypes: allTypes,
    };
  })),
];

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
