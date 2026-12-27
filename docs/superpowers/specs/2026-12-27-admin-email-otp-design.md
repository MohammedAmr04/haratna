# Admin email activation and recovery

## Approved behavior
- Haratna has one admin identity. Its email address is the server-configured `ADMIN_EMAIL`; clients cannot choose or change the login or OTP delivery address. The existing `GMAIL_USER` remains the SMTP sender account.
- First activation sends a short-lived one-use numeric OTP to that address. The admin chooses a password after proving inbox access.
- Later sign-in uses the configured email and password. A password reset sends another OTP to the same address and only then replaces the password.
- Store only a salted password digest and an HMAC digest of each OTP. OTPs expire after 10 minutes, allow at most five guesses, and are invalidated after use or failed delivery.
- Login, OTP requests, and OTP guesses use the existing durable rate limiter. Generic responses avoid revealing whether an admin account has activated.
- Admin cookies stay short-lived, HttpOnly, SameSite=Strict, Secure in production, and use a key derived from the existing server-side session pepper. Keep analytics access server-authorized.
- Reuse the existing Gmail transport and app password. Never use the Gmail password or app password as the dashboard login credential.

## Data and API
- Add an `AdminAccount` singleton containing a salted password digest.
- Add one `AdminOtp` row per purpose (`activation`, `reset`), with digest, expiry, attempt count, and consumption timestamp. No email address, OTP, or password is stored in plaintext.
- `GET /api/admin/credential/status` returns only `{ activated }`.
- `POST /api/admin/credential/otp` accepts `{ purpose }` and always gives a neutral acknowledgement when the request is syntactically valid.
- `POST /api/admin/credential/complete` accepts `{ purpose, code, password }`, consumes a valid OTP atomically, and activates or updates the singleton account.
- `POST /api/admin/session` accepts `{ email, password }`; owner sessions never authorize admin routes.

## Interface
Arabic and English `/admin` flows show first activation, sign-in, and forgot-password states. Email copy is plain text, localized, and contains only the OTP and expiry. No OTP or password enters URLs, logs, analytics, or public responses.
