import assert from "node:assert/strict";
import test from "node:test";
import { isSensitiveAnalyticsRoute } from "../src/lib/analytics";

test("analytics exclude credential and owner pages in both languages", () => {
  for (const prefix of ["", "/en"]) {
    for (const route of ["/access", "/recover", "/recover/verify", "/my-street"]) {
      assert.equal(isSensitiveAnalyticsRoute(`${prefix}${route}`), true);
    }
    for (const route of ["/", "/create", "/s/opaque-street-slug"]) {
      assert.equal(isSensitiveAnalyticsRoute(`${prefix}${route}`), false);
    }
  }
});
