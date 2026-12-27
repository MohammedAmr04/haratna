# Admin Analytics and Branding Implementation Plan

> Historical implementation record. The dedicated secret login described here was superseded by `docs/superpowers/specs/2026-12-27-admin-email-otp-design.md`.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a private, read-only owner analytics dashboard with aggregate metrics and replace the current Haratna mark with a compact original vector logo.

**Architecture:** The browser authenticates through same-origin admin API routes on the VPS; the API verifies a separate server-only credential and serves only aggregate queries. The Next.js pages display those aggregates in Arabic and English, while the brand mark is a shared SVG reused in the header and favicon.

**Tech Stack:** Existing Next.js App Router, TypeScript, next-intl, Zod, Prisma/PostgreSQL, CSS and inline SVG; no new dependency or schema migration.

**Spec:** `docs/superpowers/specs/2026-12-26-admin-analytics-and-logo-design.md`

## Global Constraints

- Admin analytics use existing Street and Decoration data only; do not add third-party tracking or schema changes.
- Never return or render message bodies, sender/owner names, emails, public slugs, IDs, credentials, session/token data, rate-limit identifiers, or idempotency keys.
- Admin credential is server-only, separate from owner sessions, and is not added to Git or client code.
- `/admin` and `/en/admin` are noindex; aggregate APIs are authenticated and `no-store`.
- Daily chart boundaries use `Africa/Cairo`; verification rate is verified addresses divided by streets with an email address.
- Arabic-first RTL and English LTR, responsive layout, keyboard operation, accessible chart labels, and loading/empty/error states.
- Reuse the existing stack and CSS; add no dependency, third-party analytics, or production secret.

## Review Focus

- Owner-only session presented to admin metrics: ensure it is rejected by the admin cookie verifier.
- Missing server admin secret: ensure login fails closed with a generic unavailable state and no data response.
- Invalid analytics period: allow only 7, 30, or 90 days and return a safe validation error.
- Date boundary, zero-activity, or partial Cairo day: keep daily totals and chart labels consistent with Cairo-local buckets.
- Accidental sensitive field in aggregate query or response: keep an explicit numeric/date-only response allowlist.

## Files and responsibilities

- `src/lib/server/env.ts`, `.env.example`: optional server-only admin secret configuration.
- `src/lib/server/admin-auth.ts`: credential validation, signed short-lived admin cookie, cookie read/clear, and admin-session verification.
- `src/lib/server/admin-analytics-service.ts`: aggregate-only Prisma counts and Cairo-local daily series.
- `src/app/api/admin/session/route.ts`, `src/app/api/admin/metrics/route.ts`: same-origin login/logout and authenticated metrics endpoints.
- `src/app/(ar)/admin/page.tsx`, `src/app/(en)/en/admin/page.tsx`: noindex locale pages.
- `src/components/product/AdminDashboard.tsx`: login form, dashboard cards, period selector, charts, states, and logout.
- `messages/ar-EG.json`, `messages/en.json`: all admin labels and states.
- `src/components/product/SiteHeader.tsx`, `src/components/product/HaratnaMark.tsx`, `src/app/icon.svg`, `src/app/globals.css`: reusable mark and visual treatment.
- `docs/SECURITY.md`, `docs/API.md`, `docs/ARCHITECTURE.md`, `docs/PRODUCT.md`, `docs/ANALYTICS.md`, `docs/DESIGN_SYSTEM.md`, `docs/ROADMAP.md`, `docs/RELEASE_RUNBOOK.md`: record admin auth, aggregate API, design, product scope and configuration behavior.

---

### Task 1: Dedicated Admin Authentication

**Files:**
- Modify: `src/lib/server/env.ts`
- Modify: `.env.example`
- Create: `src/lib/server/admin-auth.ts`
- Create: `src/app/api/admin/session/route.ts`
- Reuse: `src/lib/server/http.ts`, `src/lib/server/rate-limit.ts`

**Interfaces:**
- `POST /api/admin/session` accepts `{ secret: string }`, checks same-origin, rate-limits by client IP, and sets a short-lived admin cookie on success.
- `GET /api/admin/session` returns `{ authenticated: boolean }` from the signed cookie only; it performs no database query.
- `DELETE /api/admin/session` checks same-origin and clears the admin cookie.
- `isAdminRequest(request: Request): boolean` validates the signed cookie, its expiry and `ADMIN_DASHBOARD_SECRET`.
- `ADMIN_DASHBOARD_SECRET` is optional in env validation and, when configured, must be at least 32 characters.

