import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

test("auth routes set server-only sessions and return a private-free public projection", {
  skip: !process.env.DATABASE_URL || !process.env.ACCESS_CODE_PEPPER || !process.env.SESSION_TOKEN_PEPPER || !process.env.RATE_LIMIT_PEPPER,
}, async () => {
  const [streetsRoute, accessRoute, meRoute, publicRoute, logoutRoute] = await Promise.all([
    import("../../src/app/api/streets/route"),
    import("../../src/app/api/auth/access/route"),
    import("../../src/app/api/me/street/route"),
    import("../../src/app/api/streets/[slug]/route"),
    import("../../src/app/api/auth/logout/route"),
  ]);
  const key = randomUUID();
  const ownerName = "سلمى";
  const customization = { buildingPalette: "blue", atmosphere: "suhoor", facadeStyle: "mashrabiya", characterPreset: "none", characterColor: "gold" };
  const headers = {
    Origin: "http://localhost:3000",
    "Content-Type": "application/json",
    "Idempotency-Key": key,
    "X-Real-IP": `api-${key}`,
  };
  const createResponse = await streetsRoute.POST(new Request("http://localhost:3000/api/streets", {
    method: "POST",
    headers,
    body: JSON.stringify({ ownerName, customization }),
  }));
  assert.equal(createResponse.status, 201);
  assert.equal(createResponse.headers.get("Cache-Control"), "private, no-store, max-age=0");
  assert.equal(createResponse.headers.get("Referrer-Policy"), "no-referrer");
  const created = await createResponse.json() as { data: { publicSlug: string; accessCode: string } };
  const createCookie = createResponse.headers.get("set-cookie");
  assert.ok(createCookie?.includes("HttpOnly"));
  assert.ok(createCookie?.includes("SameSite=Lax"));
  assert.ok(createCookie?.includes("Path=/"));
  assert.ok(!createCookie?.includes(created.data.accessCode));

  const replayResponse = await streetsRoute.POST(new Request("http://localhost:3000/api/streets", { method: "POST", headers, body: JSON.stringify({ ownerName, customization }) }));
  assert.equal(replayResponse.status, 409);
  const conflictResponse = await streetsRoute.POST(new Request("http://localhost:3000/api/streets", { method: "POST", headers, body: JSON.stringify({ ownerName: "تغيير" }) }));
  assert.equal(conflictResponse.status, 409);

  const ownerResponse = await meRoute.GET(new Request("http://localhost:3000/api/me/street", { headers: { Cookie: createCookie ?? "" } }));
  assert.equal(ownerResponse.status, 200);
  assert.equal((await ownerResponse.json() as { data: { publicSlug: string } }).data.publicSlug, created.data.publicSlug);

  const publicResponse = await publicRoute.GET(new Request(`http://localhost:3000/api/streets/${created.data.publicSlug}`), { params: Promise.resolve({ slug: created.data.publicSlug }) });
  assert.equal(publicResponse.status, 200);
  assert.equal(publicResponse.headers.get("Cache-Control"), "private, no-store, max-age=0");
  const publicBody = await publicResponse.text();
  assert.ok(publicBody.includes(ownerName));
  assert.ok(publicBody.includes('"buildingPalette":"blue"'));
  assert.ok(!publicBody.includes(created.data.accessCode));
  assert.ok(!publicBody.includes("sessionToken"));
  assert.ok(!publicBody.includes("email"));
  assert.ok(!publicBody.includes("message"));

  const secondBrowserResponse = await accessRoute.POST(new Request("http://localhost:3000/api/auth/access", {
    method: "POST",
    headers: { Origin: "http://localhost:3000", "Content-Type": "application/json", "X-Real-IP": `access-${key}` },
    body: JSON.stringify({ publicSlug: created.data.publicSlug, accessCode: created.data.accessCode }),
  }));
  assert.equal(secondBrowserResponse.status, 200);
  assert.notEqual(secondBrowserResponse.headers.get("set-cookie"), createCookie);
  assert.ok(!(await secondBrowserResponse.text()).includes("sessionToken"));

  const csrfResponse = await accessRoute.POST(new Request("http://localhost:3000/api/auth/access", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ publicSlug: created.data.publicSlug, accessCode: created.data.accessCode }),
  }));
  assert.equal(csrfResponse.status, 403);

  const logoutResponse = await logoutRoute.POST(new Request("http://localhost:3000/api/auth/logout", {
    method: "POST", headers: { Origin: "http://localhost:3000", Cookie: createCookie ?? "" },
  }));
  assert.equal(logoutResponse.status, 204);
  assert.equal(await meRoute.GET(new Request("http://localhost:3000/api/me/street", { headers: { Cookie: createCookie ?? "" } })).then((response) => response.status), 401);

  const malformedCookieLogout = await logoutRoute.POST(new Request("http://localhost:3000/api/auth/logout", {
    method: "POST", headers: { Origin: "http://localhost:3000", Cookie: "haratna_session=%E0%A4%A" },
  }));
  assert.equal(malformedCookieLogout.status, 204);

  const oversizedBody = new ReadableStream<Uint8Array>({ start(controller) { controller.enqueue(new TextEncoder().encode(`{"accessCode":"${"A".repeat(9000)}"}`)); controller.close(); } });
  const oversizedRequest = new Request("http://localhost:3000/api/auth/access", {
    method: "POST", headers: { Origin: "http://localhost:3000", "Content-Type": "application/json", "X-Real-IP": `oversize-${key}` }, body: oversizedBody, duplex: "half",
  } as RequestInit);
  const oversizedResponse = await accessRoute.POST(oversizedRequest);
  assert.equal(oversizedResponse.status, 400);
});
