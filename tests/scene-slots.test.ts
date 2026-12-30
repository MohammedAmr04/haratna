import assert from "node:assert/strict";
import test from "node:test";
import { decorationCapacity, sceneSlots } from "../src/lib/scene/slots";

test("scene supports 200 stable, unique ornament positions", () => {
  assert.equal(sceneSlots.length, decorationCapacity);
  assert.equal(new Set(sceneSlots.map((slot) => slot.id)).size, decorationCapacity);
  assert.equal(sceneSlots[0].id, "v1-rope-a-01");
  assert.deepEqual(sceneSlots[0].position, [-2.45, 1.18, 0.62]);
  assert.equal(sceneSlots[11].id, "v1-rope-a-12");
  assert.equal(sceneSlots[199].id, "v1-rope-i-23");
});
