import assert from "node:assert/strict";
import test from "node:test";
import { buildPageMetadata, sitemapEntries, siteOrigin } from "../src/lib/seo/metadata";

const origin = "https://haratna.example";

test("preview metadata falls back to the Vercel preview host, production requires APP_ORIGIN", () => {
  const env = process.env as Record<string, string | undefined>;
  const saved = { app: env.APP_ORIGIN, vercelEnv: env.VERCEL_ENV, vercelUrl: env.VERCEL_URL, nodeEnv: env.NODE_ENV };
  try {
    delete env.APP_ORIGIN;
    env.VERCEL_ENV = "preview";
    env.VERCEL_URL = "haratna-git-branch.example.vercel.app";
    env.NODE_ENV = "production";
    assert.equal(siteOrigin(), "https://haratna-git-branch.example.vercel.app");
    env.VERCEL_ENV = "production";
    assert.throws(() => siteOrigin(), /APP_ORIGIN is required/);
  } finally {
    if (saved.app === undefined) delete env.APP_ORIGIN; else env.APP_ORIGIN = saved.app;
    if (saved.vercelEnv === undefined) delete env.VERCEL_ENV; else env.VERCEL_ENV = saved.vercelEnv;
    if (saved.vercelUrl === undefined) delete env.VERCEL_URL; else env.VERCEL_URL = saved.vercelUrl;
    if (saved.nodeEnv === undefined) delete env.NODE_ENV; else env.NODE_ENV = saved.nodeEnv;
  }
});

test("landing pages have language-specific canonical and reciprocal alternates", () => {
  const ar = buildPageMetadata({ locale: "ar-EG", kind: "home", origin });
  const en = buildPageMetadata({ locale: "en", kind: "home", origin });
  assert.equal(ar.alternates?.canonical, `${origin}/`);
  assert.equal(en.alternates?.canonical, `${origin}/en`);
  assert.deepEqual(ar.alternates?.languages, {
    "ar-EG": `${origin}/`, en: `${origin}/en`, "x-default": `${origin}/`,
  });
  assert.equal(en.openGraph?.locale, "en_US");
  assert.equal(ar.openGraph?.locale, "ar_EG");
});

test("street preview is generic, localized, and excluded from search", () => {
  const metadata = buildPageMetadata({ locale: "en", kind: "street", slug: "AbCdEfGhIjKlMnOpQrStUv", origin });
  assert.equal(metadata.robots?.index, false);
  assert.equal(metadata.openGraph?.url, `${origin}/en/s/AbCdEfGhIjKlMnOpQrStUv`);
  assert.match(String(metadata.title), /Haratna/);
  assert.doesNotMatch(JSON.stringify(metadata), /sender|message text|email|token/i);
});

test("private and utility pages are not indexed or added to sitemap", () => {
  for (const kind of ["create", "access", "recover", "verify", "owner"] as const) {
    const metadata = buildPageMetadata({ locale: "ar-EG", kind, origin });
    assert.equal(metadata.robots?.index, false);
    assert.equal(metadata.alternates?.canonical, `${origin}/${kind === "verify" ? "recover/verify" : kind === "owner" ? "my-street" : kind}`);
  }
  assert.deepEqual(sitemapEntries(origin).map((entry) => entry.url), [`${origin}/`, `${origin}/en`]);
});
