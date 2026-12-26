"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { validateRecoveryEmail } from "@/lib/forms";
import { CopyButton } from "./CopyButton";
import { ProductShell } from "./SiteHeader";

export function RecoveryFlow() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = validateRecoveryEmail(email);
    if (!result.valid) {
      setError(result.error);
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const response = await fetch("/api/auth/recover", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify({ email: result.email }),
      });
      if (!response.ok) throw new Error("تعذر استقبال الطلب الآن. أعد المحاولة بعد قليل.");
      setSent(true);
    } catch {
      setError("تعذر استقبال الطلب الآن. أعد المحاولة بعد قليل.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ProductShell>
      <div className="flow-heading recovery-heading">
        <Link className="back-link" href="/access">← رجوع للدخول</Link>
        <span className="access-emblem" aria-hidden="true">✉</span>
        <h1>{sent ? "خلي بالك من إيميلك" : "نساعدك تلاقي كودك"}</h1>
        <p>{sent ? "إذا كان البريد مرتبطًا بحارة مؤكدة، ستصلك خطوات الاستعادة. تظهر الرسالة نفسها للجميع." : "اكتب البريد المضاف للحارة. يجب تأكيده مسبقًا."}</p>
      </div>
      {!sent ? (
        <form className="flow-card recovery-form" onSubmit={submit} noValidate>
          <div className="demo-notice"><span aria-hidden="true">✦</span> رابط الاستعادة مؤقت وبيُستخدم مرة واحدة.</div>
          <label className="form-field">
            <span>الإيميل</span>
            <input type="email" inputMode="email" autoComplete="email" dir="ltr" value={email} onChange={(event) => { setEmail(event.target.value); setError(""); }} aria-invalid={Boolean(error)} aria-describedby={error ? "recover-error" : "recover-help"} placeholder="name@example.com" />
            {error ? <small className="field-error" id="recover-error" role="alert">{error}</small> : <small className="field-help" id="recover-help">الإيميل لازم يكون اتأكد وقت إنشاء الحارة.</small>}
          </label>
          <button type="submit" className="primary-button flow-submit" disabled={submitting}>{submitting ? "جارٍ إرسال الطلب…" : "إرسال رابط الاستعادة"} <span aria-hidden="true">←</span></button>
        </form>
      ) : (
        <section className="neutral-confirmation" role="status" aria-live="polite">
          <span className="success-mark" aria-hidden="true">✓</span>
          <strong>لو الإيميل مربوط بحارة، هتوصلك رسالة.</strong>
          <span>مش بنأكد إذا كان فيه حارة مرتبطة بالإيميل ده.</span>
        </section>
      )}
    </ProductShell>
  );
}

type VerificationResult = { verified?: boolean; recovered?: boolean; publicSlug?: string; ownerName?: string; accessCode?: string };

export function RecoveryVerification({ initialToken, initialPurpose }: { initialToken: string | null; initialPurpose: "verify" | "recover" | null }) {
  const [token, setToken] = useState<string | null>(initialToken);
  const purpose = initialPurpose;
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    window.history.replaceState(null, "", "/recover/verify");
  }, []);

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
      const payload = await response.json() as { data?: VerificationResult; error?: { message?: string } };
      if (!response.ok || !payload.data) throw new Error(payload.error?.message ?? "الرابط مش صالح أو انتهت مدته.");
      setResult(payload.data);
      setToken(null);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "الرابط مش صالح أو انتهت مدته.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ProductShell>
      <div className="flow-heading recovery-heading">
        <span className="access-emblem" aria-hidden="true">✦</span>
        <h1>{result?.recovered ? "كودك الجديد جاهز" : result?.verified ? "الإيميل اتأكد" : "تأكيد الرابط"}</h1>
        <p>{result?.recovered ? `أهلًا يا ${result.ownerName}، الكود الجديد جاهز. احتفظ به في مكان آمن.` : result?.verified ? "يمكن الآن استعادة كود الحارة من هذا البريد." : "اضغط زر التأكيد لتفعيل الرابط."}</p>
      </div>
      {result?.recovered && result.accessCode ? (
        <section className="success-card" aria-live="polite">
          <div className="share-panel private-code-panel">
            <div className="panel-label"><span className="panel-icon private-icon" aria-hidden="true">⌑</span><div><strong>كود الدخول الجديد</strong><small>لا تشارك الكود مع الرابط</small></div><span className="private-badge">سري</span></div>
            <div className="private-code-row"><code dir="ltr">{result.accessCode}</code><CopyButton value={result.accessCode} label="انسخ الكود" copiedLabel="الكود اتنسخ" /></div>
            <p className="private-warning"><span aria-hidden="true">!</span> تم إلغاء الكود القديم. احتفظ بالكود الجديد في مكان آمن.</p>
          </div>
          <Link className="primary-button" href="/my-street">لوحة الحارة <span aria-hidden="true">←</span></Link>
        </section>
      ) : result?.verified ? (
        <section className="neutral-confirmation" role="status"><span className="success-mark" aria-hidden="true">✓</span><strong>تم تأكيد البريد الإلكتروني.</strong><Link className="primary-button" href="/access">دخول الحارة</Link></section>
      ) : (
        <section className="neutral-confirmation" aria-live="polite">
          {error ? <span className="field-error" role="alert">{error}</span> : <span>{token && purpose ? "الرابط صالح للاستخدام مرة واحدة." : "الرابط مش موجود أو انتهت صلاحيته."}</span>}
          {token && purpose && <button className="primary-button" type="button" disabled={submitting} onClick={redeem}>{submitting ? "جارٍ التأكيد…" : "تأكيد الرابط"} <span aria-hidden="true">←</span></button>}
          {!token && <Link className="secondary-link" href="/recover">اطلبي رابطًا جديدًا</Link>}
        </section>
      )}
    </ProductShell>
  );
}
