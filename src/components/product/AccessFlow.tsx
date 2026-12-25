"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { normalizeAccessCode } from "@/lib/forms";
import { ProductShell } from "./SiteHeader";
import { localePath, translate } from "@/lib/i18n";
import { useLocale } from "@/lib/i18n/use-locale";

export function AccessFlow() {
  const locale = useLocale();
  const t = (ar: string, en: string) => translate(locale, ar, en);
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const response = await fetch("/api/auth/access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accessCode: normalizeAccessCode(code) }),
      });
      if (!response.ok) throw new Error(t("الكود مش مظبوط. راجعيه وجربي تاني.", "That code didn't work. Check it and try again."));
      router.push(localePath(locale, "/my-street"));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : t("مش قادرين نفتح الحارة دلوقتي.", "We can't open your street right now."));
      setSubmitting(false);
    }
  };

  return (
    <ProductShell onLanguageSwitch={() => !code.trim() || window.confirm(t("الكود اللي كتبتيه هيتشال لو غيرتي اللغة. تكملي؟", "Your entered code will be cleared if you switch languages. Continue?"))}>
      <div className="flow-heading access-heading">
        <Link className="back-link" href={localePath(locale, "/")}>← {t("رجوع للرئيسية", "Back to home")}</Link>
        <span className="access-emblem" aria-hidden="true">⌑</span>
        <h1>{t("حارتك وحشتك؟", "Miss your street?")}</h1>
        <p>{t("اكتبي كود الحارة الخاص بيكي عشان تدخلي.", "Enter your private street code to return.")}</p>
      </div>
      <form className="flow-card access-form" onSubmit={submit} noValidate>
        <div className="demo-notice"><span aria-hidden="true">✦</span> {t("كود الدخول سري وبيتحقق منه على الخادم.", "Your access code is secret and checked securely.")}</div>
        <label className="form-field">
          <span>{t("كود الحارة", "Street code")}</span>
          <input className="access-code-input" dir="ltr" autoComplete="one-time-code" autoCapitalize="characters" value={code} onChange={(event) => { setCode(event.target.value); setError(""); }} aria-invalid={Boolean(error)} aria-describedby={error ? "access-error" : "access-help"} placeholder={t("اكتب الكود الخاص", "Enter your private code")} />
          {error ? <small className="field-error" id="access-error" role="alert">{error}</small> : <small className="field-help" id="access-help">{t("الكود خاص بيكي، ما تشاركيهوش.", "Keep your code to yourself.")}</small>}
        </label>
        <button type="submit" className="primary-button flow-submit" disabled={submitting}>{submitting ? t("بنفتح حارتك…", "Opening your street…") : t("ادخلي حارتك", "Enter your street")} <span aria-hidden="true">←</span></button>
        <Link className="recovery-link" href={localePath(locale, "/recover")}>{t("نسيتي الكود؟ استرجعيه بالإيميل", "Forgot your code? Recover it by email")}</Link>
      </form>
    </ProductShell>
  );
}
