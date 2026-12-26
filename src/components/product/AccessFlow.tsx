"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { normalizeAccessCode, normalizePublicSlug } from "@/lib/forms";
import { ProductShell } from "./SiteHeader";

export function AccessFlow() {
  const router = useRouter();
  const [publicSlug, setPublicSlug] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [errorTarget, setErrorTarget] = useState<"slug" | "code" | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setErrorTarget(null);
    const slug = normalizePublicSlug(publicSlug);
    if (!slug) {
      setError("أدخل معرّف الحارة من الرابط أو الصق رابط المشاركة كاملًا.");
      setErrorTarget("slug");
      return;
    }
    setSubmitting(true);
    try {
      const response = await fetch("/api/auth/access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ publicSlug: slug, accessCode: normalizeAccessCode(code) }),
      });
      const payload = await response.json() as { error?: { message?: string } };
      if (!response.ok) throw new Error(payload.error?.message ?? "بيانات الدخول غير صحيحة. أعد المحاولة.");
      router.push("/my-street");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "تعذر فتح الحارة الآن. أعد المحاولة بعد قليل.");
      setErrorTarget("code");
      setSubmitting(false);
    }
  };

  return (
    <ProductShell>
      <div className="flow-heading access-heading">
        <Link className="back-link" href="/">← رجوع للرئيسية</Link>
        <span className="access-emblem" aria-hidden="true">⌑</span>
        <h1>حارتك وحشتك؟</h1>
        <p>أدخل معرّف الحارة وكود الدخول لفتح لوحة الحارة.</p>
      </div>
      <form className="flow-card access-form" onSubmit={submit} noValidate>
        <div className="demo-notice"><span aria-hidden="true">✦</span> كود الدخول سري وبيتحقق منه على الخادم.</div>
        <label className="form-field">
          <span>معرّف الحارة</span>
          <input dir="ltr" autoComplete="url" autoCapitalize="none" spellCheck={false} value={publicSlug} onChange={(event) => { setPublicSlug(event.target.value); setError(""); setErrorTarget(null); }} aria-invalid={errorTarget === "slug"} aria-describedby={errorTarget === "slug" ? "slug-error" : "slug-help"} placeholder="الصق رابط الحارة أو آخر جزء منه" />
          {errorTarget === "slug" ? <small className="field-error" id="slug-error" role="alert">{error}</small> : <small className="field-help" id="slug-help">تجده في رابط المشاركة، بعد ‎/s/‎.</small>}
        </label>
        <label className="form-field">
          <span>كود الحارة</span>
          <input className="access-code-input" dir="ltr" autoComplete="off" autoCapitalize="characters" maxLength={30} value={code} onChange={(event) => { setCode(event.target.value); setError(""); setErrorTarget(null); }} aria-invalid={errorTarget === "code"} aria-describedby={errorTarget === "code" ? "access-error" : "access-help"} placeholder="مثال: AB12-CD34" />
          {errorTarget === "code" ? <small className="field-error" id="access-error" role="alert">{error}</small> : <small className="field-help" id="access-help">الكود سري. احتفظ به في مكان آمن.</small>}
        </label>
        <button type="submit" className="primary-button flow-submit" disabled={submitting}>{submitting ? "جارٍ فتح الحارة…" : "فتح الحارة"} <span aria-hidden="true">←</span></button>
        <Link className="recovery-link" href="/recover">نسيت الكود؟ استعادة بالبريد الإلكتروني</Link>
      </form>
    </ProductShell>
  );
}