- [x] Add optional `ADMIN_DASHBOARD_SECRET` to server env schema and placeholder-only `.env.example`.
- [x] Implement constant-time credential comparison, HMAC-signed 30-minute cookie, and secure cookie attributes (`HttpOnly`, `SameSite=Strict`, `Path=/`, `Secure` in production).
- [x] Implement same-origin admin login/logout routes; reject unset secret, invalid payload, bad credentials and rate-limited requests without exposing secret-dependent errors.
- [x] Run `npm run lint` and `npm run typecheck`.

### Task 2: Aggregate Analytics API

**Files:**
- Create: `src/lib/server/admin-analytics-service.ts`
- Create: `src/app/api/admin/metrics/route.ts`

**Interfaces:**
- `getAdminMetrics(days: 7 | 30 | 90)` returns `{ totals: { streets, decorations, emailAddresses, verifiedEmailAddresses, verifiedEmailRate, unlockState, unlockAt }, series: { streets: Array<{ day: string; count: number }>, decorations: Array<{ day: string; count: number }> } }`; `unlockState` is `unconfigured`, `scheduled`, or `open`, computed by the API server.
- `GET /api/admin/metrics?days=7|30|90` requires `isAdminRequest`; returns only the above aggregate/date fields with private no-store headers.

- [x] Use Prisma count aggregates for lifetime streets, decorations, emails and verified emails; calculate rate over streets with an email, returning 0 when denominator is 0.
- [x] Add bounded daily group-by queries using Cairo-local day buckets for both `Street.createdAt` and `Decoration.createdAt`; include explicit zero-count days in the response.
- [x] Read the singleton unlock timestamp without exposing street records or configuration identifiers.
- [x] Validate the `days` query against exactly `7`, `30`, and `90`; require the admin cookie before invoking database queries.
- [x] Run `npm run lint` and `npm run typecheck`.

### Task 3: Localized Admin Dashboard

**Files:**
- Create: `src/app/(ar)/admin/page.tsx`
- Create: `src/app/(en)/en/admin/page.tsx`
- Create: `src/components/product/AdminDashboard.tsx`
- Modify: `messages/ar-EG.json`
- Modify: `messages/en.json`
- Modify: `src/app/globals.css`

**Interfaces:**
- `AdminDashboard` is a client component that submits login/logout to `/api/admin/session` and loads `/api/admin/metrics?days={7|30|90}` only after successful login.
- On initial page load, it checks `GET /api/admin/session`; it requests metrics only when the cookie is valid.
- The component renders the four aggregate cards, the two daily charts, date-range controls, and accessible pending/empty/error states.

- [x] Add Arabic and English routes with noindex metadata and matching page titles.
- [x] Build the dedicated-secret login state, generic error state and authenticated dashboard state; never store the secret after the login request.
- [x] Render lifetime totals, verified-email aggregate, unlock state/date and Cairo-day series for 7/30/90 day filters using CSS/SVG without a chart dependency.
- [x] Add responsive styling, keyboard focus, chart text alternatives and all localized visible/accessibility strings.
- [x] Run `npm run lint`, `npm run typecheck`, and `APP_ORIGIN=https://haratna.vercel.app npm run build` with the local build database configuration.

### Task 4: Haratna Vector Mark and Documentation

**Files:**
- Create: `src/components/product/HaratnaMark.tsx`
- Modify: `src/components/product/SiteHeader.tsx`
- Modify: `src/app/icon.svg`
- Modify: `src/app/globals.css`
- Modify: `docs/SECURITY.md`, `docs/API.md`, `docs/DESIGN_SYSTEM.md`, `docs/ROADMAP.md`, `docs/RELEASE_RUNBOOK.md`

- [x] Draw a compact arched street doorway and small crescent/lantern detail with the existing gold, terracotta and midnight colors; use the mark beside the text wordmark and in the favicon.
- [x] Preserve the header link's localized accessible name and hide decorative SVG shapes from assistive technology.
- [x] Document admin-only cookie auth, aggregate-only response, noindex policy, and the operator requirement to configure the production secret before enabling the feature.
- [x] Run `npm run lint`, `npm run typecheck`, `git diff --check`, and production build after all changes.

## Execution Notes

- This plan intentionally adds no automated tests or production credentials. Do not run tests as part of this plan.
- Historical deployment note: this dashboard originally required `ADMIN_DASHBOARD_SECRET`. That setup was superseded by the Gmail-bound first activation and password-reset flow in `docs/superpowers/specs/2026-12-27-admin-email-otp-design.md`; do not follow the old secret setup instruction.
- Do not perform a public deployment, change server environment, or access production database contents without explicit approval.
