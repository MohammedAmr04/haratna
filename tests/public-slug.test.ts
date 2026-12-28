import assert from "node:assert/strict";
import test from "node:test";
import { isPublicSlug } from "../src/lib/public-slug";

test("public street slugs accept current and legacy lengths", () => {
  assert.equal(isPublicSlug("YcYUdclRbx4d"), true);
  assert.equal(isPublicSlug("AbCdEfGhIjKlMnOpQrStUvWx"), true);
});

test("public street slugs reject unsupported lengths and characters", () => {
  assert.equal(isPublicSlug("short"), false);
  assert.equal(isPublicSlug("YcYUdclRbx4"), false);
  assert.equal(isPublicSlug("YcYUdclRbx4d/"), false);
  assert.equal(isPublicSlug("AbCdEfGhIjKlMnOpQrStUvWxY"), false);
});
