import assert from "node:assert/strict";
import test from "node:test";
import { scenePresentationForAspect } from "../src/lib/scene/presentation";

test("scene presentation keeps the diorama full size on wide screens", () => {
  assert.deepEqual(scenePresentationForAspect(1.6), { scale: 1, targetY: 1.05 });
});

test("scene presentation gently scales and recenters on portrait screens", () => {
  const presentation = scenePresentationForAspect(0.4);
  assert.ok(presentation.scale >= 0.84 && presentation.scale < 1);
  assert.ok(presentation.targetY < 1.05 && presentation.targetY >= 0.97);
});

test("scene presentation handles invalid aspect ratios", () => {
  assert.deepEqual(scenePresentationForAspect(Number.NaN), { scale: 1, targetY: 1.05 });
});
