"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import SceneExperience from "@/components/scene/SceneExperience";
import { SharePublicLink } from "./CopyButton";
import { usePublicUrl } from "./usePublicUrl";

export function OwnerDashboard({
  ownerName,
  publicSlug,
  decorationCount,
  isUnlocked,
  unlockAt,
  hasEmail,
  emailVerified,
}: {
  ownerName: string;
  publicSlug: string;
  decorationCount: number;
  isUnlocked: boolean;
  unlockAt: string | null;
  hasEmail: boolean;
  emailVerified: boolean;
}) {
  const router = useRouter();
  const [feedback, setFeedback] = useState("");
  const [pending, setPending] = useState(false);
  const publicUrl = usePublicUrl(`/s/${publicSlug}`);

  const requestVerification = async () => {
    setPending(true);
    setFeedback("");
    try {
      const response = await fetch("/api/auth/email/request", { method: "POST" });
      if (!response.ok) throw new Error("مش قادرين نبعت رسالة التأكيد دلوقتي.");
      setFeedback("لو فيه إيميل غير مؤكد لحارتك، هتوصلك رسالة تأكيد.");
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "مش قادرين نبعت رسالة التأكيد دلوقتي.");
    } finally {
      setPending(false);
    }
  };

  const logout = async () => {
    setPending(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/access");
      router.refresh();
    }
  };

  const lockCopy = unlockAt
    ? `الرسائل هتتفتح يوم ${new Intl.DateTimeFormat("ar-EG", { dateStyle: "long", timeZone: "Africa/Cairo" }).format(new Date(unlockAt))}.`
    : "الرسائل هتفضل مخفية لحد ما ميعاد فتح رمضان يتحدد.";

  return (
    <>
      <SceneExperience mode="owner" ownerName={ownerName} decorationCount={decorationCount} />
      <main className="owner-content" aria-labelledby="owner-panel-title">
        <div className="owner-review-banner"><span aria-hidden="true">✦</span><span><strong>حساب صاحبة الحارة</strong><small>الدخول محمي بكود الحارة السري.</small></span><button type="button" className="secondary-link" disabled={pending} onClick={logout}>تسجيل الخروج</button></div>
        <section className="owner-status-card">
          <div className="owner-status-top"><div><p className="eyebrow">حالتك مع الرسائل</p><h2 id="owner-panel-title">{isUnlocked ? "حارتك جاهزة" : "رسائلك مستنياكي"}</h2></div><span className={`status-pill ${isUnlocked ? "is-unlocked" : "is-locked"}`}><span aria-hidden="true">{isUnlocked ? "✦" : "⌑"}</span>{isUnlocked ? "مفتوحة" : "مقفولة"}</span></div>
          <p className="owner-status-copy">{isUnlocked ? "رسائل أصحابك خاصة بيكي وبتظهر هنا." : lockCopy}</p>
          <div className="owner-status-bottom"><span>{new Intl.NumberFormat("ar-EG").format(decorationCount)} زينة في حارتك</span></div>
        </section>

        {hasEmail && !emailVerified && <section className="owner-share-card" aria-label="تأكيد إيميل الاستعادة">
          <div><strong>أكدي إيميل الاستعادة</strong><small>الإيميل المؤكد بيساعدك ترجعي كود الحارة لو نسيتيه.</small></div>
          <button type="button" className="secondary-link" disabled={pending} onClick={requestVerification}>{pending ? "بنبعت…" : "ابعتلي رسالة تأكيد"}</button>
        </section>}
        {hasEmail && emailVerified && <p className="owner-feedback" role="status">إيميل الاستعادة مؤكد.</p>}

        <section className="owner-share-card" aria-label="مشاركة حارتك">
          <div><strong>خلي أصحابك ينوّروا حارتك</strong><small>الرابط عام، ورسائلهم تفضل خاصة بيكي.</small></div>
          <SharePublicLink url={publicUrl} />
        </section>

        <section className="owner-messages-section" aria-labelledby="messages-heading">
          <div className="section-heading"><div><p className="eyebrow">اللي وصل لحارتك</p><h2 id="messages-heading">زينة حبايبك <span>{new Intl.NumberFormat("ar-EG").format(decorationCount)}</span></h2></div><span className="message-lock-icon" aria-hidden="true">{isUnlocked ? "✦" : "⌑"}</span></div>
          {!isUnlocked ? (
            <div className="locked-messages"><span className="locked-illustration" aria-hidden="true">☾</span><strong>الكلام الحلو لسه مستنيكي</strong><p>{lockCopy}</p><span className="locked-count">{new Intl.NumberFormat("ar-EG").format(decorationCount)} زينة مقفولة</span></div>
          ) : decorationCount === 0 ? (
            <div className="empty-messages"><span aria-hidden="true">✧</span><strong>مفيش زينة لسه</strong><p>أول ما حد يعلّق زينة، هتلاقيها هنا.</p></div>
          ) : (
            <div className="locked-messages"><span className="locked-illustration" aria-hidden="true">✦</span><strong>زينة أصحابك نورت الحارة</strong><p>تفاصيل الرسائل الخاصة مش متاحة دلوقتي.</p></div>
          )}
        </section>
        <p className="owner-feedback" role="status" aria-live="polite">{feedback}</p>
      </main>
    </>
  );
}
