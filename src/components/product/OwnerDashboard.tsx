"use client";

import { useCallback, useState } from "react";
import type { OwnerMessage } from "@/lib/demo/owner-fixture";
import SceneExperience from "@/components/scene/SceneExperience";
import { ResponsiveDialog } from "./ResponsiveDialog";
import { SharePublicLink } from "./CopyButton";
import { usePublicUrl } from "./usePublicUrl";

export function OwnerDashboard({ ownerName, initialMessages }: { ownerName: string; initialMessages: OwnerMessage[] }) {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [messages, setMessages] = useState(initialMessages);
  const [activeMessage, setActiveMessage] = useState<OwnerMessage | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState("");
  const closeMessage = useCallback(() => setActiveMessage(null), []);
  const closeDelete = useCallback(() => setDeleteId(null), []);

  const openSlot = (slotId: string) => {
    if (!isUnlocked) {
      setFeedback("الرسائل هتتفتح مع بداية رمضان. الزينة بتفضل ظاهرة.");
      return;
    }
    const message = messages.find((item) => item.slotId === slotId);
    if (message) {
      setMessages((current) => current.map((item) => item.id === message.id ? { ...item, opened: true } : item));
      setActiveMessage({ ...message, opened: true });
    }
  };

  const confirmDelete = () => {
    if (!deleteId) return;
    setMessages((current) => current.filter((message) => message.id !== deleteId));
    setFeedback("اتشالت الرسالة من معاينتك.");
    setDeleteId(null);
  };

  const publicUrl = usePublicUrl("/s/hara-amina");
  const messageToDelete = messages.find((message) => message.id === deleteId);

  return (
    <>
      <SceneExperience mode="owner" ownerName={ownerName} decorationCount={6} onDecorationSelect={openSlot} />
      <main className="owner-content" aria-labelledby="owner-panel-title">
        <div className="owner-review-banner"><span aria-hidden="true">✦</span><span><strong>معاينة لوحة الحارة</strong><small>حالة الرسائل للتجربة فقط؛ مفيش دخول أو رسائل حقيقية.</small></span></div>
        <section className="owner-status-card">
          <div className="owner-status-top"><div><p className="eyebrow">حالتك مع الرسائل</p><h2 id="owner-panel-title">{isUnlocked ? "الرسائل اتفتحت" : "رسائلك مستنياكي"}</h2></div><span className={`status-pill ${isUnlocked ? "is-unlocked" : "is-locked"}`}><span aria-hidden="true">{isUnlocked ? "✦" : "⌑"}</span>{isUnlocked ? "مفتوحة" : "مقفولة"}</span></div>
          <p className="owner-status-copy">{isUnlocked ? "اختاري أي زينة أو رسالة عشان تقريها براحتك." : "الرسائل ومين باعتها هيفضلوا مخفيين لحد أول يوم رمضان."}</p>
          <div className="owner-status-bottom"><span>{isUnlocked ? `${new Intl.NumberFormat("ar-EG").format(messages.length)} رسايل في حارتك` : `${new Intl.NumberFormat("ar-EG").format(messages.length)} رسايل مستنياكي`}</span><button type="button" className="preview-unlock-button" aria-pressed={isUnlocked} onClick={() => { setIsUnlocked((value) => !value); setFeedback(""); }}>{isUnlocked ? "جرّبي حالة القفل" : "عايزة أشوف بعد الفتح؟"}</button></div>
        </section>

        <section className="owner-share-card" aria-label="مشاركة حارتك">
          <div><strong>خلي أصحابك ينوّروا حارتك</strong><small>الرابط عام، ورسائلهم تفضل خاصة بيكي.</small></div>
          <SharePublicLink url={publicUrl} />
        </section>

        <section className="owner-messages-section" aria-labelledby="messages-heading">
          <div className="section-heading"><div><p className="eyebrow">اللي وصل لحارتك</p><h2 id="messages-heading">رسائل حبايبك <span>{new Intl.NumberFormat("ar-EG").format(messages.length)}</span></h2></div><span className="message-lock-icon" aria-hidden="true">{isUnlocked ? "✦" : "⌑"}</span></div>
          {!isUnlocked ? (
            <div className="locked-messages"><span className="locked-illustration" aria-hidden="true">☾</span><strong>الكلام الحلو لسه مستنيكي</strong><p>الرسائل وأسماء أصحابها مش ظاهرة قبل بداية رمضان.</p><span className="locked-count">{new Intl.NumberFormat("ar-EG").format(messages.length)} رسايل مقفولة</span></div>
          ) : messages.length === 0 ? (
            <div className="empty-messages"><span aria-hidden="true">✧</span><strong>مفيش رسايل لسه</strong><p>أول ما حد يعلّق زينة، هتلاقي رسالته هنا.</p></div>
          ) : (
            <ul className="message-list">
              {messages.map((message) => <li key={message.id}>
                <button type="button" className="message-list-row" onClick={() => openSlot(message.slotId)}>
                  <span className={`message-ornament ornament-${message.type}`} aria-hidden="true">{message.type === "lantern" ? "♙" : message.type === "star" ? "✦" : message.type === "heart" ? "♥" : message.type === "crescent" ? "☾" : message.type === "drum" ? "◉" : "⚑"}</span>
                  <span className="message-row-copy"><strong>{message.isAnonymous ? "رسالة من غير اسم" : `رسالة من ${message.senderName}`}</strong><small>{message.opened ? "اتقرت" : "لسه مقريتيهاش"}</small></span>
                  <span className="unread-dot" aria-label={message.opened ? "مقروءة" : "جديدة"}>{message.opened ? "✓" : "•"}</span>
                  <span className="message-row-arrow" aria-hidden="true">←</span>
                </button>
              </li>)}
            </ul>
          )}
        </section>
        <p className="owner-feedback" role="status" aria-live="polite">{feedback}</p>
      </main>

      {activeMessage && <ResponsiveDialog title={activeMessage.isAnonymous ? "رسالة من شخص مجهول" : `رسالة من ${activeMessage.senderName}`} description="رسالة خاصة بصاحبة الحارة." onClose={closeMessage} className="owner-message-dialog">
        <div className="private-message-card"><span className="private-message-symbol" aria-hidden="true">✦</span><p>{activeMessage.message}</p></div>
        <button type="button" className="danger-link" onClick={() => { setDeleteId(activeMessage.id); setActiveMessage(null); }}>احذفي الرسالة</button>
      </ResponsiveDialog>}

      {deleteId && <ResponsiveDialog title="تمسحي الرسالة؟" description="هتتشال من معاينتك ومكان الزينة هيفضى." onClose={closeDelete} className="delete-dialog">
        <p className="delete-copy">{messageToDelete?.isAnonymous ? "رسالة مجهولة" : `رسالة ${messageToDelete?.senderName ?? ""}`}</p>
        <div className="confirm-actions"><button type="button" className="danger-button" onClick={confirmDelete}>امسحي الرسالة</button><button type="button" className="cancel-button" onClick={closeDelete}>خليها</button></div>
      </ResponsiveDialog>}
    </>
  );
}
