import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

test("owner messages stay locked until server UTC unlock, then read and delete remain owner scoped", {
  skip: !process.env.DATABASE_URL || !process.env.ACCESS_CODE_PEPPER || !process.env.SESSION_TOKEN_PEPPER || !process.env.RATE_LIMIT_PEPPER,
}, async () => {
  const [auth, decoration, api, detailRoute, ownerStreetRoute, publicStreet, db] = await Promise.all([
    import("../../src/lib/server/auth-service"),
    import("../../src/lib/server/decoration-service"),
    import("../../src/app/api/me/messages/route"),
    import("../../src/app/api/me/messages/[id]/route"),
    import("../../src/app/api/me/street/route"),
    import("../../src/lib/server/street-service"),
    import("../../src/lib/server/db"),
  ]);
  const marker = randomUUID();
  const owner = await auth.createStreet({ ownerName: `سلمى ${marker.slice(0, 6)}` }, { clientIp: `owner-${marker}`, origin: "http://localhost:3000", idempotencyKey: `owner-${marker}` });
  const other = await auth.createStreet({ ownerName: `نهى ${marker.slice(0, 6)}` }, { clientIp: `other-${marker}`, origin: "http://localhost:3000", idempotencyKey: `other-${marker}` });
  assert.equal(owner.kind, "created");
  assert.equal(other.kind, "created");
  if (owner.kind !== "created" || other.kind !== "created") return;
  const created = await decoration.submitDecoration(owner.publicSlug, { type: "star", color: "emerald", senderName: "جارتك", isAnonymous: false, message: `سر ${marker}` }, { clientIp: `sender-${marker}`, idempotencyKey: `message-${marker}` });
  assert.equal(created.kind, "created");
  if (created.kind !== "created") return;

  const prisma = db.getPrisma();
  await prisma.productConfig.upsert({ where: { id: "ramadan-default" }, create: { id: "ramadan-default", unlockAt: null }, update: { unlockAt: null } });
  const ownerHeaders = { Cookie: `haratna_session=${owner.sessionToken}` };
  const otherHeaders = { Cookie: `haratna_session=${other.sessionToken}` };
  const locked = await api.GET(new Request("http://localhost:3000/api/me/messages", { headers: ownerHeaders }));
  const lockedText = await locked.text();
  assert.equal(locked.status, 200);
  assert.match(lockedText, /"locked":true/);
  assert.equal(lockedText.includes(`سر ${marker}`), false);
  assert.equal(lockedText.includes("جارتك"), false);
  const ownerPreview = await ownerStreetRoute.GET(new Request("http://localhost:3000/api/me/street", { headers: ownerHeaders }));
  const previewText = await ownerPreview.text();
  assert.equal(ownerPreview.status, 200);
  assert.equal(previewText.includes("جارتك"), true);
  assert.equal(previewText.includes(`سر ${marker}`), false);
  const otherPreview = await ownerStreetRoute.GET(new Request("http://localhost:3000/api/me/street", { headers: otherHeaders }));
  assert.equal((await otherPreview.text()).includes("جارتك"), false);

  await prisma.productConfig.update({ where: { id: "ramadan-default" }, data: { unlockAt: new Date(Date.now() + 60_000) } });
  assert.equal((await detailRoute.GET(new Request(`http://localhost:3000/api/me/messages/${created.decoration.id}`, { headers: ownerHeaders }), { params: Promise.resolve({ id: created.decoration.id }) })).status, 403);
  await prisma.productConfig.update({ where: { id: "ramadan-default" }, data: { unlockAt: new Date(Date.now() - 60_000) } });

  const unlocked = await api.GET(new Request("http://localhost:3000/api/me/messages", { headers: ownerHeaders }));
  const unlockedBody = await unlocked.json() as { data: { locked: boolean; messages: Array<{ id: string; message: string; senderName: string | null }> } };
  assert.equal(unlockedBody.data.locked, false);
  assert.equal(unlockedBody.data.messages[0]?.message, `سر ${marker}`);
  assert.equal(unlockedBody.data.messages[0]?.senderName, "جارتك");
  const forbiddenRead = await detailRoute.GET(new Request(`http://localhost:3000/api/me/messages/${created.decoration.id}`, { headers: otherHeaders }), { params: Promise.resolve({ id: created.decoration.id }) });
  assert.equal(forbiddenRead.status, 404);

  const opened = await detailRoute.PATCH(new Request(`http://localhost:3000/api/me/messages/${created.decoration.id}`, { method: "PATCH", headers: { ...ownerHeaders, Origin: "http://localhost:3000", "Content-Type": "application/json" }, body: JSON.stringify({ opened: true }) }), { params: Promise.resolve({ id: created.decoration.id }) });
  assert.equal(opened.status, 200);
  const forbiddenDelete = await detailRoute.DELETE(new Request(`http://localhost:3000/api/me/messages/${created.decoration.id}`, { method: "DELETE", headers: { ...otherHeaders, Origin: "http://localhost:3000" } }), { params: Promise.resolve({ id: created.decoration.id }) });
  assert.equal(forbiddenDelete.status, 404);
  const removed = await detailRoute.DELETE(new Request(`http://localhost:3000/api/me/messages/${created.decoration.id}`, { method: "DELETE", headers: { ...ownerHeaders, Origin: "http://localhost:3000" } }), { params: Promise.resolve({ id: created.decoration.id }) });
  assert.equal(removed.status, 204);
  assert.equal((await publicStreet.getPublicStreet(owner.publicSlug))?.decorationCount, 0);
  const repopulated = await decoration.submitDecoration(owner.publicSlug, { type: "crescent", color: "gold", isAnonymous: true, message: "نور" }, { clientIp: `sender-${marker}-second`, idempotencyKey: `message-${marker}-second` });
  assert.equal(repopulated.kind, "created");
  if (repopulated.kind === "created") assert.equal(repopulated.decoration.slotId, created.decoration.slotId);
});
