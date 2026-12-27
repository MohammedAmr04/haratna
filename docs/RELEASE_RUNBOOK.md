# Build and release runbook

Status: **Haratna V2 is deployed.** This runbook records the repeatable local build, Hostinger API release and Vercel production verification so future releases use the same steps.

## Environment separation

Production has two targets:

- **Frontend:** Vercel project `haratna`, production branch `main`, canonical `APP_ORIGIN=https://haratna.vercel.app`. Use this public origin for share links and canonical metadata. `/api/*` rewrites to the VPS API.
- **API and database:** Hostinger VPS, systemd unit `haratna.service`, working directory `/opt/haratna/app`, listening on `127.0.0.1:3011`. PostgreSQL stays on localhost. The live database is currently named `haratna_staging`; treat it as production data and never use it for test writes.

The live service reads secrets from `/etc/haratna/haratna.env`. `.env.example` is the complete tracked variable-name inventory and contains placeholders only. A private local snapshot is stored at `~/.config/haratna/.env` with mode `600`; it is outside the repository and is not auto-loaded by Next.js. Keep it private, do not print it, and refresh it only after an approved secret change. Vercel's environment variables remain managed in Vercel.

The read-only admin dashboard uses the configured `ADMIN_EMAIL` as its one fixed login and OTP destination. `GMAIL_USER`, `GMAIL_APP_PASSWORD`, and `EMAIL_FROM` configure the SMTP sender separately. First activation and password reset send one-use OTPs through that Gmail transport; the admin chooses a password, which is stored only as a salted scrypt digest. No `ADMIN_DASHBOARD_SECRET` is needed.

## Local build

From the repository root, use the merged release branch and run:

```bash
npm ci
npm run lint
npm run typecheck
npm test
npx prisma validate
APP_ORIGIN=https://haratna.vercel.app npm run build
```

`npm run build` runs `prisma generate` followed by `next build`. The explicit HTTPS `APP_ORIGIN` is required for production metadata when building outside Vercel. The Vercel production setting and VPS service config must use the same public origin. Do not place production `DATABASE_URL` or Gmail credentials in a root `.env`; local development uses `.env.development.local` and a development database.

## Hostinger API build and release

The API directory on the VPS is a release directory, not a Git checkout. The VPS uses Node `v22.17.0` at `/usr/local/bin/haratna-node`; npm is not installed globally. The custom Node path itself makes Turbopack fail with “webpack loader path ... is outside configured roots.” For each release:

1. Create a new directory under `/opt/haratna/releases/<short-sha>` and stream the tracked commit with `git archive <commit> | ssh toldio 'tar -xf - -C /opt/haratna/releases/<short-sha>'`. Do not copy `.env` files or `node_modules` from a workstation.
2. In that release only, install npm CLI `11.20.0` under `.tools/npm` and make a **copy** of `/usr/local/bin/haratna-node` at `.tools/bin/node`. A symlink still resolves to `/usr/local/bin/haratna-node` and triggers the Turbopack error.
3. Load `/etc/haratna/haratna.env` in the root SSH session without printing it. Run `npm ci` with the working directory set to the release directory, `PATH` beginning with `<release>/.tools/bin`, and an npm cache inside the release. Running `npm ci` from `/root` fails because it cannot find the release lockfile.
4. Build by invoking the release-local Node binary directly (do not use `npm run build` with the system wrapper):

   ```bash
   cd /opt/haratna/releases/<short-sha>
   ./.tools/bin/node node_modules/prisma/build/index.js generate
   ./.tools/bin/node node_modules/next/dist/bin/next build
   ```

   Preserve only the needed environment variables (`DATABASE_URL`, `APP_ORIGIN`, `PATH`, `NEXT_TELEMETRY_DISABLED=1`) when running as `haratna`. The release build should list the expected API routes, including `/api/me/street`.
5. Check `prisma migrate status`. Before applying a pending migration, create and verify a custom-format backup. The database URL contains Prisma's `schema` query, which `pg_dump` does not accept; strip the query for the dump command without printing the URL:

   ```bash
   pg_dump --format=custom --no-owner --no-acl --file="$BACKUP_FILE" "${DATABASE_URL%%\?*}"
   pg_restore --list "$BACKUP_FILE" >/dev/null
   ```

