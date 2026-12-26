# Haratna SEO and Bilingual Experience Implementation Plan

> **For implementers:** Work through the tasks in order. Stop at the quality/release phase gate for review. The user authorized implementation in this chat on 2026-12-26; production deployment still requires separate approval.

**Goal:** Make Haratna fully usable in Egyptian Arabic and English, with safe, localized search metadata and attractive Ramadan sharing previews.

**Architecture:** Keep the existing Arabic URLs as the default (`/`, `/create`, `/s/[slug]`, etc.) and add English counterparts under `/en`. Use `next-intl` with explicit `ar-EG` and `en` locale configuration, typed message catalogs, and locale-aware page wrappers/components; keep `/api/*`, database records, access codes, and public slugs language-neutral. Generate server-rendered metadata for each language, while excluding private and utility pages from search indexing.

**Tech Stack:** Existing Next.js 16 App Router, React 19, TypeScript, Tailwind, R3F/Drei, Prisma, Zod. SEO uses the Next.js Metadata API. `next-intl` provides the message catalogs and locale context.

**Spec:** User request in this chat on 2026-12-26, previous SEO report, `docs/PRODUCT.md`, `docs/REQUIREMENTS.md`, `docs/DESIGN_SYSTEM.md`, `docs/ARCHITECTURE.md`, `docs/API.md`, `docs/SECURITY.md`, `docs/ANALYTICS.md`, and `docs/ROADMAP.md`. The user-approved bilingual requirement supersedes the older “English optional later” line in `docs/PRODUCT.md`.

## Global constraints and decisions

- Arabic is the default at existing URLs; English uses `/en` and the matching route path. No automatic `Accept-Language` redirect, so shared links and crawler URLs remain stable.
- Arabic UI uses `ar-EG` and RTL; English UI uses `en` and LTR. User-entered names and messages remain exactly as entered and use automatic text direction where displayed.
- A language switch preserves the current route and public slug. It must not put codes, tokens, email addresses, messages, or analytics IDs in URLs.
- The English translation covers every visible label, validation error, API error display, loading/empty/success/failure state, accessibility label, fallback, consent notice, email template, and share text. Translation is natural, not word-for-word.
- Public street metadata and social images never contain messages, sender identity, email, access code, recovery token, or decoration text. Use a generic per-language social card unless a later owner decision approves including the already-public owner name.
- Pages requiring a code, recovery, or owner session are `noindex`. Public streets are also `noindex` for this release pending an explicit owner privacy/indexing decision; social sharing still works.
- The canonical site origin must come from the configured HTTPS application origin in production, not from the API origin or request host. No domain, Ramadan reveal date, or paid service is invented by this plan.
- Preserve all existing uncommitted work, including analytics and consent edits. No production deployment or account changes are part of this plan.

## Routes and metadata matrix

| Surface | Arabic URL | English URL | Search policy | Preview policy |
|---|---|---|---|---|
| Landing | `/` | `/en` | Index; self-canonical; reciprocal `ar-EG`, `en`, `x-default` alternates | Localized title, description, static original image |
| Create | `/create` | `/en/create` | `noindex` | Generic site card; never show the one-time code |
| Public street | `/s/[slug]` | `/en/s/[slug]` | `noindex` for launch; revisit only with explicit owner choice | Localized generic street invitation, exact public URL, safe original image |
| Access | `/access` | `/en/access` | `noindex` | Generic site card |
| Recovery | `/recover`, `/recover/verify` | `/en/recover`, `/en/recover/verify` | `noindex`, no-store, no-referrer | No token or email in metadata, preview, logs, or analytics |
| Owner | `/my-street` | `/en/my-street` | `noindex` | No owner data or messages in metadata |
| Privacy/terms when approved | `/privacy`, `/terms` | `/en/privacy`, `/en/terms` | Index; self-canonical and reciprocal alternates | Localized generic card |

## Review focus

