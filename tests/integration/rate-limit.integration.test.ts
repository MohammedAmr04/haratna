import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

test("durable rate limits allow the configured number of writes then block", { skip: !process.env.DATABASE_URL }, async () => {
  const { consumeRateLimit } = await import("../../src/lib/server/rate-limit");
  const key = `integration:${randomUUID()}`;
  const options = { purpose: "integration", key, limit: 2, windowSeconds: 60 };

  assert.equal((await consumeRateLimit(options)).allowed, true);
  assert.equal((await consumeRateLimit(options)).allowed, true);
  const denied = await consumeRateLimit(options);
  assert.equal(denied.allowed, false);
  assert.ok(denied.retryAfterSeconds > 0);
});
