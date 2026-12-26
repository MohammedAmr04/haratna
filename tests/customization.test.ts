import assert from "node:assert/strict";
import test from "node:test";
import { defaultStreetCustomization, streetCustomizationSchema } from "../src/lib/scene/customization";

test("street customization accepts only the supported presets and palettes", () => {
  assert.deepEqual(streetCustomizationSchema.parse(defaultStreetCustomization), defaultStreetCustomization);
  assert.equal(streetCustomizationSchema.safeParse({ ...defaultStreetCustomization, atmosphere: "dawn" }).success, false);
  assert.equal(streetCustomizationSchema.safeParse({ ...defaultStreetCustomization, characterPreset: "fananees" }).success, false);
  assert.equal(streetCustomizationSchema.safeParse({ ...defaultStreetCustomization, extra: "ignored?" }).success, false);
});
