import assert from "node:assert/strict";
import test from "node:test";
import { emailConfigSchema } from "../src/lib/server/email-config";

test("Gmail transport requires an app password and a matching sender account", () => {
  const config = {
    EMAIL_TRANSPORT: "gmail",
    EMAIL_FROM: "Haratna <haratna@gmail.com>",
    GMAIL_USER: "haratna@gmail.com",
    GMAIL_APP_PASSWORD: "abcd efgh ijkl mnop",
  };

  assert.equal(emailConfigSchema.safeParse(config).success, true);
  assert.equal(emailConfigSchema.parse(config).GMAIL_APP_PASSWORD, "abcdefghijklmnop");
  assert.equal(emailConfigSchema.safeParse({ ...config, GMAIL_APP_PASSWORD: "" }).success, false);
  assert.equal(emailConfigSchema.safeParse({ ...config, EMAIL_FROM: "other@gmail.com" }).success, false);
});
