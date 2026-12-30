import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

test("guest placements allocate stable slots atomically, replay idempotently, and respect capacity", {
  skip: !process.env.DATABASE_URL || !process.env.ACCESS_CODE_PEPPER || !process.env.SESSION_TOKEN_PEPPER || !process.env.RATE_LIMIT_PEPPER,
}, async () => {
  const [auth, decoration, streetService, slots, db] = await Promise.all([
    import("../../src/lib/server/auth-service"),
    import("../../src/lib/server/decoration-service"),
    import("../../src/lib/server/street-service"),
    import("../../src/lib/scene/slots"),
    import("../../src/lib/server/db"),
  ]);
  const marker = randomUUID();
  const created = await auth.createStreet({ ownerName: `حارة ${marker.slice(0, 8)}` }, { clientIp: `create-${marker}`, origin: "http://localhost:3000", idempotencyKey: `create-${marker}` });
  assert.equal(created.kind, "created");
  if (created.kind !== "created") return;

  const input = { type: "lantern" as const, color: "gold" as const, senderName: "مريم", isAnonymous: false, message: `رسالة خاصة ${marker}` };
  const requests = Array.from({ length: 12 }, (_, index) => decoration.submitDecoration(created.publicSlug, input, { clientIp: `guest-${marker}-${index}`, idempotencyKey: `orn-${marker}-${index}` }));
  const results = await Promise.all(requests);
  assert.equal(results.filter((result) => result.kind === "created").length, 12);
  assert.equal(new Set(results.flatMap((result) => result.kind === "created" ? [result.decoration.slotId] : [])).size, 12);

  const retry = await decoration.submitDecoration(created.publicSlug, input, { clientIp: `guest-${marker}-0`, idempotencyKey: `orn-${marker}-0` });
  assert.equal(retry.kind, "replayed");
  if (retry.kind === "replayed") assert.equal(retry.decoration.id, results[0].kind === "created" ? results[0].decoration.id : "");
  const conflict = await decoration.submitDecoration(created.publicSlug, { ...input, message: "رسالة مختلفة" }, { clientIp: `guest-${marker}-0`, idempotencyKey: `orn-${marker}-0` });
  assert.equal(conflict.kind, "conflict");
  const street = await db.getPrisma().street.findUniqueOrThrow({ where: { publicSlug: created.publicSlug }, select: { id: true } });
  await db.getPrisma().decoration.createMany({ data: slots.sceneSlots.slice(12, 199).map((slot) => ({ streetId: street.id, slotId: slot.id, type: "lantern", color: "gold", senderName: "مريم", isAnonymous: false, message: `رسالة خاصة ${marker}` })) });
  const last = await decoration.submitDecoration(created.publicSlug, input, { clientIp: `guest-${marker}-last`, idempotencyKey: `orn-${marker}-last` });
  assert.equal(last.kind, "created");
  if (last.kind === "created") assert.equal(last.decoration.slotId, slots.sceneSlots[199].id);
  const capacity = await decoration.submitDecoration(created.publicSlug, input, { clientIp: `guest-${marker}-extra`, idempotencyKey: `orn-${marker}-extra` });
  assert.equal(capacity.kind, "capacity");

  const publicStreet = await streetService.getPublicStreet(created.publicSlug);
  assert.equal(publicStreet?.decorations.length, 200);
  assert.equal(JSON.stringify(publicStreet).includes("رسالة خاصة"), false);
  assert.equal(JSON.stringify(publicStreet).includes("senderName"), false);
  const ownerSummary = await streetService.getOwnerStreetSummary(street.id);
  assert.equal(ownerSummary.decorations.length, 200);
  assert.equal(ownerSummary.decorations[0].senderName, "مريم");
  assert.equal(JSON.stringify(ownerSummary).includes("رسالة خاصة"), false);
});

test("decoration submissions are durably limited by guest IP and street", {
  skip: !process.env.DATABASE_URL || !process.env.ACCESS_CODE_PEPPER || !process.env.SESSION_TOKEN_PEPPER || !process.env.RATE_LIMIT_PEPPER,
}, async () => {
  const [auth, decoration] = await Promise.all([
    import("../../src/lib/server/auth-service"),
    import("../../src/lib/server/decoration-service"),
  ]);
  const marker = randomUUID();
  const created = await auth.createStreet({ ownerName: `حارة حدود ${marker.slice(0, 6)}` }, { clientIp: `limit-create-${marker}`, origin: "http://localhost:3000", idempotencyKey: `limit-create-${marker}` });
  assert.equal(created.kind, "created");
  if (created.kind !== "created") return;
  const guestIp = `limited-guest-${marker}`;
  for (let index = 0; index < 10; index += 1) {
    const result = await decoration.submitDecoration(created.publicSlug, { type: "star", color: "gold", isAnonymous: true, message: `رسالة ${index}` }, { clientIp: guestIp, idempotencyKey: `limit-decoration-${marker}-${index}` });
    assert.equal(result.kind, "created");
  }
  await assert.rejects(
    decoration.submitDecoration(created.publicSlug, { type: "star", color: "gold", isAnonymous: true, message: "المحاولة الحادية عشر" }, { clientIp: guestIp, idempotencyKey: `limit-decoration-${marker}-blocked` }),
    decoration.DecorationRateLimitError,
  );
});