6. Apply only reviewed additive migrations with `prisma migrate deploy`, then run `prisma migrate status` again. Never run `prisma migrate dev` against the live database.
7. Stop `haratna.service`, move `/opt/haratna/app` into `/opt/haratna/backups/app-before-<sha>`, move the built release to `/opt/haratna/app`, and start the service. Keep the previous directory and database backup for rollback.
8. Verify `systemctl is-active haratna.service` and `curl -i http://127.0.0.1:3011/api/me/street`. An unauthenticated `401` is expected and proves the API route is live. If startup or the health check fails, move the failed app aside, restore the previous app directory and restart.

For Vercel, verify the linked target first with `vercel project inspect --non-interactive`. After merging the PR, use `vercel list --environment production --json -n 5` and confirm the `current` deployment is `READY` and matches the merge commit. Then check `/`, `/create`, `/en`, `/admin`, and `/en/admin` on `https://haratna.vercel.app`; expected statuses are `200`. The VPS API release must contain `/api/admin/session`, `/api/admin/credential/status`, `/api/admin/credential/otp`, `/api/admin/credential/complete`, and `/api/admin/metrics`; unauthenticated metrics must return `401`. Before migration, back up the production database and apply only the reviewed additive migration. To verify email delivery, request one activation OTP through the dashboard and let the owner confirm delivery in the configured Gmail inbox; never print or capture the OTP in logs.

### Current release record

- PR #3 merged as commit `267b1e4`; Vercel production deployment is `READY`.
- API release commit `23e4669` is active on the VPS.
- Migration `20261226120000_street_customization` is applied.
- Database backup: `/opt/haratna/backups/haratna-before-v2-23e4669.dump`.
- Previous app directory: `/opt/haratna/backups/app-before-v2-23e4669`.
- Gmail SMTP authentication was verified without sending a message. The owner will run the actual message test.
- PR #8 (admin email OTP) and PR #9 (Prisma advisory-lock scalar result) were merged. The `342e826` release is active on Vercel and the VPS.
- Migration `20261227120000_admin_email_otp` is applied. Database backup: `/opt/haratna/backups/haratna-before-admin-email-otp-afa8582.dump`; previous app: `/opt/haratna/backups/app-before-342e826`.
- Gmail SMTP accepted an activation OTP request after updating the server's Gmail app password from the private configuration. The owner still needs to confirm inbox delivery.

## Migration procedure

1. Back up the target database and verify the backup artifact exists before migration.
2. Review the Prisma SQL migration and the current application compatibility. Run it with `npm run db:deploy` against a disposable staging database first when available.
3. Run the staging smoke suite and inspect public DTOs, owner responses, cookies, cache headers, email delivery, rate limits, and logs.
4. For production, confirm the release commit, database target, backup and rollback path. Use `npm run db:deploy` or the release-local Prisma command; do not run `prisma migrate dev` against production.

## Backup, restore, and rollback

- The live PostgreSQL server runs on the Hostinger VPS. The current manual pre-V2 backup is a custom-format dump; a restore rehearsal and documented retention schedule remain outstanding.
- For a manual custom-format dump, run `pg_dump --format=custom --no-owner "$DATABASE_URL" --file="$BACKUP_FILE"` from a trusted operator environment. Keep the URI out of shell history and logs; encrypt and access-restrict the resulting file at rest.
- Rehearse restore into a newly provisioned empty staging database with `pg_restore --no-owner --dbname="$RESTORE_DATABASE_URL" "$BACKUP_FILE"`. Do not use `--clean` against an existing database. Verify row counts, owner access, public projection, locked state, and migrations after restore.
- Roll back application code to the prior build only when the schema remains backward compatible. Prisma migrations are treated as forward-only. If data or schema restoration is required, provision a replacement database and restore the verified snapshot there; switch traffic only after an owner-approved recovery decision. Never destructively roll back or overwrite a live database automatically.

