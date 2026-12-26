import assert from "node:assert/strict";
import test from "node:test";
import { normalizeAccessCode, normalizePublicSlug, validateGuestDecoration, validateRecoveryEmail, validateStreetCreation } from "../src/lib/forms";
import { addPublicDecoration, toPublicStreet } from "../src/lib/demo/public-street";
import type { OrnamentType } from "../src/lib/scene/slots";

test("street creation trims Arabic names and accepts an omitted recovery email", () => {
  assert.deepEqual(validateStreetCreation({ ownerName: "  أمينة  ", email: "" }), {
    valid: true,
    value: { ownerName: "أمينة", email: undefined },
  });
});

test("street creation rejects blank or oversized names and malformed optional email", () => {
  assert.deepEqual(validateStreetCreation({ ownerName: "   ", email: "bad" }), {
    valid: false,
    errors: { ownerName: "اكتب اسمك الأول.", email: "اكتب بريدًا إلكترونيًا صحيحًا أو سيبه فاضي." },
  });
  assert.equal(validateStreetCreation({ ownerName: "ن".repeat(41) }).valid, false);
});

test("guest decoration requires a trimmed message and a name unless anonymous", () => {
  assert.deepEqual(validateGuestDecoration({ message: "  رمضان كريم  ", senderName: "نور", isAnonymous: false }), {
    valid: true,
    value: { message: "رمضان كريم", senderName: "نور", isAnonymous: false },
  });
  assert.equal(validateGuestDecoration({ message: "   ", senderName: "نور", isAnonymous: false }).valid, false);
  assert.equal(validateGuestDecoration({ message: "أمنية", senderName: "", isAnonymous: false }).valid, false);
  assert.equal(validateGuestDecoration({ message: "أمنية", senderName: "", isAnonymous: true }).valid, true);
  assert.equal(validateGuestDecoration({ message: "م".repeat(501), senderName: "نور", isAnonymous: false }).valid, false);
});

test("access codes compare consistently across spaces and Arabic keyboards", () => {
  assert.equal(normalizeAccessCode(" hara - 2027 "), "HARA-2027");
  assert.equal(normalizeAccessCode("  " ).length, 0);
});

test("owner sign-in accepts a slug or a shared street URL", () => {
  assert.equal(normalizePublicSlug("aB3dE5fG7hJ9"), "aB3dE5fG7hJ9");
  assert.equal(normalizePublicSlug("https://haratna.vercel.app/s/aB3dE5fG7hJ9"), "aB3dE5fG7hJ9");
  assert.equal(normalizePublicSlug("https://haratna.vercel.app/s/aB3dE5fG7hJ9?utm_source=copy"), "aB3dE5fG7hJ9");
  assert.equal(normalizePublicSlug("short"), null);
});

test("recovery requires a valid email and trims surrounding whitespace", () => {
  assert.deepEqual(validateRecoveryEmail("  aminah@example.com "), { valid: true, email: "aminah@example.com" });
  assert.deepEqual(validateRecoveryEmail(""), { valid: false, error: "اكتب البريد الإلكتروني المرتبط بحارتك." });
  assert.deepEqual(validateRecoveryEmail("not-an-email"), { valid: false, error: "اكتب بريدًا إلكترونيًا صحيحًا." });
});

test("English forms return English errors without changing validated values", () => {
  assert.deepEqual(validateStreetCreation({ ownerName: " ", email: "bad" }, "en"), {
    valid: false,
    errors: { ownerName: "Enter your name first.", email: "Enter a valid email address or leave it blank." },
  });
  assert.deepEqual(validateGuestDecoration({ message: " ", senderName: "", isAnonymous: false }, "en"), {
    valid: false,
    errors: { message: "Write your message first.", senderName: "Enter your name or send anonymously." },
  });
  assert.deepEqual(validateRecoveryEmail("bad", "en"), { valid: false, error: "Enter a valid email address." });
});

test("public projection excludes every private message field", () => {
  const street = toPublicStreet({
    publicSlug: "hara-amina",
    ownerName: "أمينة",
    decorations: [{
      id: "dec-1",
      slotId: "v1-rope-a-02",
      type: "lantern",
      color: "gold",
      message: "سر خاص",
      senderName: "نور",
      isAnonymous: false,
    }],
  });

  assert.deepEqual(street, {
    publicSlug: "hara-amina",
    ownerName: "أمينة",
    layoutVersion: "v1",
    theme: "default",
    customization: { buildingPalette: "sand", atmosphere: "night", facadeStyle: "arches", characterPreset: "none", characterColor: "gold" },
    decorationCount: 1,
    decorations: [{ id: "dec-1", slotId: "v1-rope-a-02", type: "lantern", color: "gold" }],
  });
});

test("a new public decoration receives the next free stable slot", () => {
  const current = [{ id: "dec-1", slotId: "v1-rope-a-02", type: "lantern" as OrnamentType, color: "gold" }];
  assert.deepEqual(addPublicDecoration(current, "heart", "terracotta")[1], {
    id: "dec-2",
    slotId: "v1-rope-a-01",
    type: "heart",
    color: "terracotta",
  });
});

test("a full street refuses another decoration without changing its current list", () => {
  const current = Array.from({ length: 12 }, (_, index) => ({
    id: `dec-${index + 1}`,
    slotId: `v1-rope-a-${String(index + 1).padStart(2, "0")}`,
    type: "star" as OrnamentType,
    color: "gold",
  }));
  const result = addPublicDecoration(current, "lantern", "gold");
  assert.equal(result[0], null);
  assert.equal(current.length, 12);
});