1. Switching language on a public street preserves the slug; a missing street still returns a real 404 in both languages.
2. Switching language with an unsent message draft or newly issued one-time code cannot silently discard it; show a clear confirmation before leaving that state.
3. An English recovery request produces an English email whose link opens the English confirmation page; no extra redirect exposes the token.
4. A crawler visiting a token URL or owner page receives `noindex` without any secret in the HTML metadata, social image, or analytics request.
5. Arabic names or messages inside the English UI, and English names inside the Arabic UI, display in the right reading order without altering stored text.

## Task 1 — Document the approved product change and route contract

**Files:** Update `docs/PRODUCT.md`, `docs/REQUIREMENTS.md`, `docs/DESIGN_SYSTEM.md`, `docs/API.md`, `docs/SECURITY.md`, `docs/ANALYTICS.md`, `docs/ROADMAP.md`; add a compact route/copy inventory to the implementation notes if needed.

- [ ] Replace “English optional later” with Arabic-default and complete English support for this release. Record `/en` routes, language switching, translation scope, `lang`/`dir`, email locale, and noindex decisions in the relevant documents together.
- [ ] Check that no document implies public indexing of owner names or private messages. Resolve any conflict before code work.
- [ ] Acceptance: docs agree on route names, privacy rules, default language, and the phase gate.

## Task 2 — Locale routing and shared translation interface

**Files:** Move page routes under Arabic and English route groups or equivalent App Router structure; update `src/app/layout.tsx`, `src/app/page.tsx`, route page wrappers, `src/app/not-found.tsx`; create `src/lib/i18n/locales.ts`, `src/lib/i18n/ar-EG.ts`, `src/lib/i18n/en.ts`, and route helpers; add focused tests under `tests/`.

**Interfaces:** `type Locale = "ar-EG" | "en"`; `localePath(locale, route, slug?)`; `getMessages(locale)` with the same typed keys in both dictionaries.

- [ ] Test locale path generation for every current page, including an opaque slug and query-free public link.
- [ ] Test dictionary key parity and safe fallback for an unsupported locale.
- [ ] Implement Arabic URLs unchanged and English URLs under `/en`; keep `/api/*` unchanged. Render server HTML with the correct `lang` and `dir` on each route, including 404 pages.
- [ ] Add a visible, keyboard-accessible Arabic/English switch to the shared header. Keep the current page and slug; warn before leaving an unsent draft or one-time code display.
- [ ] Verify direct loads and navigation for `/`, `/en`, `/s/{slug}`, `/en/s/{slug}`, recovery routes, and unknown routes.

## Task 3 — Translate the complete experience

**Files:** Update `src/components/scene/SceneExperience.tsx` and the product components (`SiteHeader`, `CreateStreetFlow`, `GuestStreetExperience`, `AccessFlow`, `RecoveryFlow`, `OwnerDashboard`, `CopyButton`, `ResponsiveDialog`, `AnalyticsConsent`), plus `src/lib/forms.ts` and any client-visible API error mapping. Update CSS only where LTR/RTL behavior requires logical properties.

- [ ] Inventory every hard-coded UI string: headings, buttons, placeholders, validation, errors, statuses, dialog labels, WebGL fallback, ornament names, privacy notice, share prompts, and the not-found page.
- [ ] Add English copy and retain the established Egyptian Arabic voice. Use localized number/date formatting; avoid hard-coded `ar-EG` in shared UI.
- [ ] Map stable API error codes to localized client text, keeping the API contract and security-neutral responses. Never display a raw exception or sensitive request value.
- [ ] Fix `SharePublicLink` so native sharing uses the actual street context and selected language; remove the current fixed “حارة أمينة” title. Keep only the public URL in the share payload.
- [ ] Remove or repair the homepage demo link `/s/hara-amina`, which does not satisfy the live slug validator. Avoid a fake crawlable page.
- [ ] Replace the hard-coded `رمضان ١٤٤٨` label with evergreen copy or a verified operator-configured season; never infer the reveal date.
- [ ] Test representative Arabic/English validation, copy/share fallback, missing street, empty/locked/error states, and mixed-script text direction.

## Task 4 — Localized email and security-sensitive paths