## Ramadan unlock operation

The database has no default unlock timestamp, so messages remain locked while `ProductConfig.unlockAt` is null. Do not infer a Ramadan date from a calendar or lunar estimate.

After the owner confirms the exact UTC instant, set both `RAMADAN_UNLOCK_AT` and `CONFIRM_RAMADAN_UNLOCK_AT` to the same future ISO-8601 timestamp with milliseconds (for example, `2030-01-01T00:00:00.000Z`) and run `npm run db:configure-unlock` against the explicitly selected environment. The script rejects absent, mismatched, invalid, or non-future timestamps. It also refuses to alter the configuration after reveal has begun. Never run it against production until the target, timestamp, and release are explicitly approved.

## Email and public sharing

- Email recovery is optional. Production uses Gmail SMTP: `EMAIL_TRANSPORT=gmail`, `GMAIL_USER`, `GMAIL_APP_PASSWORD`, and matching `EMAIL_FROM` are stored only in `/etc/haratna/haratna.env`. `ADMIN_EMAIL` is the fixed admin login and OTP destination; it may differ from the SMTP sender. `GMAIL_APP_PASSWORD` is a server secret and must not appear in Git or logs.
- Public sharing uses `/s/{opaqueSlug}` in Arabic and `/en/s/{opaqueSlug}` in English. Localized generic Open Graph images and titles contain no message content or sender identity. Keep codes, tokens, messages, sender identities, and emails out of share URLs and previews. Public streets are `noindex` until an explicit owner privacy decision changes that policy.

### Bilingual SEO review gate (2026-12-26)

Earlier SEO checks covered canonical URLs, reciprocal alternates, localized Open Graph/Twitter images, utility page `noindex`, recovery cache/referrer headers, sitemap/robots responses, and invalid street slugs. The V2 production release subsequently passed lint, typecheck, 42 unit tests and production builds; the VPS API and Vercel frontend are deployed.

For the next public launch review, check mobile and desktop layouts and keyboard flows in a working browser, verify real email delivery and one-use recovery against a disposable staging database, and inspect WhatsApp/social previews on a reachable staging host. Next.js 16.5.3 currently emits an error-shell HTML document for a server-thrown dynamic-street 404; it has the correct status and `noindex`, but the root `<html>` lacks locale `lang`/`dir` until client rendering. Resolve or accept this limitation at the quality gate. Decide explicitly whether public streets may ever be indexed.

## Monitoring and abuse support

- Before launch, choose a monitoring destination and configure alerts for application 5xx rates, database availability/connection saturation, migration failures, email delivery failures, and sustained 429 spikes. Do not attach request bodies, emails, slugs, IDs, cookies, access codes, tokens, or message text to logs, traces, or alerts.
- The durable limiter currently uses PostgreSQL buckets; monitor write latency and row cleanup. `npm run db:cleanup` removes expired sessions, tokens, idempotency records, and rate-limit buckets. Schedule it only after the hosting/job mechanism is selected and approved.
- No abuse contact was supplied. Add a monitored support/report address and a response owner before launch; do not publish a placeholder as a working contact.
- No third-party analytics or error-monitoring provider is configured. Add one only after the privacy and consent decision is recorded.

## Go/no-go checklist

Remaining launch gates:

- No disposable staging database, monitoring destination, or backup restore rehearsal is configured. The live database name still contains “staging,” so do not mistake it for a test database.
- Privacy policy, terms, retention period, deletion/support process, and abuse contact have not been approved. The `/privacy` and `/terms` routes do not exist yet.
- No confirmed Ramadan unlock timestamp exists. Current behavior stays locked by default.
- Real Android Chrome/iOS Safari, 320/390 px layouts, low-network/low-power behavior, and Core Web Vitals/FPS remain unmeasured.
- Analytics is consent-gated; real event volume and metrics remain unverified.
- Gmail SMTP authentication succeeded, but the owner has not yet tested an actual message delivery.

These gates apply before broad public launch or a later production release. The current V2 deployment is already live; any change that affects these gates should be reviewed before expanding launch.
