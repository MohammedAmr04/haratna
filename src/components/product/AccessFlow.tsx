"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { normalizeAccessCode } from "@/lib/forms";
import { ProductShell } from "./SiteHeader";

export function AccessFlow() {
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
      const payload = await response.json() as { error?: { message?: string } };
      if (!response.ok) throw new Error(payload.error?.message ?? "الكود مش مظبوط. راجعيه وجربي تاني.");
      router.push("/my-street");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "مش قادرين نفتح الحارة دلوقتي.");
      setSubmitting(false);
    }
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
        <div className="demo-notice"><span aria-hidden="true">✦</span> كود الدخول سري وبيتحقق منه على الخادم.</div>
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
