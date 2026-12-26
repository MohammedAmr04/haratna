"use client";

import { localePath } from "@/lib/i18n";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { normalizeAccessCode, normalizePublicSlug } from "@/lib/forms";
import { ProductShell } from "./SiteHeader";
import { useLocale, useTranslations } from "next-intl";

export function AccessFlow() {
  const locale = useLocale();
  const t = useTranslations("copy");
  const router = useRouter();
  const [streetLink, setStreetLink] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    const publicSlug = normalizePublicSlug(streetLink);
    if (!publicSlug) {
      setError(t("access-invalid-details"));
      setSubmitting(false);
      return;
    }
    try {
      const response = await fetch("/api/auth/access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ publicSlug, accessCode: normalizeAccessCode(code) }),
      });
      if (!response.ok) throw new Error(t("that-code-didn-t-work-check-it-and-try-73ef9b"));
      router.push(localePath(locale, "/my-street"));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : t("we-can-t-open-your-street-right-now-3b4609"));
      setSubmitting(false);
    }
  };

  return (
    <ProductShell onLanguageSwitch={() => (!streetLink.trim() && !code.trim()) || window.confirm(t("your-entered-code-will-be-cleared-if-y-0c3328"))}>
      <div className="flow-heading access-heading">
        <Link className="back-link" href={localePath(locale, "/")}>← {t("back-to-home-34ac37")}</Link>
        <span className="access-emblem" aria-hidden="true">⌑</span>
        <h1>{t("miss-your-street-1fe4b9")}</h1>
        <p>{t("enter-your-private-street-code-to-retu-ea626b")}</p>
      </div>
      <form className="flow-card access-form" onSubmit={submit} noValidate>
        <div className="demo-notice"><span aria-hidden="true">✦</span> {t("your-access-code-is-secret-and-checked-28ddc5")}</div>
        <label className="form-field">
          <span>{t("street-link-label")}</span>
          <input dir="ltr" autoComplete="url" inputMode="url" value={streetLink} onChange={(event) => { setStreetLink(event.target.value); setError(""); }} aria-invalid={Boolean(error)} aria-describedby="street-link-help" placeholder={t("street-link-placeholder")} />
          <small className="field-help" id="street-link-help">{t("street-link-help")}</small>
        </label>
        <label className="form-field">
          <span>{t("owner-access-code-label")}</span>
          <input className="access-code-input" dir="ltr" autoComplete="one-time-code" autoCapitalize="characters" value={code} onChange={(event) => { setCode(event.target.value); setError(""); }} aria-invalid={Boolean(error)} aria-describedby={error ? "access-error" : "access-code-help"} placeholder={t("owner-access-code-placeholder")} />
          {error ? <small className="field-error" id="access-error" role="alert">{error}</small> : <small className="field-help" id="access-code-help">{t("owner-access-code-help")}</small>}
        </label>
        <button type="submit" className="primary-button flow-submit" disabled={submitting}>{submitting ? t("opening-your-street-96549b") : t("enter-your-street-c5ece3")} <span aria-hidden="true">←</span></button>
        <Link className="recovery-link" href={localePath(locale, "/recover")}>{t("forgot-your-code-recover-it-by-email-07d609")}</Link>
      </form>
    </ProductShell>
  );
}
