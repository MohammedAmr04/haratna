"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { validateStreetCreation } from "@/lib/forms";
import { track } from "@/lib/analytics";
import { usePublicUrl } from "./usePublicUrl";
import { CopyButton, SharePublicLink } from "./CopyButton";
import { ProductShell } from "./SiteHeader";

export function CreateStreetFlow() {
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
  const publicUrl = usePublicUrl(createdStreet ? `/s/${createdStreet.publicSlug}` : "/");

  useEffect(() => {
    if (startTracked.current) return;
    startTracked.current = true;
    track({ name: "create_street_started", properties: { entry_source: "landing" } });
  }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = validateStreetCreation({ ownerName, email });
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
        headers: { "Content-Type": "application/json", "Idempotency-Key": idempotencyKey.current },
        body: JSON.stringify(result.value),
      });
      const payload = await response.json() as { data?: typeof createdStreet; error?: { message?: string } };
      if (!response.ok || !payload.data) throw new Error(payload.error?.message ?? "مش قادرين نجهز الحارة دلوقتي.");
      setOwnerName(payload.data.ownerName);
      setCreatedStreet(payload.data);
      track({ name: "street_created", properties: {} });
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "تعذر تجهيز الحارة الآن. أعد المحاولة بعد قليل.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ProductShell>
      <div className="flow-heading">
        <Link className="back-link" href="/">← رجوع للحارة</Link>
        <p className="eyebrow"><span /> حارتك تبدأ من هنا <span /></p>
        <h1>{createdStreet ? "حارتك بقت جاهزة" : "يلا ننوّر حارتك"}</h1>
        <p data-clarity-mask={createdStreet ? "true" : undefined}>{createdStreet ? `مبروك يا ${ownerName}، دي مفاتيح حارتك.` : "اكتب اسمك، وحارتك تبقى جاهزة تشاركها مع حبايبك."}</p>
      </div>

      {!createdStreet ? (
        <form className="flow-card create-form" onSubmit={submit} noValidate>
          <div className="demo-notice"><span aria-hidden="true">✦</span> بياناتك الخاصة بتفضل عندك؛ الرابط عام وكود الدخول سري.</div>
          <label className="form-field">
            <span>اسمك اللي هيظهر في الحارة <b aria-hidden="true">*</b></span>
            <input data-clarity-mask="true" autoComplete="name" maxLength={60} value={ownerName} onChange={(event) => setOwnerName(event.target.value)} aria-invalid={Boolean(errors.ownerName)} aria-describedby={errors.ownerName ? "owner-name-error" : undefined} placeholder="مثال: أمينة" />
            {errors.ownerName && <small className="field-error" id="owner-name-error" role="alert">{errors.ownerName}</small>}
          </label>
          <label className="form-field">
            <span>إيميل للاستعادة <small>(اختياري)</small></span>
            <input data-clarity-mask="true" type="email" inputMode="email" autoComplete="email" dir="ltr" value={email} onChange={(event) => setEmail(event.target.value)} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? "email-error" : "email-help"} placeholder="name@example.com" />
            {errors.email ? <small className="field-error" id="email-error" role="alert">{errors.email}</small> : <small className="field-help" id="email-help">في حالة فقدان الكود، الاستعادة متاحة عبر البريد الإلكتروني.</small>}
          </label>
          {submitError && <p className="field-error" role="alert">{submitError}</p>}
          <button className="primary-button flow-submit" type="submit" disabled={submitting}>{submitting ? "بنجهز الحارة…" : "اعمل حارتي"} <span aria-hidden="true">←</span></button>
          <p className="form-footnote">من غير حساب، ومن غير كلمة سر.</p>
        </form>
      ) : (
        <section className="success-card" aria-live="polite">
          <span className="success-mark" aria-hidden="true">✓</span>
          <h2>حارتك جاهزة للمشاركة</h2>
          <p className="success-copy">الرابط للمشاركة، وكود الدخول خاص.</p>

          {createdStreet.emailVerificationPending && <p className="demo-notice" role="status">{createdStreet.emailDeliveryFailed ? "اتعملت الحارة، لكن تعذر إرسال رسالة تأكيد البريد الإلكتروني. يمكن طلب رسالة جديدة من لوحة الحارة." : "أرسلنا رسالة لتأكيد بريد الاستعادة."}</p>}

          <div className="share-panel public-share-panel" data-clarity-mask="true">
            <div className="panel-label"><span className="panel-icon" aria-hidden="true">↗</span><div><strong>رابط الحارة</strong><small>رابط عام للمشاركة مع الأصدقاء</small></div><span className="public-badge">للمشاركة</span></div>
            <div className="copy-row"><input readOnly aria-label="رابط الحارة العام" value={publicUrl} dir="ltr" /><CopyButton value={publicUrl} label="انسخ الرابط" /></div>
            <SharePublicLink url={publicUrl} surface="created_street" />
          </div>

          <div className="share-panel private-code-panel" data-clarity-mask="true">
            <div className="panel-label"><span className="panel-icon private-icon" aria-hidden="true">⌑</span><div><strong>كود الدخول الخاص</strong><small>لا تشارك الكود مع الرابط</small></div><span className="private-badge">سري</span></div>
            <div className="private-code-row"><code dir="ltr">{createdStreet.accessCode}</code><CopyButton value={createdStreet.accessCode} label="انسخ الكود" copiedLabel="الكود اتنسخ" /></div>
            <p className="private-warning"><span aria-hidden="true">!</span> الكود سري؛ لا تشاركه مع أحد.</p>
            <small className="demo-code-note">الكود ده مش هيتعرض تاني. احتفظي بيه في مكان آمن.</small>
          </div>

          <div className="success-actions" data-clarity-mask="true"><Link className="primary-button" href={`/s/${createdStreet.publicSlug}`}>عرض الحارة <span aria-hidden="true">←</span></Link><Link className="secondary-link" href="/my-street">لوحة الحارة</Link></div>
        </section>
      )}
    </ProductShell>
  );
}
