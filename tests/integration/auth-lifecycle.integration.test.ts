import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";

test("owner creation, verification, recovery, rotation, replay protection, and logout", {
  skip: !process.env.DATABASE_URL || !process.env.ACCESS_CODE_PEPPER || !process.env.SESSION_TOKEN_PEPPER || !process.env.RATE_LIMIT_PEPPER,
}, async () => {
  const [auth, mailbox] = await Promise.all([
    import("../../src/lib/server/auth-service"),
    import("../../src/lib/server/email-transport"),
  ]);
  mailbox.clearMockMailbox();

  const requestId = randomUUID();
  const email = `phase03-${requestId}@example.test`;
  const context = { clientIp: requestId, origin: "http://localhost:3000" };
  const created = await auth.createStreet(
    { ownerName: "  أمينة  ", email },
    { ...context, idempotencyKey: `create-${requestId}` },
  );

  assert.equal(created.kind, "created");
  if (created.kind !== "created") return;
  assert.equal(created.ownerName, "أمينة");
  assert.match(created.publicSlug, /^[A-Za-z0-9_-]{12}$/);
  assert.match(created.accessCode, /^[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/);

  const replay = await auth.createStreet(
    { ownerName: "أمينة", email },
    { ...context, idempotencyKey: `create-${requestId}` },
  );
  assert.equal(replay.kind, "replayed");
  assert.equal("accessCode" in replay, false);

  const verificationMail = mailbox.getMockMailbox().find((item) => item.subject.includes("تأكيد"));
  assert.ok(verificationMail);
  const verificationToken = new URLSearchParams(new URL(verificationMail.url).hash.slice(1)).get("token");
  assert.ok(verificationToken);
  assert.equal((await auth.redeemEmailToken(verificationToken, "recover")).kind, "invalid");
  assert.equal((await auth.redeemEmailToken(verificationToken, "verify")).kind, "verified");
  assert.equal((await auth.redeemEmailToken(verificationToken, "verify")).kind, "invalid");

  const { getPrisma } = await import("../../src/lib/server/db");
  const { digestOpaqueToken } = await import("../../src/lib/security/credentials");
  const expiredToken = `expired-${requestId}-${"x".repeat(40)}`;
  await getPrisma().emailToken.create({
    data: {
      streetId: (await getPrisma().street.findUniqueOrThrow({ where: { publicSlug: created.publicSlug }, select: { id: true } })).id,
      purpose: "recover",
      targetEmail: email,
      tokenDigest: digestOpaqueToken(expiredToken),
      expiresAt: new Date(Date.now() - 1_000),
    },
  });
  assert.equal((await auth.redeemEmailToken(expiredToken, "recover")).kind, "invalid");

  const firstSession = await auth.resolveSession(created.sessionToken);
  assert.equal(firstSession?.publicSlug, created.publicSlug);
  const loggedIn = await auth.authenticateOwner(created.publicSlug, created.accessCode, context);
  assert.equal(loggedIn?.publicSlug, created.publicSlug);
  assert.equal(await auth.authenticateOwner(created.publicSlug, "invalid", context), null);
  assert.equal(await auth.authenticateOwner("wrong-slug12", created.accessCode, context), null);

  await auth.requestRecovery(email, { ...context, idempotencyKey: `recover-${requestId}` });
  const recoveryMail = mailbox.getMockMailbox().find((item) => item.subject.includes("استعادة"));
  assert.ok(recoveryMail);
  const recoveryToken = new URLSearchParams(new URL(recoveryMail.url).hash.slice(1)).get("token");
  assert.ok(recoveryToken);
  const rotated = await auth.redeemEmailToken(recoveryToken, "recover");
  assert.equal(rotated.kind, "recovered");
  if (rotated.kind !== "recovered") return;
  assert.notEqual(rotated.accessCode, created.accessCode);
  assert.equal((await auth.redeemEmailToken(recoveryToken, "recover")).kind, "invalid");
  assert.equal(await auth.authenticateOwner(created.publicSlug, created.accessCode, context), null);
  assert.equal((await auth.authenticateOwner(created.publicSlug, rotated.accessCode, context))?.publicSlug, created.publicSlug);
  assert.equal(await auth.resolveSession(created.sessionToken), null);
  await auth.revokeSession(rotated.sessionToken);
  assert.equal(await auth.resolveSession(rotated.sessionToken), null);
});
