# Data model

PostgreSQL + Prisma. Use UUIDs for entities, UTC timestamps, database-generated createdAt where practical. Logical schema only; do not generate migrations until backend phase.

## Entities
| Entity | Fields |
|---|---|
| Street | id PK, publicSlug unique, ownerName, layoutVersion, theme (default), buildingPalette, atmosphere, facadeStyle, characterPreset, characterColor, accessCodeDigest unique, email nullable, emailVerifiedAt nullable, createdAt, updatedAt |
| Decoration | id PK, streetId FK, slotId, type enum, color enum, senderName nullable, isAnonymous, message text, releaseAt nullable (UTC reveal schedule snapshot), openedAt nullable, createdAt |
| Session | id PK, streetId FK, tokenDigest unique, expiresAt, createdAt, revokedAt nullable |
| EmailToken | id PK, streetId FK, purpose (verify/recover), targetEmail, tokenDigest unique, expiresAt, usedAt nullable, createdAt |
| IdempotencyRecord | scope, requestKey, requestDigest, resourceId nullable, expiresAt; unique(scope, requestKey) |
| ProductConfig | singleton/season ID, unlockAt nullable (UTC), eidUnlockAt nullable (UTC), updatedAt |
| RateLimitBucket | hashed identifier, purpose, windowStart, count, expiresAt (if DB-backed rate limiting) |
| AdminAccount | one singleton row containing a salted scrypt password digest (161 characters) and timestamps; no plaintext email or password |
| AdminOtp | one row per activation/reset purpose containing an HMAC code digest, expiry, attempts, consumption timestamp, and creation time |

Street 1:N decoration, session, email tokens.
Street personalization stays on the Street row so public links show the saved appearance. Zod allowlists values at the owner API boundary; the migration supplies defaults for existing streets. Updates touch only these five fields and never touch Decoration rows.
Email need not be unique: each street has independent ownership. Recovery email can contain separate links for matching verified streets; rate limit total sends. Never expose matches in public response. Address comparison should follow conservative normalization; do not conflate unrelated addresses with provider-specific dot/plus rules.

Public slug: a 12-character URL-safe random identifier for new streets (legacy 24-character slugs remain valid), distinct from the access code. It is public and is not an authentication secret. Code digest: deterministic keyed HMAC over the canonical 8-character Crockford code for indexed lookup; legacy 26-character codes remain valid until rotated. Keep the pepper outside the database. Session and email token digests: hash random tokens (or HMAC). Do not persist plaintext codes or tokens. Use constant-time comparisons where applicable. No reversible access code.

## Local operator access
The Hostinger VPS database used by this app is `haratna_staging` and PostgreSQL listens on `127.0.0.1:5432`. For local Prisma access, keep PostgreSQL private and open an SSH tunnel to local port `5433`; the ignored `.env.development.local` stores a `DATABASE_URL` rewritten for that tunnel. The Vercel frontend uses `HARATNA_API_ORIGIN` and must not receive the database URL. Keep the private connection string out of Git and browser-visible `NEXT_PUBLIC_*` variables.

## Constraints and transaction rules
- Unique(publicSlug), unique(accessCodeDigest), unique(tokenDigest) per token table; unique(streetId, slotId).
- FK indexes on streetId; index verified email for recovery; index session/token expiration for cleanup.
- Check senderName null when anonymous, valid enum values, lengths, valid expiry; server validation plus DB constraints where supported.
- Create street + initial session atomically; creation retry must not reissue existing secret. Proposed: same idempotency key returns safe existing metadata only if its initial session is present; if first response lost without session, explain create/recovery rather than leak code.
- Allocation: lock street row or equivalent serializable transaction, verify configured slot registry and capacity, choose first compatible unused slot, create Decoration; handle unique conflict with bounded retry. The same submission key returns previous success.
- Deletion: owner-scoped transaction, remove decoration and message; slot reusable. User-accessible deletion is not a promise of immediate deletion from backups.
- Unlock evaluated against the decoration's stored releaseAt on the server, falling back to ProductConfig.unlockAt for legacy rows; null = locked. The admin may adjust either future schedule before its reveal and existing rows assigned to that schedule move with it. Once revealed, confidentiality cannot be restored simply by re-locking.
- Recovery token consumption and code rotation atomic; revoke prior sessions on recovery, rotate code and issue new session; invalidate outstanding tokens. Email verification must match current intended email and token purpose.
- Revoked/expired session never authorizes access. Cleanup expired tokens/rate-limit/idempotency rows.
- No message-body analytics tables; logging is separate with privacy scrubbing.

## Lifecycle/open decisions
Choose retention period, account/street deletion flow, backup expiration and operator abuse procedures before production. Provide a delete-my-street mechanism or documented support process. Seed synthetic Arabic names, decorations and locked/unlocked scenarios only in development/test. No production customer data in fixtures.
