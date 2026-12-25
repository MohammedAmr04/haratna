"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { validateStreetCreation } from "@/lib/forms";
import { track } from "@/lib/analytics";
import { usePublicUrl } from "./usePublicUrl";
import { CopyButton, SharePublicLink } from "./CopyButton";
import { ProductShell } from "./SiteHeader";
import { localePath, translate } from "@/lib/i18n";
import { useLocale } from "@/lib/i18n/use-locale";

export function CreateStreetFlow() {
  const locale = useLocale();
  const t = (ar: string, en: string) => translate(locale, ar, en);
  const [ownerName, setOwnerName] = useState("");
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<{ ownerName?: string; email?: string }>({});
  const [createdStreet, setCreatedStreet] = useState<{
    publicSlug: string;
    ownerName: string;
    accessCode: string;
    emailVerificationPending: boolean;
    emailDeliveryFailed: boolean;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const idempotencyKey = useRef<string | null>(null);
  const startTracked = useRef(false);
  const publicUrl = usePublicUrl(localePath(locale, createdStreet ? `/s/${createdStreet.publicSlug}` : "/"));

  useEffect(() => {
    if (startTracked.current) return;
    startTracked.current = true;
    track({ name: "create_street_started", properties: { entry_source: "landing" } });
  }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = validateStreetCreation({ ownerName, email }, locale);
    if (!result.valid) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    setSubmitError("");
    setSubmitting(true);
    idempotencyKey.current ??= crypto.randomUUID();
    try {
      const response = await fetch("/api/streets", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": idempotencyKey.current, "Accept-Language": locale },
        body: JSON.stringify(result.value),
      });
      const payload = await response.json() as { data?: typeof createdStreet };
      if (!response.ok || !payload.data) throw new Error(t("مش قادرين نجهز الحارة دلوقتي.", "We couldn't create your street right now."));
      setOwnerName(payload.data.ownerName);
      setCreatedStreet(payload.data);
      track({ name: "street_created", properties: {} });
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : t("مش قادرين نجهز الحارة دلوقتي. جربي تاني بعد شوية.", "We couldn't create your street. Please try again soon."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ProductShell onLanguageSwitch={() => !createdStreet && !ownerName.trim() && !email.trim() || window.confirm(createdStreet ? t("الكود مش هيظهر تاني لو غيرتي اللغة. احفظيه الأول. تكملي؟", "Your code won't appear again after switching languages. Save it first. Continue?") : t("البيانات اللي كتبتيها هتضيع لو غيرتي اللغة. تكملي؟", "Your unsaved form entries will be lost if you switch languages. Continue?"))}>
      <div className="flow-heading">
        <Link className="back-link" href={localePath(locale, "/")}>← {t("رجوع للحارة", "Back to the street")}</Link>
        <p className="eyebrow"><span /> {t("حارتك تبدأ من هنا", "Your street starts here")} <span /></p>
        <h1>{createdStreet ? t("حارتك بقت جاهزة", "Your street is ready") : t("يلا ننوّر حارتك", "Let's light up your street")}</h1>
        <p data-clarity-mask={createdStreet ? "true" : undefined}>{createdStreet ? <>{t("مبروك يا", "Congratulations,")} <bdi dir="auto">{ownerName}</bdi>{t("، دي مفاتيح حارتك.", ". Here are the keys to your street.")}</> : t("اكتب اسمك، وحارتك تبقى جاهزة تشاركها مع حبايبك.", "Enter your name, then share your Ramadan street with friends and family.")}</p>
      </div>

      {!createdStreet ? (
        <form className="flow-card create-form" onSubmit={submit} noValidate>
          <div className="demo-notice"><span aria-hidden="true">✦</span> {t("بياناتك الخاصة بتفضل عندك؛ الرابط عام وكود الدخول سري.", "Your private details stay private. The street link is public; your access code is secret.")}</div>
          <label className="form-field">
            <span>{t("اسمك اللي هيظهر في الحارة", "Name shown on your street")} <b aria-hidden="true">*</b></span>
            <input data-clarity-mask="true" autoComplete="name" maxLength={60} value={ownerName} onChange={(event) => setOwnerName(event.target.value)} aria-invalid={Boolean(errors.ownerName)} aria-describedby={errors.ownerName ? "owner-name-error" : undefined} placeholder={t("مثال: أمينة", "Example: Amina")} dir="auto" />
            {errors.ownerName && <small className="field-error" id="owner-name-error" role="alert">{errors.ownerName}</small>}
          </label>
          <label className="form-field">
            <span>{t("إيميل للاستعادة", "Recovery email")} <small>{t("(اختياري)", "(optional)")}</small></span>
            <input data-clarity-mask="true" type="email" inputMode="email" autoComplete="email" dir="ltr" value={email} onChange={(event) => setEmail(event.target.value)} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? "email-error" : "email-help"} placeholder="name@example.com" />
            {errors.email ? <small className="field-error" id="email-error" role="alert">{errors.email}</small> : <small className="field-help" id="email-help">{t("لو نسيتي الكود، تقدري ترجعيه من الإيميل.", "If you lose your code, you can recover it by email.")}</small>}
          </label>
          {submitError && <p className="field-error" role="alert">{submitError}</p>}
          <button className="primary-button flow-submit" type="submit" disabled={submitting}>{submitting ? t("بنجهز الحارة…", "Creating your street…") : t("اعمل حارتي", "Create my street")} <span aria-hidden="true">←</span></button>
          <p className="form-footnote">{t("من غير حساب، ومن غير كلمة سر.", "No account or password needed.")}</p>
        </form>
      ) : (
        <section className="success-card" aria-live="polite">
          <span className="success-mark" aria-hidden="true">✓</span>
          <h2>{t("حارتك مستنياكي", "Your street awaits")}</h2>
          <p className="success-copy">{t("الرابط للمشاركة مع أصحابك، والكود ليكي لوحدك.", "Share the link with friends. Keep the code to yourself.")}</p>

          {createdStreet.emailVerificationPending && <p className="demo-notice" role="status">{createdStreet.emailDeliveryFailed ? t("اتعملت حارتك، بس رسالة تأكيد الإيميل ما اتبعتتش. تقدري تطلبيها من لوحة الحارة.", "Your street is ready, but the verification email couldn't be sent. Request it from your dashboard.") : t("بعتنالك رسالة لتأكيد إيميل الاستعادة.", "We sent an email to verify your recovery address.")}</p>}

          <div className="share-panel public-share-panel" data-clarity-mask="true">
            <div className="panel-label"><span className="panel-icon" aria-hidden="true">↗</span><div><strong>{t("رابط حارتك", "Your street link")}</strong><small>{t("ده اللي تبعتيه لأصحابك", "Send this to friends")}</small></div><span className="public-badge">{t("للمشاركة", "Shareable")}</span></div>
            <div className="copy-row"><input readOnly aria-label={t("رابط الحارة العام", "Public street link")} value={publicUrl} dir="ltr" /><CopyButton value={publicUrl} label={t("انسخ الرابط", "Copy link")} /></div>
            <SharePublicLink url={publicUrl} surface="created_street" />
          </div>

          <div className="share-panel private-code-panel" data-clarity-mask="true">
            <div className="panel-label"><span className="panel-icon private-icon" aria-hidden="true">⌑</span><div><strong>{t("كود الدخول الخاص", "Private access code")}</strong><small>{t("ما تبعتيهوش مع الرابط", "Do not send it with the link")}</small></div><span className="private-badge">{t("ليكي بس", "Only for you")}</span></div>
            <div className="private-code-row"><code dir="ltr">{createdStreet.accessCode}</code><CopyButton value={createdStreet.accessCode} label={t("انسخ الكود", "Copy code")} copiedLabel={t("الكود اتنسخ", "Code copied")} /></div>
            <p className="private-warning"><span aria-hidden="true">!</span> {t("احتفظي بالكود، متشاركهوش مع حد.", "Save your code and never share it.")}</p>
            <small className="demo-code-note">{t("الكود ده مش هيتعرض تاني. احتفظي بيه في مكان آمن.", "This code won't be shown again. Keep it somewhere safe.")}</small>
          </div>

          <div className="success-actions" data-clarity-mask="true"><Link className="primary-button" href={localePath(locale, `/s/${createdStreet.publicSlug}`)}>{t("افتح الحارة", "Open street")} <span aria-hidden="true">←</span></Link><Link className="secondary-link" href={localePath(locale, "/my-street")}>{t("افتحي لوحة الحارة", "Open my dashboard")}</Link></div>
        </section>
      )}
    </ProductShell>
  );
}
