# Security, privacy and abuse requirements

## Threat model
Protect private messages, owner identities/emails and access credentials. Public links are public-by-possession, not authentication. Anticipate guessing, credential theft, IDOR, premature reveal, XSS, CSRF, spam, replay, concurrent placement and accidental analytics/log leaks.

## Access and recovery
- New owner codes contain eight Crockford base32 characters (40 bits), displayed in two groups with an optional hyphen. This is a product-approved reduction from the earlier 128-bit code. Keep durable online limits at 5 attempts per 15 minutes by IP and by code digest; the public slug is a locator and does not add secret entropy. Existing 26-character codes remain valid until rotated. Display a code only on creation or recovery rotation.
- HMAC-SHA-256 of canonical generated code with server-side pepper and unique index; no raw code in DB, URLs, logs, analytics, share previews or session storage. Access code is a bearer credential; instruct owner to save securely.
- Session token ≥256 random bits, persisted digest only. HttpOnly, Secure in production, SameSite=Lax, Path=/, expiry and server revocation; proposed 30-day session, shorter if needed. Never put tokens in localStorage. Rotate at auth, revoke on logout/recovery.
- Optional email: verify ownership using time-limited one-use tokens with purpose and address binding; only verified address may recover. Token ≥256 random bits; 15-minute recovery, 24-hour verification proposed. Confirmation POST consumes token (not email scanner GET). Recovery rotates code, revokes old sessions/tokens and shows new code once. No verified email + lost code = not recoverable automatically.
- Generic recovery response independent of email existence; throttle email by hashed address/IP and avoid account enumeration. Send from verified domain and correct configured origin. Avoid token leakage in referrers, provider logs and analytics; use no-referrer/no-store on recovery routes; no third-party scripts there.

## Authorization and reveal
Each owner endpoint derives streetId from valid server-side session, never request body. Query owned rows only. Before confirmed server UTC unlock, return locked status/count only. No messages in public DTO, SSR data, client cache, error output, logs, shared CDN cache or social image metadata. Use explicit projections and tests. Operator unlock control restricted, audited, validated; never rely on browser time.

The read-only admin analytics dashboard uses a separate `ADMIN_DASHBOARD_SECRET` of 32–256 characters; owner sessions never authorize admin requests. Compare credentials in constant time, rate-limit login attempts with the durable limiter, and set only a short-lived `HttpOnly`, `SameSite=Strict`, `Secure` production cookie. Admin APIs return aggregate counts, rates, dates and daily totals only. Never expose messages, names, emails, slugs, row IDs, codes/digests, sessions, email tokens, rate-limit identifiers, or idempotency keys. Keep responses `no-store`; admin pages are `noindex`. If the secret is missing, admin access fails closed.

Both language variants of access, owner, and recovery pages must be `noindex`. Public street pages are also `noindex` for launch while still supporting social previews. New recovery links place tokens in URL fragments, which browsers do not send in HTTP requests; the client reads and removes the fragment before confirmation. Legacy query links remain accepted. Tokens must not appear in server-rendered metadata, analytics, social images, or locale-switch URLs. The language switch must not silently discard a one-time code or an unsent message.

## Abuse controls
- Zod allowlist for input, max length and payload cap (~8KB proposed), Unicode plain text, no HTML rendering/upload. Never use unsafe HTML insertion.
- Durable distributed limiter (not process memory), proposed initial limits: access 5 attempts/15 min per IP and code digest; creation 5/hour/IP; message submit 10/hour/IP+street and street-wide burst cap; recovery 3/hour/address and IP. Tune using data, avoid blocking shared networks permanently. Add CAPTCHA only after abuse threshold.
- Idempotency keys scoped to request and payload; slot allocation atomic. Reject replay/tampered types/colors. Same-origin POST, verify Origin/CSRF, secure response headers (CSP tested with WebGL, frame restrictions, MIME sniffing protection). No broad credentialed CORS.
- Report abuse via documented contact or in-product report; owners can delete unwanted decorations. No public content feed. Provide opt-out/delete contact and retention policy before launch. Avoid collecting unnecessary IP/name data and expire limiter identifiers.

## Release checks
Test direct API bypass, cross-street read/delete, locked message payloads, recovery reuse/expiration, token purpose mismatch, enumeration, session revocation, concurrent duplicate slot, injection text, CSRF, invalid input, rate limits. Inspect network, analytics, logs, generated preview and cache headers for secrets. Dependency review, least-privilege DB, encrypted transit, backups and restore test. Production keys only in hosting secret manager; separate environments. Final policies and retention require owner approval; no compliance certification claimed.
