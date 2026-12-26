"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import SceneExperience from "@/components/scene/SceneExperience";
import type { OwnerMessage } from "@/lib/demo/public-street";
import { ResponsiveDialog } from "./ResponsiveDialog";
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
  const [messages, setMessages] = useState<OwnerMessage[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(isUnlocked);
  const [activeMessage, setActiveMessage] = useState<OwnerMessage | null>(null);
  const publicUrl = usePublicUrl(`/s/${publicSlug}`);

  useEffect(() => {
    if (!isUnlocked) return;
    let current = true;
    fetch("/api/me/messages", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("مش قادرين نفتح الرسائل دلوقتي.");
        const payload = await response.json() as { data?: { locked: boolean; messages?: OwnerMessage[] } };
        if (!payload.data || payload.data.locked) throw new Error("الرسائل لسه مقفولة.");
        if (current) setMessages(payload.data.messages ?? []);
      })
      .catch(() => { if (current) setFeedback("تعذر تحميل الرسائل الآن. حدّث الصفحة وأعد المحاولة."); })
      .finally(() => { if (current) setMessagesLoading(false); });
    return () => { current = false; };
  }, [isUnlocked]);

  const openMessage = async (message: OwnerMessage) => {
    setActiveMessage(message);
    if (message.openedAt) return;
    try {
      const response = await fetch(`/api/me/messages/${message.id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ opened: true }),
      });
      if (!response.ok) throw new Error();
      const openedAt = new Date().toISOString();
      setMessages((current) => current.map((item) => item.id === message.id ? { ...item, openedAt: new Date(openedAt) } : item));
      setActiveMessage({ ...message, openedAt: new Date(openedAt) });
    } catch {
      setFeedback("مش قادرين نحدّث حالة الرسالة دلوقتي.");
    }
  };

  const removeMessage = async () => {
    if (!activeMessage || !window.confirm("هل تريد حذف الزينة والرسالة؟ الحذف نهائي.")) return;
    setPending(true);
    try {
      const response = await fetch(`/api/me/messages/${activeMessage.id}`, { method: "DELETE" });
      if (!response.ok) throw new Error();
      setMessages((current) => current.filter((item) => item.id !== activeMessage.id));
      setActiveMessage(null);
      setFeedback("الزينة والرسالة اتحذفوا.");
      router.refresh();
    } catch {
      setFeedback("تعذر حذف الزينة الآن. أعد المحاولة.");
    } finally {
      setPending(false);
    }
  };

  const requestVerification = async () => {
    setPending(true);
    setFeedback("");
    try {
      const response = await fetch("/api/auth/email/request", { method: "POST" });
      if (!response.ok) throw new Error("مش قادرين نبعت رسالة التأكيد دلوقتي.");
      setFeedback("إذا كان هناك بريد غير مؤكد للحارة، ستصل رسالة تأكيد.");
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
      <SceneExperience mode="owner" ownerName={ownerName} decorationCount={decorationCount} ornaments={messages} onDecorationSelect={(slotId) => {
        const message = messages.find((item) => item.slotId === slotId);
        if (message) void openMessage(message);
      }} />
      <main className="owner-content" aria-labelledby="owner-panel-title">
        <div className="owner-review-banner"><span aria-hidden="true">✦</span><span><strong>لوحة مالك الحارة</strong><small>الدخول محمي بكود الحارة السري.</small></span><button type="button" className="secondary-link" disabled={pending} onClick={logout}>تسجيل الخروج</button></div>
        <section className="owner-status-card">
          <div className="owner-status-top"><div><p className="eyebrow">حالة الرسائل</p><h2 id="owner-panel-title">{isUnlocked ? "حارتك جاهزة" : "الرسائل مقفولة مؤقتًا"}</h2></div><span className={`status-pill ${isUnlocked ? "is-unlocked" : "is-locked"}`}><span aria-hidden="true">{isUnlocked ? "✦" : "⌑"}</span>{isUnlocked ? "مفتوحة" : "مقفولة"}</span></div>
          <p className="owner-status-copy">{isUnlocked ? "الرسائل خاصة ولا تظهر للزوار." : lockCopy}</p>
          <div className="owner-status-bottom"><span>{new Intl.NumberFormat("ar-EG").format(decorationCount)} زينة في حارتك</span></div>
        </section>

        {hasEmail && !emailVerified && <section className="owner-share-card" aria-label="تأكيد إيميل الاستعادة">
          <div><strong>تأكيد بريد الاستعادة</strong><small>البريد المؤكد يساعد على استعادة كود الحارة.</small></div>
          <button type="button" className="secondary-link" disabled={pending} onClick={requestVerification}>{pending ? "جارٍ الإرسال…" : "إرسال رسالة تأكيد"}</button>
        </section>}
        {hasEmail && emailVerified && <p className="owner-feedback" role="status">إيميل الاستعادة مؤكد.</p>}

        <section className="owner-share-card" aria-label="مشاركة حارتك">
          <div><strong>خلّي الأصدقاء ينوّروا الحارة</strong><small>الرابط عام، والرسائل تظل خاصة.</small></div>
          <SharePublicLink url={publicUrl} />
        </section>

        <section className="owner-messages-section" aria-labelledby="messages-heading">
          <div className="section-heading"><div><p className="eyebrow">اللي وصل لحارتك</p><h2 id="messages-heading">زينة حبايبك <span>{new Intl.NumberFormat("ar-EG").format(decorationCount)}</span></h2></div><span className="message-lock-icon" aria-hidden="true">{isUnlocked ? "✦" : "⌑"}</span></div>
          {!isUnlocked ? (
            <div className="locked-messages"><span className="locked-illustration" aria-hidden="true">☾</span><strong>الكلام الحلو في انتظارك</strong><p>{lockCopy}</p><span className="locked-count">{new Intl.NumberFormat("ar-EG").format(decorationCount)} زينة مقفولة</span></div>
          ) : messagesLoading ? (
            <div className="empty-messages" role="status">بنجمع رسائل أصحابك…</div>
          ) : messages.length === 0 ? (
            <div className="empty-messages"><span aria-hidden="true">✧</span><strong>مفيش زينة لسه</strong><p>أول ما حد يعلّق زينة، هتلاقيها هنا.</p></div>
          ) : (
            <div className="owner-message-list" aria-label="رسائل الزينة">
              {messages.map((message) => <button className={`owner-message-item ${message.openedAt ? "is-opened" : ""}`} type="button" key={message.id} onClick={() => void openMessage(message)}>
                <span className="owner-message-ornament" aria-hidden="true">{message.type === "lantern" ? "♙" : message.type === "crescent" ? "☾" : message.type === "heart" ? "♥" : message.type === "drum" ? "◉" : message.type === "bunting" ? "⚑" : "✦"}</span>
                <span><strong>{message.isAnonymous ? "رسالة من غير اسم" : `من ${message.senderName}`}</strong><small>{message.openedAt ? "اتقرت" : "رسالة جديدة · اضغط لفتحها"}</small></span>
                <span aria-hidden="true">←</span>
              </button>)}
            </div>
          )}
        </section>
        <p className="owner-feedback" role="status" aria-live="polite">{feedback}</p>
      </main>
      {activeMessage && <ResponsiveDialog title={activeMessage.isAnonymous ? "رسالة من غير اسم" : `رسالة من ${activeMessage.senderName}`} description="هذه الرسالة خاصة بمالك الحارة." onClose={() => setActiveMessage(null)} className="owner-message-dialog">
        <span className="message-lantern" aria-hidden="true">✦</span>
        <p className="owner-private-message">{activeMessage.message}</p>
        <button type="button" className="danger-link" onClick={() => void removeMessage()} disabled={pending}>حذف الزينة والرسالة</button>
      </ResponsiveDialog>}
    </>
  );
}
