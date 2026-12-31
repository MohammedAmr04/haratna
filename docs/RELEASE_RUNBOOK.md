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

**Read this section before every production deploy.** The API directory on the VPS is a release directory, not a Git checkout. The VPS uses Node `v22.17.0` at `/usr/local/bin/haratna-node`; npm is not installed globally. The SSH host is `root@72.60.91.70`, using `/home/brazilyy/.ssh/id_ed25519_tolido_hostinger`. The SSH config alias `toldio` does not exist; use the explicit host and identity below. Never copy `.env` files or `node_modules` from a workstation.

### 1. Confirm and package the merged commit

Run from the repository containing the fetched `origin/main` branch. Pin the exact merged commit once, then derive the release directory name from it:

```bash
git fetch origin main
COMMIT=$(git rev-parse origin/main)
git show --no-patch --oneline "$COMMIT"
REL=${COMMIT:0:7}
git archive "$COMMIT" | ssh -i /home/brazilyy/.ssh/id_ed25519_tolido_hostinger -o BatchMode=yes root@72.60.91.70 \
  "mkdir -p /opt/haratna/releases/$REL && tar -xf - -C /opt/haratna/releases/$REL"
```

Do not deploy a feature branch or an unmerged commit. Check that the SHA displayed by `git log` is the PR merge commit before continuing.

### 2. Prepare the isolated release toolchain

Run over SSH. Use a new release directory for each SHA:

```bash
ssh -i /home/brazilyy/.ssh/id_ed25519_tolido_hostinger -o BatchMode=yes root@72.60.91.70
# Replace this example with the SHA printed in step 1 for this release.
REL=218e345
cd /opt/haratna/releases/$REL
mkdir -p .tools/npm .tools/bin .npm-cache
curl -fsSL https://registry.npmjs.org/npm/-/npm-11.20.0.tgz | tar -xz -C .tools/npm --strip-components=1
cp /usr/local/bin/haratna-node .tools/bin/node
chown -R haratna:haratna /opt/haratna/releases/$REL
```

The copy at `.tools/bin/node` is required. Do not replace it with a symlink: Turbopack resolves the custom system Node path and fails with a loader path outside its configured roots.

### 3. Install dependencies and build

In the same root SSH session, load the production environment without printing it, then run npm and the build as `haratna` from the release directory. Do not run Prisma or Next.js through the system Node wrapper.

```bash
set -a
. /etc/haratna/haratna.env
set +a
# Replace this example with the SHA printed in step 1 for this release.
REL=218e345
cd /opt/haratna/releases/$REL
REL_DIR=/opt/haratna/releases/$REL
sudo -u haratna env DATABASE_URL="$DATABASE_URL" APP_ORIGIN="$APP_ORIGIN" \
  PATH="$REL_DIR/.tools/bin:/usr/bin:/bin" \
  NPM_CONFIG_CACHE="$REL_DIR/.npm-cache" NEXT_TELEMETRY_DISABLED=1 \
  "$REL_DIR/.tools/bin/node" "$REL_DIR/.tools/npm/bin/npm-cli.js" ci
sudo -u haratna env DATABASE_URL="$DATABASE_URL" APP_ORIGIN="$APP_ORIGIN" \
  PATH="$REL_DIR/.tools/bin:/usr/bin:/bin" NEXT_TELEMETRY_DISABLED=1 \
  "$REL_DIR/.tools/bin/node" node_modules/prisma/build/index.js generate
sudo -u haratna env DATABASE_URL="$DATABASE_URL" APP_ORIGIN="$APP_ORIGIN" \
  PATH="$REL_DIR/.tools/bin:/usr/bin:/bin" NEXT_TELEMETRY_DISABLED=1 \
  "$REL_DIR/.tools/bin/node" node_modules/next/dist/bin/next build
```

The build must complete and list the expected API routes, including `/api/me/street` and all `/api/admin/*` routes, before deployment.

### 4. Back up and apply database migrations

Check migration status and review exactly which migration is pending. Prisma exits nonzero when a migration is pending, so read its output before deciding whether to continue. If there is no migration, skip the backup and migration commands. Never run `prisma migrate dev` on production.

```bash
sudo -u haratna env DATABASE_URL="$DATABASE_URL" APP_ORIGIN="$APP_ORIGIN" \
  PATH="$REL_DIR/.tools/bin:/usr/bin:/bin" NEXT_TELEMETRY_DISABLED=1 \
  "$REL_DIR/.tools/bin/node" node_modules/prisma/build/index.js migrate status
```

For each pending migration, create a unique custom-format backup before applying it. Keep the URL private; remove Prisma's query string only for `pg_dump` because PostgreSQL's dump tool does not accept that query:

