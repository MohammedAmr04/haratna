import assert from "node:assert/strict";
import test from "node:test";
import {
  canonicalizeAccessCode,
  createAccessCode,
  createOpaqueToken,
  createPublicSlug,
  digestAccessCode,
  digestOpaqueToken,
  digestSessionToken,
} from "../src/lib/security/credentials";

test("access codes normalize separators and case before lookup", () => {
  assert.equal(
    canonicalizeAccessCode("012345-6789ab-cdefgh-jkmnpq-rs"),
    "0123456789abcdefghjkmnpqrs".toUpperCase(),
  );
});

test("access codes reject characters outside the Crockford alphabet", () => {
  assert.equal(canonicalizeAccessCode("O0IL-not-a-code"), null);
});

test("new access codes use eight readable characters and accept the optional separator", () => {
  const first = createAccessCode();
  const second = createAccessCode();

  assert.match(first, /^[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/);
  assert.match(first, /[0-9]/);
  assert.match(first, /[A-HJKMNP-TV-Z]/);
  assert.equal(canonicalizeAccessCode(first), first.replaceAll("-", ""));
  assert.equal(canonicalizeAccessCode(first.replace("-", "")), first.replaceAll("-", ""));
  assert.notEqual(first, second);
});

test("legacy access codes remain valid for existing streets", () => {
  assert.equal(
    canonicalizeAccessCode("012345-6789ab-cdefgh-jkmnpq-rs"),
    "0123456789ABCDEFGHJKMNPQRS",
  );
});

test("new public slugs are twelve URL-safe characters", () => {
  const slug = createPublicSlug();
  assert.match(slug, /^[A-Za-z0-9_-]{12}$/);
});

test("access-code digests are keyed and canonicalized", () => {
  const code = "012345-6789ab-cdefgh-jkmnpq-rs";
  assert.equal(
    digestAccessCode(code, "test-pepper"),
    digestAccessCode("0123456789ABCDEFGHJKMNPQRS", "test-pepper"),
  );
  assert.notEqual(digestAccessCode(code, "test-pepper"), digestAccessCode(code, "other-pepper"));
});

test("session tokens are opaque and stored as digests only", () => {
  const token = createOpaqueToken();
  assert.match(token, /^[A-Za-z0-9_-]{43}$/);
  assert.notEqual(digestOpaqueToken(token), token);
  assert.equal(digestOpaqueToken(token).length, 64);
  assert.notEqual(digestSessionToken(token, "one-session-pepper"), digestSessionToken(token, "another-session-pepper"));
});
