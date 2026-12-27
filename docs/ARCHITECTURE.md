# Architecture

## Stack
| Layer | Choice |
|---|---|
| Web/server | Next.js App Router + TypeScript on Vercel; the same app's API routes run on the Hostinger VPS |
| Styles/UI | Tailwind CSS; Motion only where useful; Zod validation |
| 3D | Three.js, React Three Fiber, Drei |
| Data | PostgreSQL + Prisma; separate local database on the Hostinger VPS |
| Access | Custom code sessions + email verification/recovery; Gmail SMTP |
| Client state | React state first; Zustand only with demonstrated need |
| Tests | Vitest, Playwright, lint/typecheck/build |
| Hosting | Vercel for the web app; a separate Hostinger VPS systemd service for Haratna API and PostgreSQL |
| Analytics/errors | PostHog and Sentry optional P1; scrub PII |

No separate Express/Nest API, microservices, realtime sockets, Redux or heavy game engine initially. Pin compatible stable versions only when implementing; validate runtime/library compatibility against official docs. This is a specification, not a deployed stack.

## Boundaries
Browser → Vercel-rendered shell / client scene → same-origin `/api/*` rewrite over HTTPS → typed API route on Hostinger → validation/authorization → service → repository/Prisma → Postgres bound to localhost. Server-rendered public and owner pages call the VPS API; the Vercel runtime does not connect to PostgreSQL. Email provider only called from the VPS API. Public scene DTO has safe metadata; owner service checks session and database UTC unlock before private projection. Admin analytics use a separate server-only credential and aggregate queries on the VPS; they never return messages or individual account data. Public and owner cache policies separate; owner and credentials no-store. Client never accesses DB/secret directly.

Arabic pages retain the existing paths; equivalent English pages use `/en`. Locale IDs, the default locale, typed message dictionaries, and request configuration are defined with `next-intl`; the Arabic and English root layouts set the locale and load the matching message catalog. No browser-language redirect changes existing URLs. The JSON API and persisted street/decoration data are language-neutral. Locale affects UI copy, metadata, share text and one-time email templates; it does not change slugs, access codes, or authorization. Production metadata resolves absolute URLs from the configured HTTPS `APP_ORIGIN`.
Slot registry is shared pure data; allocation and type/color allowed lists validated server-side, never trust client position. No network fetches inside render loop.

## Suggested repository
```
AGENTS.md
README.md
docs/                       # this pack
prompts/
src/
  app/                      # routes; localized UI; app/api adapters
  components/{ui,layout,forms,scene}/
  features/{auth,streets,decorations,messages}/
  services/                 # server-only domain logic
  lib/{db,security,validation,slots}/
  types/
  styles/
prisma/                     # schema, migrations, test seeds
public/{images,fonts,textures}/
tests/{unit,integration,e2e}/
```
Separate server-only modules from shared types; no secret imports in client components. Server components for shell/metadata; client-only dynamically loaded WebGL scene.

## Configuration / operations
Provide .env.example with placeholders, never values: DATABASE_URL, SESSION_TOKEN_PEPPER, ACCESS_CODE_PEPPER, ADMIN_EMAIL, EMAIL_TRANSPORT, EMAIL_FROM, GMAIL_USER, GMAIL_APP_PASSWORD, APP_ORIGIN, HARATNA_API_ORIGIN, RAMADAN_UNLOCK_AT (nullable/pending); optional analytics/error DSNs. The single admin identity uses `ADMIN_EMAIL`; `GMAIL_USER` authenticates the SMTP sender. Production transactional email uses Gmail SMTP with a dedicated Google App Password; keep it server-only and redact it from logs. Durable rate limit backend or DB table; configurable thresholds. Validate settings at startup and redact secrets. For staging, run Haratna API as its own systemd service and use a dedicated PostgreSQL database and role on the Hostinger VPS. Keep PostgreSQL bound to localhost and do not expose port 5432. Apply CPU and memory limits to the new app and database services. Do not change Toldio files, services, PM2 processes or existing Nginx site configurations. Expose only Haratna `/api/*` through a separate Nginx site with HTTPS. Run migrations in a controlled release step, and plan backups and restore rehearsal before production.

## Failure and consistency
Transactions for create/access-code rotation and decoration allocation. Idempotency for create/decoration submissions; retry transient slot conflicts boundedly. Public view refetch after submission; no realtime required. Structured error codes + safe UI copy; logs only request ID, operation and non-sensitive status. Do not cache auth or message DTOs.

## Performance
Progressively show poster and core UI, lazy load heavy scene bundle; optimize fonts/assets; choose scene quality via profiling. Targets at 75th percentile: LCP ≤2.5s, INP ≤200ms, CLS ≤0.1; 30+ FPS on a representative phone. Targets require real measurement, not assumed.
