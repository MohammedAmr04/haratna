import assert from "node:assert/strict";
import test from "node:test";
import { ornamentColor, ornamentScale } from "../src/lib/scene/ornament-style";

test("named decoration colors resolve to the selected palette", () => {
  assert.equal(ornamentColor("gold"), "#e9b65b");
  assert.equal(ornamentColor("terracotta"), "#ac5941");
  assert.equal(ornamentColor("#e9b65b"), "#e9b65b");
});

test("wide decorations scale down to fit their stable rope slots", () => {
  assert.ok(ornamentScale("crescent") < ornamentScale("lantern"));
  assert.ok(ornamentScale("heart") < ornamentScale("lantern"));
  assert.ok(Object.values({
    lantern: ornamentScale("lantern"),
    crescent: ornamentScale("crescent"),
    star: ornamentScale("star"),
    bunting: ornamentScale("bunting"),
    heart: ornamentScale("heart"),
    drum: ornamentScale("drum"),
  }).every((scale) => scale > 0 && scale <= 1));
});
