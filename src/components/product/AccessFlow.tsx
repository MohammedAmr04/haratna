"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { normalizeAccessCode } from "@/lib/forms";
import { demoAccessCode } from "@/lib/demo/access";
import { ProductShell } from "./SiteHeader";

export function AccessFlow() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (normalizeAccessCode(code) !== demoAccessCode) {
      setError("الكود مش مظبوط. راجعيه وجربي تاني.");
      return;
    }
    setError("");
    setSubmitting(true);
    window.setTimeout(() => router.push("/my-street"), 180);
  };

  return (
    <ProductShell>
      <div className="flow-heading access-heading">
        <Link className="back-link" href="/">← رجوع للرئيسية</Link>
        <span className="access-emblem" aria-hidden="true">⌑</span>
        <h1>حارتك وحشتك؟</h1>
        <p>اكتبي كود الحارة الخاص بيكي عشان تدخلي.</p>
      </div>
      <form className="flow-card access-form" onSubmit={submit} noValidate>
        <div className="demo-notice"><span aria-hidden="true">✦</span> وضع معاينة — استخدمي الكود التجريبي اللي ظهر بعد إنشاء الحارة.</div>
        <label className="form-field">
          <span>كود الحارة</span>
          <input className="access-code-input" dir="ltr" autoComplete="one-time-code" autoCapitalize="characters" value={code} onChange={(event) => { setCode(event.target.value); setError(""); }} aria-invalid={Boolean(error)} aria-describedby={error ? "access-error" : "access-help"} placeholder="مثال: HARA-2027" />
          {error ? <small className="field-error" id="access-error" role="alert">{error}</small> : <small className="field-help" id="access-help">الكود خاص بيكي، ما تشاركيهوش.</small>}
        </label>
        <button type="submit" className="primary-button flow-submit" disabled={submitting}>{submitting ? "بنفتح حارتك…" : "ادخلي حارتك"} <span aria-hidden="true">←</span></button>
        <Link className="recovery-link" href="/recover">نسيتي الكود؟ استرجعيه بالإيميل</Link>
      </form>
    </ProductShell>
  );
}
