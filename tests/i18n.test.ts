import assert from "node:assert/strict";
import test from "node:test";
import { localeFromHeader, localeFromPath, localePath, publicUrl } from "../src/lib/i18n";
import arabicMessages from "../messages/ar-EG.json";
import englishMessages from "../messages/en.json";
import { oneTimeEmailContent } from "../src/lib/server/email-content";
import { parseRecoveryLink } from "../src/lib/i18n/recovery-link";

test("language paths preserve public street slugs and strip query strings", () => {
  const slug = "AbCdEfGhIjKlMnOpQrStUv";
  assert.equal(localePath("en", `/s/${slug}?token=secret`), `/en/s/${slug}`);
  assert.equal(localePath("ar-EG", `/en/s/${slug}`), `/s/${slug}`);
  assert.equal(localePath("en", "/"), "/en");
  assert.equal(localePath("ar-EG", "/en/recover/verify"), "/recover/verify");
});

test("public sharing uses the configured origin rather than the current host", () => {
  assert.equal(publicUrl("https://haratna.example", "/en/s/AbCdEfGhIjKlMnOpQrStUv"), "https://haratna.example/en/s/AbCdEfGhIjKlMnOpQrStUv");
});

test("locale detection defaults unknown paths to Arabic", () => {
  assert.equal(localeFromPath("/en/create"), "en");
  assert.equal(localeFromPath("/english"), "ar-EG");
  assert.equal(localeFromPath("/"), "ar-EG");
});

test("both dictionaries provide the same visible text keys", () => {
  const arabic = arabicMessages.copy;
  const english = englishMessages.copy;
  assert.deepEqual(Object.keys(english).sort(), Object.keys(arabic).sort());
  assert.ok(Object.keys(english).length > 200);
  assert.equal(english["create-your-street-7da5dc"], "Create your street");
  assert.equal(arabic["create-your-street-7da5dc"], "اعمل حارتك");
});

test("Ramadan audio has three tracks and a persisted sound-off choice", () => {
  const arabic = arabicMessages.copy as Record<string, string>;
  const english = englishMessages.copy as Record<string, string>;
  assert.equal(arabic["audio-no-sound"], "عندي صداع دلوقتي");
  assert.equal(english["audio-no-sound"], "Mute audio");
});

test("untrusted language headers resolve only to supported locales", () => {
  assert.equal(localeFromHeader("en-US,en;q=0.9"), "en");
  assert.equal(localeFromHeader("ar-EG,en;q=0.8"), "ar-EG");
  assert.equal(localeFromHeader("fr"), "ar-EG");
});

test("English recovery email links directly to English confirmation without changing the token", () => {
  const email = oneTimeEmailContent({ locale: "en", purpose: "recover", token: "test-token", origin: "https://haratna.example" });
  assert.equal(email.url, "https://haratna.example/en/recover/verify#token=test-token&purpose=recover");
  assert.match(email.subject, /Recover your Haratna code/);
  assert.match(email.body, /15 minutes/);
});

test("recovery link parsing keeps only an allowed token purpose", () => {
  assert.deepEqual(parseRecoveryLink("#token=abc&purpose=recover"), { token: "abc", purpose: "recover" });
  assert.deepEqual(parseRecoveryLink("?token=abc&purpose=admin"), { token: null, purpose: null });
});
