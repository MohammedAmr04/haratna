# Release readiness runbook

Status: **NO-GO for production** until the decisions and evidence in the final section are complete. This runbook does not deploy, change DNS, or configure a production database.

## Environment separation

Use three independent PostgreSQL databases and secret sets for development, staging, and production. Never point a preview or test process at production. Store `DATABASE_URL`, the three 32+ character peppers, `APP_ORIGIN`, `EMAIL_FROM`, and `RESEND_API_KEY` in the hosting secret manager. Keep `.env.example` placeholders only.

For staging, set `APP_ORIGIN` to the exact HTTPS staging origin. Use a staging database, separate peppers, and a verified staging email sender/domain. Do not use `EMAIL_TRANSPORT=mock` in production. Verify cookie `Secure` behavior over HTTPS and run the auth, recovery, guest submission, owner isolation, and locked/unlocked smoke checks before promoting an application build.

## Migration procedure

1. Back up the target database and verify the backup artifact exists before migration.
2. Review the Prisma SQL migration and the current application compatibility. The current migration creates the access and decoration schema; run it with `npm run db:deploy` against staging first.
3. Run the staging smoke suite and inspect public DTOs, owner responses, cookies, cache headers, email delivery, rate limits, and logs.
4. For production, repeat only after the owner approves the exact build, database target, backup, and release window. Use `npm run db:deploy`; do not run `prisma migrate dev` against production.

## Backup, restore, and rollback

- Enable the selected managed PostgreSQL provider's encrypted automated backups and point-in-time recovery before accepting real data. Provider and retention period are still undecided.
- For a manual encrypted custom-format dump, run `pg_dump --format=custom --no-owner "$DATABASE_URL" --file="$BACKUP_FILE"` from a trusted operator environment. Keep the URI out of shell history and logs; encrypt and access-restrict the resulting file according to the chosen provider's policy.
- Rehearse restore into a newly provisioned empty staging database with `pg_restore --no-owner --dbname="$RESTORE_DATABASE_URL" "$BACKUP_FILE"`. Do not use `--clean` against an existing database. Verify row counts, owner access, public projection, locked state, and migrations after restore.
- Roll back application code to the prior build only when the schema remains backward compatible. Prisma migrations are treated as forward-only. If data or schema restoration is required, provision a replacement database and restore the verified snapshot there; switch traffic only after an owner-approved recovery decision. Never destructively roll back or overwrite a live database automatically.

## Ramadan unlock operation

The database has no default unlock timestamp, so messages remain locked while `ProductConfig.unlockAt` is null. Do not infer a Ramadan date from a calendar or lunar estimate.

After the owner confirms the exact UTC instant, set both `RAMADAN_UNLOCK_AT` and `CONFIRM_RAMADAN_UNLOCK_AT` to the same future ISO-8601 timestamp with milliseconds (for example, `2030-01-01T00:00:00.000Z`) and run `npm run db:configure-unlock` against the explicitly selected environment. The script rejects absent, mismatched, invalid, or non-future timestamps. It also refuses to alter the configuration after reveal has begun. Never run it against production until the target, timestamp, and release are explicitly approved.

## Email and public sharing

- Email recovery is optional. Before production, verify the sender domain with the selected provider, set the exact `EMAIL_FROM` address and provider key in the production secret manager, and confirm `APP_ORIGIN` is the canonical HTTPS origin. Send only staging test messages during rehearsal.
- Public sharing uses `/s/{opaqueSlug}` in Arabic and `/en/s/{opaqueSlug}` in English. Localized generic Open Graph images and titles contain no message content or sender identity. Keep codes, tokens, messages, sender identities, and emails out of share URLs and previews. Public streets are `noindex` until an explicit owner privacy decision changes that policy.

### Bilingual SEO review gate (2026-12-26)

The local build passed lint, typecheck, 33 unit tests, and the production build using a placeholder HTTPS `APP_ORIGIN`. Preview builds use the generated `VERCEL_URL` when `APP_ORIGIN` is absent; production still requires its configured HTTPS `APP_ORIGIN`. HTTP inspection confirmed the two landing languages, self-canonical URLs, reciprocal alternates, localized Open Graph/Twitter images, `noindex` on utility pages, `no-store` and `no-referrer` on recovery confirmation, sitemap/robots responses, and real 404 status for invalid street slugs. No production or staging deployment was performed.

Before release, review mobile and desktop layouts and keyboard flows in a working browser, verify real email delivery and one-use recovery against a disposable staging database, and inspect WhatsApp/social previews on a reachable staging host. Next.js 16.5.3 currently emits an error-shell HTML document for a server-thrown dynamic-street 404; it has the correct status and `noindex`, but the root `<html>` lacks locale `lang`/`dir` until client rendering. Resolve or accept this limitation at the quality gate. Decide explicitly whether public streets may ever be indexed.

## Monitoring and abuse support

- Before launch, choose a monitoring destination and configure alerts for application 5xx rates, database availability/connection saturation, migration failures, email delivery failures, and sustained 429 spikes. Do not attach request bodies, emails, slugs, IDs, cookies, access codes, tokens, or message text to logs, traces, or alerts.
- The durable limiter currently uses PostgreSQL buckets; monitor write latency and row cleanup. `npm run db:cleanup` removes expired sessions, tokens, idempotency records, and rate-limit buckets. Schedule it only after the hosting/job mechanism is selected and approved.
- No abuse contact was supplied. Add a monitored support/report address and a response owner before launch; do not publish a placeholder as a working contact.
- No third-party analytics or error-monitoring provider is configured. Add one only after the privacy and consent decision is recorded.

## Go/no-go checklist

Current blockers:

- No staging host, database provider, production credentials, monitoring destination, or verified sender domain is configured.
- Privacy policy, terms, retention period, deletion/support process, and abuse contact have not been approved. The `/privacy` and `/terms` routes do not exist yet.
- No confirmed Ramadan unlock timestamp exists. Current behavior stays locked by default.
- Real Android Chrome/iOS Safari, 320/390 px layouts, low-network/low-power behavior, and Core Web Vitals/FPS remain unmeasured.
- Analytics remains disabled pending the owner's decision.

Production go requires all blockers resolved, successful staging backup/restore and smoke test evidence, an approved rollback plan, and explicit production authorization.
