"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { validateStreetCreation } from "@/lib/forms";
import { demoAccessCode } from "@/lib/demo/access";
import { usePublicUrl } from "./usePublicUrl";
import { CopyButton, SharePublicLink } from "./CopyButton";
import { ProductShell } from "./SiteHeader";

export function CreateStreetFlow() {
  const [ownerName, setOwnerName] = useState("");
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<{ ownerName?: string; email?: string }>({});
  const [created, setCreated] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const publicUrl = usePublicUrl("/s/hara-amina");

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = validateStreetCreation({ ownerName, email });
    if (!result.valid) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    setSubmitting(true);
    window.setTimeout(() => {
      setOwnerName(result.value.ownerName);
      setCreated(true);
      setSubmitting(false);
    }, 220);
  };

  return (
    <ProductShell>
      <div className="flow-heading">
        <Link className="back-link" href="/">← رجوع للحارة</Link>
        <p className="eyebrow"><span /> حارتك تبدأ من هنا <span /></p>
        <h1>{created ? "حارتك بقت جاهزة" : "يلا ننوّر حارتك"}</h1>
        <p>{created ? `مبروك يا ${ownerName}، دي مفاتيح حارتك التجريبية.` : "اكتب اسمك، وحارتك تبقى جاهزة تشاركها مع حبايبك."}</p>
      </div>

      {!created ? (
        <form className="flow-card create-form" onSubmit={submit} noValidate>
          <div className="demo-notice"><span aria-hidden="true">✦</span> معاينة تجريبية — البيانات مش بتتبعت أو بتتخزن.</div>
          <label className="form-field">
            <span>اسمك اللي هيظهر في الحارة <b aria-hidden="true">*</b></span>
            <input autoComplete="name" maxLength={60} value={ownerName} onChange={(event) => setOwnerName(event.target.value)} aria-invalid={Boolean(errors.ownerName)} aria-describedby={errors.ownerName ? "owner-name-error" : undefined} placeholder="مثال: أمينة" />
            {errors.ownerName && <small className="field-error" id="owner-name-error" role="alert">{errors.ownerName}</small>}
          </label>
          <label className="form-field">
            <span>إيميل للاستعادة <small>(اختياري)</small></span>
            <input type="email" inputMode="email" autoComplete="email" dir="ltr" value={email} onChange={(event) => setEmail(event.target.value)} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? "email-error" : "email-help"} placeholder="name@example.com" />
            {errors.email ? <small className="field-error" id="email-error" role="alert">{errors.email}</small> : <small className="field-help" id="email-help">لو نسيتي الكود، تقدري ترجعيه من الإيميل.</small>}
          </label>
          <button className="primary-button flow-submit" type="submit" disabled={submitting}>{submitting ? "بنجهز الحارة…" : "اعمل حارتي"} <span aria-hidden="true">←</span></button>
          <p className="form-footnote">من غير حساب، ومن غير كلمة سر.</p>
        </form>
      ) : (
        <section className="success-card" aria-live="polite">
          <span className="success-mark" aria-hidden="true">✓</span>
          <h2>حارتك مستنياكي</h2>
          <p className="success-copy">الرابط للمشاركة مع أصحابك، والكود ليكي لوحدك.</p>

          <div className="share-panel public-share-panel">
            <div className="panel-label"><span className="panel-icon" aria-hidden="true">↗</span><div><strong>رابط حارتك</strong><small>ده اللي تبعتيه لأصحابك</small></div><span className="public-badge">للمشاركة</span></div>
            <div className="copy-row"><input readOnly aria-label="رابط الحارة العام" value={publicUrl} dir="ltr" /><CopyButton value={publicUrl} label="انسخ الرابط" /></div>
            <SharePublicLink url={publicUrl} />
          </div>

          <div className="share-panel private-code-panel">
            <div className="panel-label"><span className="panel-icon private-icon" aria-hidden="true">⌑</span><div><strong>كود الدخول الخاص</strong><small>ما تبعتيهوش مع الرابط</small></div><span className="private-badge">ليكي بس</span></div>
            <div className="private-code-row"><code dir="ltr">{demoAccessCode}</code><CopyButton value={demoAccessCode} label="انسخ الكود" copiedLabel="الكود اتنسخ" /></div>
            <p className="private-warning"><span aria-hidden="true">!</span> احتفظي بالكود، متشاركهوش مع حد.</p>
            <small className="demo-code-note">الكود ده للمعاينة فقط؛ النسخة النهائية هتولّد كودًا خاصًا.</small>
          </div>

          <div className="success-actions"><Link className="primary-button" href="/s/hara-amina">افتح الحارة <span aria-hidden="true">←</span></Link><Link className="secondary-link" href="/my-street">جرّبي لوحة الحارة</Link></div>
        </section>
      )}
    </ProductShell>
  );
}
