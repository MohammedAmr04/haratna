"use client";

import { localePath } from "@/lib/i18n";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { validateRecoveryEmail } from "@/lib/forms";
import { CopyButton } from "./CopyButton";
import { ProductShell } from "./SiteHeader";
import { useLocale, useTranslations } from "next-intl";
import { parseRecoveryLink } from "@/lib/i18n/recovery-link";

export function RecoveryFlow() {
  const locale = useLocale();
  const t = useTranslations("copy");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = validateRecoveryEmail(email, locale);
    if (!result.valid) {
      setError(result.error);
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const response = await fetch("/api/auth/recover", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID(), "Accept-Language": locale },
        body: JSON.stringify({ email: result.email }),
      });
      if (!response.ok) throw new Error("Recovery request failed");
      setSent(true);
    } catch {
      setError(t("we-couldn-t-take-your-request-please-t-ab37b1"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ProductShell onLanguageSwitch={() => !email.trim() || sent || window.confirm(t("your-entered-email-will-be-cleared-if--8d4466"))}>
      <div className="flow-heading recovery-heading">
        <Link className="back-link" href={localePath(locale, "/access")}>← {t("back-to-access-8c89e5")}</Link>
        <span className="access-emblem" aria-hidden="true">✉</span>
        <h1>{sent ? t("check-your-email-fab9f4") : t("let-s-help-recover-your-code-fb4561")}</h1>
        <p>{sent ? t("if-this-email-is-linked-to-a-verified--09a856") : t("enter-the-email-you-added-to-your-stre-f50429")}</p>
      </div>
      {!sent ? (
        <form className="flow-card recovery-form" onSubmit={submit} noValidate>
          <div className="demo-notice"><span aria-hidden="true">✦</span> {t("recovery-links-expire-and-can-be-used--4aed5c")}</div>
          <label className="form-field">
            <span>{t("email-84add5")}</span>
            <input type="email" inputMode="email" autoComplete="email" dir="ltr" value={email} onChange={(event) => { setEmail(event.target.value); setError(""); }} aria-invalid={Boolean(error)} aria-describedby={error ? "recover-error" : "recover-help"} placeholder="name@example.com" />
            {error ? <small className="field-error" id="recover-error" role="alert">{error}</small> : <small className="field-help" id="recover-help">{t("your-email-must-have-been-verified-whe-74138b")}</small>}
          </label>
          <button type="submit" className="primary-button flow-submit" disabled={submitting}>{submitting ? t("sending-request-921565") : t("send-recovery-link-f658f3")} <span aria-hidden="true">←</span></button>
        </form>
      ) : (
        <section className="neutral-confirmation" role="status" aria-live="polite">
          <span className="success-mark" aria-hidden="true">✓</span>
          <strong>{t("if-this-email-is-linked-to-a-street-a--7ca7ae")}</strong>
          <span>{t("we-don-t-confirm-whether-a-street-uses-6bfe37")}</span>
        </section>
      )}
    </ProductShell>
  );
}

type VerificationResult = { verified?: boolean; recovered?: boolean; publicSlug?: string; ownerName?: string; accessCode?: string };

export function RecoveryVerification() {
  const locale = useLocale();
  const t = useTranslations("copy");
  const [link, setLink] = useState<{ token: string | null; purpose: "verify" | "recover" | null } | null>(null);
  const parsedLinkRef = useRef<{ token: string | null; purpose: "verify" | "recover" | null } | null>(null);
  const token = link?.token ?? null;
  const purpose = link?.purpose ?? null;
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    parsedLinkRef.current ??= parseRecoveryLink(window.location.hash || window.location.search);
    const timer = window.setTimeout(() => setLink(parsedLinkRef.current), 0);
    window.history.replaceState(null, "", localePath(locale, "/recover/verify"));
    return () => window.clearTimeout(timer);
  }, [locale]);

  const redeem = async () => {
    if (!token || !purpose) return;
    setError("");
    setSubmitting(true);
    try {
      const response = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, purpose }),
      });
      const payload = await response.json() as { data?: VerificationResult };
      if (!response.ok || !payload.data) throw new Error(t("this-link-is-invalid-or-has-expired-c5af55"));
      setResult(payload.data);
      setLink({ token: null, purpose: null });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : t("this-link-is-invalid-or-has-expired-c5af55"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ProductShell onLanguageSwitch={() => {
      if (!link) return false;
      if (token && purpose && !result) { window.alert(t("confirm-this-link-before-switching-lan-b6d1ab")); return false; }
      return !result?.accessCode || window.confirm(t("your-new-code-won-t-appear-again-after-0136a5"));
    }}>
      <div className="flow-heading recovery-heading">
        <span className="access-emblem" aria-hidden="true">✦</span>
        <h1>{result?.recovered ? t("your-new-code-is-ready-d13e50") : result?.verified ? t("email-verified-82f47c") : t("confirm-link-2cbe04")}</h1>
        <p>{result?.recovered ? <>{t("welcome-240b82")} <bdi dir="auto">{result.ownerName}</bdi>{t("save-your-new-code-somewhere-safe-444206")}</> : result?.verified ? t("you-can-now-recover-your-street-code-u-5dcc76") : t("we-ll-confirm-this-link-after-you-pres-37e721")}</p>
      </div>
      {result?.recovered && result.accessCode ? (
        <section className="success-card" aria-live="polite">
          <div className="share-panel private-code-panel">
            <div className="panel-label"><span className="panel-icon private-icon" aria-hidden="true">⌑</span><div><strong>{t("new-access-code-ff04ca")}</strong><small>{t("don-t-send-it-with-the-link-47d7f7")}</small></div><span className="private-badge">{t("only-for-you-33c822")}</span></div>
            <div className="private-code-row"><code dir="ltr">{result.accessCode}</code><CopyButton value={result.accessCode} label={t("copy-code-6c1069")} copiedLabel={t("code-copied-1cca33")} /></div>
            <p className="private-warning"><span aria-hidden="true">!</span> {t("your-old-code-was-cancelled-save-the-n-93cf57")}</p>
          </div>
          <Link className="primary-button" href={localePath(locale, "/my-street")}>{t("open-my-dashboard-ff0ba1")} <span aria-hidden="true">←</span></Link>
        </section>
      ) : result?.verified ? (
        <section className="neutral-confirmation" role="status"><span className="success-mark" aria-hidden="true">✓</span><strong>{t("email-verified-907518")}</strong><Link className="primary-button" href={localePath(locale, "/access")}>{t("enter-with-your-code-6f38b2")}</Link></section>
      ) : (
        <section className="neutral-confirmation" aria-live="polite">
          {error ? <span className="field-error" role="alert">{error}</span> : <span>{!link ? t("reading-link-8fa1b8") : token && purpose ? t("this-link-can-be-used-only-once-239818") : t("the-link-is-missing-or-has-expired-4406df")}</span>}
          {token && purpose && <button className="primary-button" type="button" disabled={submitting} onClick={redeem}>{submitting ? t("confirming-0c2708") : t("confirm-link-2cbe04")} <span aria-hidden="true">←</span></button>}
          {link && !token && <Link className="secondary-link" href={localePath(locale, "/recover")}>{t("request-a-new-link-5590df")}</Link>}
        </section>
      )}
    </ProductShell>
  );
}