```bash
BACKUP_FILE="/opt/haratna/backups/haratna-before-${REL}.dump"
pg_dump --format=custom --no-owner --no-acl --file="$BACKUP_FILE" "${DATABASE_URL%%\?*}"
pg_restore --list "$BACKUP_FILE" >/dev/null
chmod 600 "$BACKUP_FILE"
```

Apply only reviewed additive migrations, then confirm the database is up to date:

```bash
sudo -u haratna env DATABASE_URL="$DATABASE_URL" APP_ORIGIN="$APP_ORIGIN" \
  PATH="$REL_DIR/.tools/bin:/usr/bin:/bin" NEXT_TELEMETRY_DISABLED=1 \
  "$REL_DIR/.tools/bin/node" node_modules/prisma/build/index.js migrate deploy
sudo -u haratna env DATABASE_URL="$DATABASE_URL" APP_ORIGIN="$APP_ORIGIN" \
  PATH="$REL_DIR/.tools/bin:/usr/bin:/bin" NEXT_TELEMETRY_DISABLED=1 \
  "$REL_DIR/.tools/bin/node" node_modules/prisma/build/index.js migrate status
```

### 5. Switch the API release and verify it

Keep the old app directory for rollback. Set `REL` to the release SHA in this SSH session:

```bash
REL=218e345
systemctl stop haratna.service
mv /opt/haratna/app /opt/haratna/backups/app-before-$REL
mv /opt/haratna/releases/$REL /opt/haratna/app
systemctl start haratna.service
systemctl is-active haratna.service
```

Wait for Next.js to finish starting, then check the unauthenticated endpoint. A `401` is expected and confirms that the route is live:

```bash
curl -i http://127.0.0.1:3011/api/me/street
```

Also check that `GET /api/admin/credential/status` returns `200`, and that unauthenticated `GET /api/admin/metrics` returns `401`:

```bash
curl -sS -o /dev/null -w 'credential status: %{http_code}\n' http://127.0.0.1:3011/api/admin/credential/status
curl -sS -o /dev/null -w 'admin metrics: %{http_code}\n' http://127.0.0.1:3011/api/admin/metrics
```

If the service does not start or health checks fail, roll back the app directory immediately:

```bash
REL=218e345
systemctl stop haratna.service
mv /opt/haratna/app /opt/haratna/backups/app-failed-$REL
mv /opt/haratna/backups/app-before-$REL /opt/haratna/app
systemctl start haratna.service
systemctl is-active haratna.service
```

The database backup is for recovery only. Never restore or overwrite production automatically. App rollback is safe for an additive migration only when the previous app remains schema-compatible.

### 6. Verify Vercel and the public site

Use the linked repository checkout for Vercel commands; isolated Git worktrees may not contain `.vercel` project linkage. Vercel deploys automatically from GitHub `main` after PR merge. Do not run an extra manual deployment unless the normal Git deployment failed and the owner approved recovery.

```bash
vercel project inspect --non-interactive
vercel list --environment production --json -n 5
for path in / /create /en /admin /en/admin; do
  printf '%s ' "$path"
  curl -sS -o /dev/null -w '%{http_code}\n' "https://haratna.vercel.app$path"
done
```

Confirm the current production deployment is `READY` and its Git SHA matches the merged commit. Then check `/`, `/create`, `/en`, `/admin`, and `/en/admin` on `https://haratna.vercel.app`; each should return `200`. The `/api/*` rewrite reaches the VPS, so verify API health only after the VPS release is active. To test email transport, ask the owner to request one OTP from the dashboard and confirm receipt in Gmail. Never print, capture or ask the owner to paste an OTP or password.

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
- PR #13 set the admin password minimum to eight characters. PR #14 fixed the digest column length.
- Current release commit `218e345` is active on Vercel and the VPS. Migration `20261227141000_admin_password_digest_length` is applied. Backup: `/opt/haratna/backups/haratna-before-admin-password-digest-0f7a715.dump`; previous app: `/opt/haratna/backups/app-before-218e345`.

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

The database has no default unlock timestamp, so messages remain locked while `ProductConfig.unlockAt` is null. The authenticated admin dashboard is the normal scheduling path: choose a future Cairo calendar day; the server stores midnight Africa/Cairo as UTC and refuses changes after messages open. Do not infer or schedule a Ramadan date without the owner's chosen day.

For a controlled manual configuration, `RAMADAN_UNLOCK_AT` and `CONFIRM_RAMADAN_UNLOCK_AT` remain supported by `npm run db:configure-unlock`; set both to the same future ISO-8601 UTC timestamp. The script rejects absent, mismatched, invalid, or non-future timestamps and refuses to alter configuration after reveal begins. Never run it against production until the target and exact timestamp are explicitly approved.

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
