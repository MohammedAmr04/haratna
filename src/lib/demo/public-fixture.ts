import { toPublicStreet } from "./public-street";

export const publicFixture = toPublicStreet({
  publicSlug: "brazilyy",
  ownerName: "brazilyy",
  decorations: [
    { id: "dec-1", slotId: "v1-rope-a-02", type: "lantern", color: "gold" },
    { id: "dec-2", slotId: "v1-rope-a-04", type: "star", color: "gold" },
    { id: "dec-3", slotId: "v1-rope-a-06", type: "heart", color: "terracotta" },
    { id: "dec-4", slotId: "v1-rope-a-08", type: "crescent", color: "gold" },
    { id: "dec-5", slotId: "v1-rope-a-10", type: "drum", color: "emerald" },
    { id: "dec-6", slotId: "v1-rope-a-12", type: "bunting", color: "terracotta" },
  ],
});