**Files:** Update `src/lib/server/email-transport.ts`, relevant auth route/service call sites, `src/components/product/RecoveryFlow.tsx`, `src/components/product/AnalyticsConsent.tsx`, `src/lib/analytics.ts`, `src/lib/clarity.ts`, and focused integration/unit tests.

- [ ] Pass an allowlisted locale (`ar-EG` or `en`) from the request flow to email composition without adding private data to analytics or a public URL.
- [ ] Provide Arabic and English verification/recovery email subjects and bodies. Their links point directly to the matching locale route and retain existing one-use token behavior.
- [ ] Ensure token removal from browser history uses the active locale path. Keep no-store/no-referrer headers and exclude both-language sensitive routes from analytics and Clarity.
- [ ] Test English and Arabic email links, token replay/expiry behavior, locale-aware redirects, and analytics exclusions. Keep existing auth and public-data regression tests passing.

## Task 5 — Search metadata, index rules, sitemap and icon

**Files:** Add a focused metadata helper, localized page metadata/generateMetadata, `src/app/robots.ts`, `src/app/sitemap.ts`, favicon/icon assets, and tests. Configure `metadataBase` from the canonical application origin.

- [ ] Test each route's title, description, canonical, robots directives, OG/Twitter fields, URL, locale, and image `alt` against the matrix above.
- [ ] Add Arabic and English titles/descriptions. Use self-canonical URLs for indexable language variants and reciprocal `hreflang` alternates, including `x-default` to the Arabic homepage. Do not canonicalize English content to Arabic.
- [ ] Add `noindex` to utility/private/public-street pages, with `robots.txt` allowing crawlers to read those HTML directives. Exclude them from the sitemap. Avoid treating `robots.txt` as a privacy control.
- [ ] Add a sitemap containing only approved indexable canonical URLs, initially `/` and `/en`; add approved privacy/terms routes when they exist. Do not invent `lastModified` dates.
- [ ] Add a lightweight favicon/icon matching the brand. Validate production metadata uses the HTTPS app origin, not localhost, preview hosts, or the API origin.

## Task 6 — Original Egyptian Ramadan sharing artwork and landing copy

**Files:** Add Arabic and English static social-card images (or a small deterministic image route), wire them into metadata, and update the landing copy/components.

- [ ] Create an original card using the existing navy/gold/terracotta palette: miniature Egyptian houses, balconies, bunting, warm lanterns, and readable Arabic or English wording. Provide `alt`, dimensions, and a non-text-dependent visual hierarchy. No external GLB or copied reference art.
- [ ] Use a stable image URL that social crawlers can fetch without JavaScript, database access, or a valid owner session. Keep card text generic and omit owner/guest data.
- [ ] Add a brief, crawlable landing explanation of create → share → decorate, with natural Egyptian Arabic and equivalent English copy. Keep the compact product layout, not a long marketing funnel.
- [ ] Review both preview images at small phone-card size and verify their response, content type, and absolute URL in generated metadata.

## Task 7 — Verification and phase gate

**Files:** Focused tests only where needed; update release documentation with actual outcomes.

- [ ] Run `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build`; run integration tests only against a disposable staging/test database with verified target.
- [ ] Inspect rendered HTML and headers for both locales: titles, canonical, reciprocal `hreflang`, OG/Twitter image URLs, `noindex`, 404 status, and no token or message leakage. Verify sitemap and robots output.
- [ ] Manually test 320 px, 390 px, and desktop in Arabic RTL and English LTR; keyboard-only language switch, scene fallback, forms, long text, copy/share, and one-time code warning.
- [ ] On a reachable staging host, test shared links in WhatsApp and other available preview debuggers, plus Google Search Console URL Inspection when configured. Record any untested device/service honestly.
- [ ] Recheck analytics consent and exclusions in both locales, then present changed files, checks actually run, remaining risks, and the owner decision on whether public streets may ever be indexed. Stop for review; do not start another phase or deploy automatically.

## Sources checked for the plan

- Next.js App Router internationalization and metadata documentation.
- Google Search Central guidance on localized URL variants, reciprocal `hreflang`, canonical URLs, and `noindex`.
