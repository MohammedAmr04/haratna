# Admin Email OTP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the shared admin secret with one Gmail-bound admin account that activates and resets its password through email OTP.

**Architecture:** Keep all admin endpoints on the existing VPS API path. Add a singleton credential and one-use OTP records to PostgreSQL, send localized codes through the existing Gmail transport, and derive short-lived admin-cookie signatures from `SESSION_TOKEN_PEPPER`.

**Tech Stack:** Existing Next.js App Router, TypeScript, Zod, Prisma/PostgreSQL, nodemailer, next-intl; no new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-27-admin-email-otp-design.md`

## Global Constraints
- The admin email is server-configured as `ADMIN_EMAIL`; `GMAIL_USER` is used only as the SMTP sender account. Clients cannot choose the login or recovery address.
- OTP lifetime is 10 minutes; five guesses maximum; one-use; durable rate limits; neutral acknowledgements.
- Passwords use Node.js scrypt with a random per-password salt; plaintext passwords and OTPs are never persisted or logged.
- Same-origin checks protect mutations. Admin cookie remains HttpOnly, SameSite=Strict, Secure in production, and 30 minutes.
- No owner/message records or personal email are included in aggregate analytics responses.
- Production migration is additive and requires backup and migration status review before deployment.

## Review Focus
- OTP request races, concurrent reuse, expiry, and attempt-limit handling.
- Existing owner sessions and cookies must never authorize admin routes.
- Email transport failure must invalidate the pending OTP and not claim delivery.
- Missing Gmail config or no SMTP delivery must fail closed with safe UI feedback.
- Login and reset responses must not reveal account activation state or email existence.

## Files
- `prisma/schema.prisma` and new additive migration: admin singleton and OTP challenge storage.
- `src/lib/server/admin-auth.ts`: scrypt password checks and pepper-derived cookie signatures.
- New `src/lib/server/admin-credential-service.ts`: OTP lifecycle, rate limits, atomic consumption, and account activation/reset.
- `src/lib/server/email-transport.ts`, `src/lib/server/email-content.ts`, locale JSON: localized OTP mail.
- `src/app/api/admin/session/route.ts` and new credential routes: session, status, OTP request, completion.
- `src/components/product/AdminDashboard.tsx`, locale JSON, CSS: first activation, login, reset UI states.
- `.env.example`, `docs/API.md`, `docs/SECURITY.md`, `docs/DATABASE.md`, `docs/ARCHITECTURE.md`, `docs/RELEASE_RUNBOOK.md`: remove the shared-secret requirement and record OTP operation.

## Implementation and verification
- [x] Add the data model and reviewed additive SQL migration.
- [x] Implement password hashing, OTP generation/digest/expiry/attempt limits, atomic use, rate limits, and safe mail delivery.
- [x] Replace the shared-secret login with Gmail-bound activation/login/reset routes and localized UI.
- [x] Update API/security/database/release documentation and `.env.example`.
- [x] Run `npm run lint`, `npm run typecheck`, `git diff --check`, Prisma validation, and production build with local dummy database settings. Automated tests are not run in this task.
- [x] Perform independent security review; no Critical or Important issues remain. Commit, push a PR, and verify preview are in progress.
- [ ] For production: back up database, deploy the API release to VPS, apply only the additive migration, verify OTP routes, then verify Vercel pages. No secrets or OTPs in chat/logs.
