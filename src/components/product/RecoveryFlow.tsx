"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { validateRecoveryEmail } from "@/lib/forms";
import { CopyButton } from "./CopyButton";
import { ProductShell } from "./SiteHeader";
import { localePath, translate } from "@/lib/i18n";
import { useLocale } from "@/lib/i18n/use-locale";
import { parseRecoveryLink } from "@/lib/i18n/recovery-link";

export function RecoveryFlow() {
  const locale = useLocale();
  const t = (ar: string, en: string) => translate(locale, ar, en);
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
      setError(t("مش قادرين نستقبل الطلب دلوقتي. جربي تاني بعد شوية.", "We couldn't take your request. Please try again soon."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ProductShell onLanguageSwitch={() => !email.trim() || sent || window.confirm(t("الإيميل اللي كتبتيه هيتشال لو غيرتي اللغة. تكملي؟", "Your entered email will be cleared if you switch languages. Continue?"))}>
      <div className="flow-heading recovery-heading">
        <Link className="back-link" href={localePath(locale, "/access")}>← {t("رجوع للدخول", "Back to access")}</Link>
        <span className="access-emblem" aria-hidden="true">✉</span>
        <h1>{sent ? t("خلي بالك من إيميلك", "Check your email") : t("نساعدك تلاقي كودك", "Let's help recover your code")}</h1>
        <p>{sent ? t("لو الإيميل مربوط بحارة مؤكدة، هتوصلك خطوات الاستعادة. نفس الرسالة بتظهر للجميع.", "If this email is linked to a verified street, recovery steps will arrive. Everyone sees this message.") : t("اكتبي الإيميل اللي ضفتيه لحارتك. لازم يكون اتأكد قبل كده.", "Enter the email you added to your street. It must have been verified.")}</p>
      </div>
      {!sent ? (
        <form className="flow-card recovery-form" onSubmit={submit} noValidate>
          <div className="demo-notice"><span aria-hidden="true">✦</span> {t("رابط الاستعادة مؤقت وبيُستخدم مرة واحدة.", "Recovery links expire and can be used only once.")}</div>
          <label className="form-field">
            <span>{t("الإيميل", "Email")}</span>
            <input type="email" inputMode="email" autoComplete="email" dir="ltr" value={email} onChange={(event) => { setEmail(event.target.value); setError(""); }} aria-invalid={Boolean(error)} aria-describedby={error ? "recover-error" : "recover-help"} placeholder="name@example.com" />
            {error ? <small className="field-error" id="recover-error" role="alert">{error}</small> : <small className="field-help" id="recover-help">{t("الإيميل لازم يكون اتأكد وقت إنشاء الحارة.", "Your email must have been verified when you created the street.")}</small>}
          </label>
          <button type="submit" className="primary-button flow-submit" disabled={submitting}>{submitting ? t("بنبعت الطلب…", "Sending request…") : t("ابعتلي رابط الاستعادة", "Send recovery link")} <span aria-hidden="true">←</span></button>
        </form>
      ) : (
        <section className="neutral-confirmation" role="status" aria-live="polite">
          <span className="success-mark" aria-hidden="true">✓</span>
          <strong>{t("لو الإيميل مربوط بحارة، هتوصلك رسالة.", "If this email is linked to a street, a message is on its way.")}</strong>
          <span>{t("مش بنأكد إذا كان فيه حارة مرتبطة بالإيميل ده.", "We don't confirm whether a street uses this email.")}</span>
        </section>
      )}
    </ProductShell>
  );
}

type VerificationResult = { verified?: boolean; recovered?: boolean; publicSlug?: string; ownerName?: string; accessCode?: string };

export function RecoveryVerification() {
  const locale = useLocale();
  const t = (ar: string, en: string) => translate(locale, ar, en);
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
      if (!response.ok || !payload.data) throw new Error(t("الرابط مش صالح أو انتهت مدته.", "This link is invalid or has expired."));
      setResult(payload.data);
      setLink({ token: null, purpose: null });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : t("الرابط مش صالح أو انتهت مدته.", "This link is invalid or has expired."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ProductShell onLanguageSwitch={() => {
      if (!link) return false;
      if (token && purpose && !result) { window.alert(t("أكدي الرابط الأول قبل تغيير اللغة.", "Confirm this link before switching languages.")); return false; }
      return !result?.accessCode || window.confirm(t("الكود الجديد مش هيظهر تاني لو غيرتي اللغة. احفظيه الأول. تكملي؟", "Your new code won't appear again after switching languages. Save it first. Continue?"));
    }}>
      <div className="flow-heading recovery-heading">
        <span className="access-emblem" aria-hidden="true">✦</span>
        <h1>{result?.recovered ? t("كودك الجديد جاهز", "Your new code is ready") : result?.verified ? t("الإيميل اتأكد", "Email verified") : t("تأكيد الرابط", "Confirm link")}</h1>
        <p>{result?.recovered ? <>{t("أهلًا يا", "Welcome,")} <bdi dir="auto">{result.ownerName}</bdi>{t("، احفظي الكود الجديد في مكان آمن.", ". Save your new code somewhere safe.")}</> : result?.verified ? t("بقى تقدري ترجعي كود الحارة من الإيميل ده.", "You can now recover your street code using this email.") : t("هنأكد الرابط بعد ضغطك على الزر.", "We'll confirm this link after you press the button.")}</p>
      </div>
      {result?.recovered && result.accessCode ? (
        <section className="success-card" aria-live="polite">
          <div className="share-panel private-code-panel">
            <div className="panel-label"><span className="panel-icon private-icon" aria-hidden="true">⌑</span><div><strong>{t("كود الدخول الجديد", "New access code")}</strong><small>{t("ما تبعتيهوش مع الرابط", "Don't send it with the link")}</small></div><span className="private-badge">{t("ليكي بس", "Only for you")}</span></div>
            <div className="private-code-row"><code dir="ltr">{result.accessCode}</code><CopyButton value={result.accessCode} label={t("انسخ الكود", "Copy code")} copiedLabel={t("الكود اتنسخ", "Code copied")} /></div>
            <p className="private-warning"><span aria-hidden="true">!</span> {t("الكود القديم اتلغى. احتفظي بالجديد.", "Your old code was cancelled. Save the new one.")}</p>
          </div>
          <Link className="primary-button" href={localePath(locale, "/my-street")}>{t("افتحي لوحة الحارة", "Open my dashboard")} <span aria-hidden="true">←</span></Link>
        </section>
      ) : result?.verified ? (
        <section className="neutral-confirmation" role="status"><span className="success-mark" aria-hidden="true">✓</span><strong>{t("الإيميل اتأكد.", "Email verified.")}</strong><Link className="primary-button" href={localePath(locale, "/access")}>{t("ادخلي بكود الحارة", "Enter with your code")}</Link></section>
      ) : (
        <section className="neutral-confirmation" aria-live="polite">
          {error ? <span className="field-error" role="alert">{error}</span> : <span>{!link ? t("بنقرأ الرابط…", "Reading link…") : token && purpose ? t("الرابط صالح للاستخدام مرة واحدة.", "This link can be used only once.") : t("الرابط مش موجود أو انتهت صلاحيته.", "The link is missing or has expired.")}</span>}
          {token && purpose && <button className="primary-button" type="button" disabled={submitting} onClick={redeem}>{submitting ? t("بنتأكد…", "Confirming…") : t("أكدّي الرابط", "Confirm link")} <span aria-hidden="true">←</span></button>}
          {link && !token && <Link className="secondary-link" href={localePath(locale, "/recover")}>{t("اطلبي رابطًا جديدًا", "Request a new link")}</Link>}
        </section>
      )}
    </ProductShell>
  );
}
