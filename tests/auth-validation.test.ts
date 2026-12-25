import assert from "node:assert/strict";
import test from "node:test";
import {
  accessCodeRequestSchema,
  recoveryRequestSchema,
  streetCreateRequestSchema,
  verifyTokenRequestSchema,
} from "../src/lib/validation/auth";

test("street creation trims names and normalizes the optional email", () => {
  const result = streetCreateRequestSchema.parse({ ownerName: "  أمينة  ", email: "  AMINA@example.com " });
  assert.deepEqual(result, { ownerName: "أمينة", email: "amina@example.com" });
});

test("street creation rejects extra fields and names outside the accepted range", () => {
  assert.equal(streetCreateRequestSchema.safeParse({ ownerName: "أمينة", message: "secret" }).success, false);
  assert.equal(streetCreateRequestSchema.safeParse({ ownerName: " ".repeat(45) }).success, false);
});

test("access requests accept only a bounded nonempty code", () => {
  assert.equal(accessCodeRequestSchema.safeParse({ accessCode: " abcdef " }).success, true);
  assert.equal(accessCodeRequestSchema.safeParse({ accessCode: "" }).success, false);
  assert.equal(accessCodeRequestSchema.safeParse({ accessCode: "x".repeat(80) }).success, false);
});

test("recovery and verification accept only valid email and one-time token shapes", () => {
  assert.equal(recoveryRequestSchema.safeParse({ email: "owner@example.com" }).success, true);
  assert.equal(recoveryRequestSchema.safeParse({ email: "not-an-email" }).success, false);
  assert.equal(verifyTokenRequestSchema.safeParse({ token: "a".repeat(43), purpose: "recover" }).success, true);
  assert.equal(verifyTokenRequestSchema.safeParse({ token: "short", purpose: "recover" }).success, false);
  assert.equal(verifyTokenRequestSchema.safeParse({ token: "a".repeat(43), purpose: "unknown" }).success, false);
});
