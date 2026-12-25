"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { validateRecoveryEmail } from "@/lib/forms";
import { ProductShell } from "./SiteHeader";

export function RecoveryFlow() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = validateRecoveryEmail(email);
    if (!result.valid) {
      setError(result.error);
      return;
    }
    setError("");
    setSent(true);
  };

  return (
    <ProductShell>
      <div className="flow-heading recovery-heading">
        <Link className="back-link" href="/access">← رجوع للدخول</Link>
        <span className="access-emblem" aria-hidden="true">✉</span>
        <h1>{sent ? "خلي بالك من إيميلك" : "نساعدك تلاقي كودك"}</h1>
        <p>{sent ? "لو الإيميل مربوط بحارة، هتوصلك خطوات الاستعادة. نفس الرسالة بتظهر للجميع." : "اكتبي الإيميل اللي ضفتيه لحارتك. هنبعتلك رابط استعادة لو كان متأكد."}</p>
      </div>
      {!sent ? (
        <form className="flow-card recovery-form" onSubmit={submit} noValidate>
          <div className="demo-notice"><span aria-hidden="true">✦</span> نموذج تجريبي — مش بيتم إرسال إيميلات.</div>
          <label className="form-field">
            <span>الإيميل</span>
            <input type="email" inputMode="email" autoComplete="email" dir="ltr" value={email} onChange={(event) => { setEmail(event.target.value); setError(""); }} aria-invalid={Boolean(error)} aria-describedby={error ? "recover-error" : "recover-help"} placeholder="name@example.com" />
            {error ? <small className="field-error" id="recover-error" role="alert">{error}</small> : <small className="field-help" id="recover-help">الإيميل لازم يكون اتأكد وقت إنشاء الحارة.</small>}
          </label>
          <button type="submit" className="primary-button flow-submit">ابعتلي رابط الاستعادة <span aria-hidden="true">←</span></button>
        </form>
      ) : (
        <section className="neutral-confirmation" role="status" aria-live="polite">
          <span className="success-mark" aria-hidden="true">✓</span>
          <strong>لو الإيميل مربوط بحارة، هتوصلك رسالة.</strong>
          <span>مش بنأكد إذا كان فيه حارة مرتبطة بالإيميل ده.</span>
          <Link className="primary-button" href="/recover/verify">كمّلي معاينة الاستعادة</Link>
        </section>
      )}
    </ProductShell>
  );
}

export function RecoveryVerification() {
  return (
    <ProductShell>
      <div className="flow-heading recovery-heading">
        <span className="access-emblem" aria-hidden="true">✦</span>
        <h1>تأكيد استعادة تجريبي</h1>
        <p>في النسخة الحقيقية، الرابط المؤقت بيتأكد قبل ما تتفتح لوحة الحارة أو يتغيّر كودها.</p>
      </div>
      <section className="neutral-confirmation verification-confirmation">
        <strong>دي معاينة شكل الشاشة بس.</strong>
        <span>مفيش رابط حقيقي أو كود اتغيّر.</span>
        <Link className="primary-button" href="/my-street">افتحي لوحة المعاينة <span aria-hidden="true">←</span></Link>
        <Link className="secondary-link" href="/access">ارجعي للدخول بالكود</Link>
      </section>
    </ProductShell>
  );
}
