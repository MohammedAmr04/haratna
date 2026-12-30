import assert from "node:assert/strict";
import test from "node:test";
import {
  accessCodeRequestSchema,
  recoveryRequestSchema,
  streetCreateRequestSchema,
  verifyTokenRequestSchema,
} from "../src/lib/validation/auth";
import { defaultStreetCustomization } from "../src/lib/scene/customization";

test("street creation trims names and normalizes the optional email", () => {
  const result = streetCreateRequestSchema.parse({ ownerName: "  أمينة  ", email: "  AMINA@example.com " });
  assert.deepEqual(result, { ownerName: "أمينة", email: "amina@example.com" });
});

test("street creation rejects extra fields and names outside the accepted range", () => {
  assert.equal(streetCreateRequestSchema.safeParse({ ownerName: "أمينة", message: "secret" }).success, false);
  assert.equal(streetCreateRequestSchema.safeParse({ ownerName: " ".repeat(45) }).success, false);
});

test("street creation accepts only supported preview choices", () => {
  assert.equal(streetCreateRequestSchema.safeParse({ ownerName: "أمينة", customization: defaultStreetCustomization }).success, true);
  assert.equal(streetCreateRequestSchema.safeParse({ ownerName: "أمينة", customization: { ...defaultStreetCustomization, atmosphere: "invalid" } }).success, false);
});

test("access requests require a public slug and a bounded nonempty code", () => {
  const validAccess = { publicSlug: "aB3dE5fG7hJ9", accessCode: "AB12-CD34" };
  assert.equal(accessCodeRequestSchema.safeParse(validAccess).success, true);
  assert.equal(accessCodeRequestSchema.safeParse({ ...validAccess, accessCode: "" }).success, false);
  assert.equal(accessCodeRequestSchema.safeParse({ ...validAccess, publicSlug: "short" }).success, false);
  assert.equal(accessCodeRequestSchema.safeParse({ ...validAccess, publicSlug: "aB3dE5fG7hJ9abcdef012345" }).success, true);
  assert.equal(accessCodeRequestSchema.safeParse({ ...validAccess, accessCode: "x".repeat(80) }).success, false);
});

test("recovery and verification accept only valid email and one-time token shapes", () => {
  assert.equal(recoveryRequestSchema.safeParse({ email: "owner@example.com" }).success, true);
  assert.equal(recoveryRequestSchema.safeParse({ email: "not-an-email" }).success, false);
  assert.equal(verifyTokenRequestSchema.safeParse({ token: "a".repeat(43), purpose: "recover" }).success, true);
  assert.equal(verifyTokenRequestSchema.safeParse({ token: "short", purpose: "recover" }).success, false);
  assert.equal(verifyTokenRequestSchema.safeParse({ token: "a".repeat(43), purpose: "unknown" }).success, false);
});
