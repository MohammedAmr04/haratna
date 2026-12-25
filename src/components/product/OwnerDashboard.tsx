"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import SceneExperience from "@/components/scene/SceneExperience";
import type { OwnerMessage } from "@/lib/demo/public-street";
import { ResponsiveDialog } from "./ResponsiveDialog";
import { SharePublicLink } from "./CopyButton";
import { usePublicUrl } from "./usePublicUrl";
import { localePath, translate } from "@/lib/i18n";
import { useLocale } from "@/lib/i18n/use-locale";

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
  const locale = useLocale();
  const t = (ar: string, en: string) => translate(locale, ar, en);
  const router = useRouter();
  const [feedback, setFeedback] = useState("");
  const [pending, setPending] = useState(false);
  const [messages, setMessages] = useState<OwnerMessage[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(isUnlocked);
  const [activeMessage, setActiveMessage] = useState<OwnerMessage | null>(null);
  const publicUrl = usePublicUrl(localePath(locale, `/s/${publicSlug}`));

  useEffect(() => {
    if (!isUnlocked) return;
    let current = true;
    fetch("/api/me/messages", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Messages unavailable");
        const payload = await response.json() as { data?: { locked: boolean; messages?: OwnerMessage[] } };
        if (!payload.data || payload.data.locked) throw new Error("Messages locked");
        if (current) setMessages(payload.data.messages ?? []);
      })
      .catch(() => { if (current) setFeedback(translate(locale, "مش قادرين نحمّل الرسائل دلوقتي. حدّثي الصفحة وجربي تاني.", "We couldn't load your messages. Refresh the page and try again.")); })
      .finally(() => { if (current) setMessagesLoading(false); });
    return () => { current = false; };
  }, [isUnlocked, locale]);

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
      setFeedback(t("مش قادرين نحدّث حالة الرسالة دلوقتي.", "We couldn't update the message status."));
    }
  };

  const removeMessage = async () => {
    if (!activeMessage || !window.confirm(t("تحبي تحذفي الزينة والرسالة دي؟ الحذف نهائي.", "Delete this decoration and message permanently?"))) return;
    setPending(true);
    try {
      const response = await fetch(`/api/me/messages/${activeMessage.id}`, { method: "DELETE" });
      if (!response.ok) throw new Error();
      setMessages((current) => current.filter((item) => item.id !== activeMessage.id));
      setActiveMessage(null);
      setFeedback(t("الزينة والرسالة اتحذفوا.", "Decoration and message deleted."));
      router.refresh();
    } catch {
      setFeedback(t("مش قادرين نحذف الزينة دلوقتي. جربي تاني.", "We couldn't delete the decoration. Try again."));
    } finally {
      setPending(false);
    }
  };

  const requestVerification = async () => {
    setPending(true);
    setFeedback("");
    try {
      const response = await fetch("/api/auth/email/request", { method: "POST", headers: { "Accept-Language": locale } });
      if (!response.ok) throw new Error(t("مش قادرين نبعت رسالة التأكيد دلوقتي.", "We couldn't send the verification email right now."));
      setFeedback(t("لو فيه إيميل غير مؤكد لحارتك، هتوصلك رسالة تأكيد.", "If your street has an unverified email, a verification message is on its way."));
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : t("مش قادرين نبعت رسالة التأكيد دلوقتي.", "We couldn't send the verification email right now."));
    } finally {
      setPending(false);
    }
  };

  const logout = async () => {
    setPending(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace(localePath(locale, "/access"));
      router.refresh();
    }
  };

  const lockCopy = unlockAt
    ? t(`الرسائل هتتفتح يوم ${new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "Africa/Cairo" }).format(new Date(unlockAt))}.`, `Messages will open on ${new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "Africa/Cairo" }).format(new Date(unlockAt))}.`)
    : t("الرسائل هتفضل مخفية لحد ما ميعاد فتح رمضان يتحدد.", "Messages stay hidden until the Ramadan opening date is confirmed.");

  return (
    <>
      <SceneExperience mode="owner" ownerName={ownerName} decorationCount={decorationCount} ornaments={messages} onDecorationSelect={(slotId) => {
        const message = messages.find((item) => item.slotId === slotId);
        if (message) void openMessage(message);
      }} />
      <main className="owner-content" aria-labelledby="owner-panel-title">
        <div className="owner-review-banner"><span aria-hidden="true">✦</span><span><strong>{t("حساب صاحبة الحارة", "Street owner access")}</strong><small>{t("الدخول محمي بكود الحارة السري.", "Access is protected by your private street code.")}</small></span><button type="button" className="secondary-link" disabled={pending} onClick={logout}>{t("تسجيل الخروج", "Sign out")}</button></div>
        <section className="owner-status-card">
          <div className="owner-status-top"><div><p className="eyebrow">{t("حالتك مع الرسائل", "Message status")}</p><h2 id="owner-panel-title">{isUnlocked ? t("حارتك جاهزة", "Your street is ready") : t("رسائلك مستنياكي", "Your messages are waiting")}</h2></div><span className={`status-pill ${isUnlocked ? "is-unlocked" : "is-locked"}`}><span aria-hidden="true">{isUnlocked ? "✦" : "⌑"}</span>{isUnlocked ? t("مفتوحة", "Open") : t("مقفولة", "Locked")}</span></div>
          <p className="owner-status-copy">{isUnlocked ? t("رسائل أصحابك خاصة بيكي وبتظهر هنا.", "Your friends' private messages appear here.") : lockCopy}</p>
          <div className="owner-status-bottom"><span>{new Intl.NumberFormat(locale).format(decorationCount)} {t("زينة في حارتك", "decorations in your street")}</span></div>
        </section>

        {hasEmail && !emailVerified && <section className="owner-share-card" aria-label={t("تأكيد إيميل الاستعادة", "Verify recovery email")}>
          <div><strong>{t("أكدي إيميل الاستعادة", "Verify your recovery email")}</strong><small>{t("الإيميل المؤكد بيساعدك ترجعي كود الحارة لو نسيتيه.", "A verified email helps you recover your street code if you lose it.")}</small></div>
          <button type="button" className="secondary-link" disabled={pending} onClick={requestVerification}>{pending ? t("بنبعت…", "Sending…") : t("ابعتلي رسالة تأكيد", "Send verification email")}</button>
        </section>}
        {hasEmail && emailVerified && <p className="owner-feedback" role="status">{t("إيميل الاستعادة مؤكد.", "Recovery email verified.")}</p>}

        <section className="owner-share-card" aria-label={t("مشاركة حارتك", "Share your street")}>
          <div><strong>{t("خلي أصحابك ينوّروا حارتك", "Invite friends to brighten your street")}</strong><small>{t("الرابط عام، ورسائلهم تفضل خاصة بيكي.", "The link is public; their messages stay private to you.")}</small></div>
          <SharePublicLink url={publicUrl} />
        </section>

        <section className="owner-messages-section" aria-labelledby="messages-heading">
          <div className="section-heading"><div><p className="eyebrow">{t("اللي وصل لحارتك", "What arrived in your street")}</p><h2 id="messages-heading">{t("زينة حبايبك", "Friends' decorations")} <span>{new Intl.NumberFormat(locale).format(decorationCount)}</span></h2></div><span className="message-lock-icon" aria-hidden="true">{isUnlocked ? "✦" : "⌑"}</span></div>
          {!isUnlocked ? (
            <div className="locked-messages"><span className="locked-illustration" aria-hidden="true">☾</span><strong>{t("الكلام الحلو لسه مستنيكي", "Kind words are waiting for you")}</strong><p>{lockCopy}</p><span className="locked-count">{new Intl.NumberFormat(locale).format(decorationCount)} {t("زينة مقفولة", "locked decorations")}</span></div>
          ) : messagesLoading ? (
            <div className="empty-messages" role="status">{t("بنجمع رسائل أصحابك…", "Loading your friends' messages…")}</div>
          ) : messages.length === 0 ? (
            <div className="empty-messages"><span aria-hidden="true">✧</span><strong>{t("مفيش زينة لسه", "No decorations yet")}</strong><p>{t("أول ما حد يعلّق زينة، هتلاقيها هنا.", "When someone hangs a decoration, you'll find it here.")}</p></div>
          ) : (
            <div className="owner-message-list" aria-label={t("رسائل الزينة", "Decoration messages")}>
              {messages.map((message) => <button className={`owner-message-item ${message.openedAt ? "is-opened" : ""}`} type="button" key={message.id} onClick={() => void openMessage(message)}>
                <span className="owner-message-ornament" aria-hidden="true">{message.type === "lantern" ? "♙" : message.type === "crescent" ? "☾" : message.type === "heart" ? "♥" : message.type === "drum" ? "◉" : message.type === "bunting" ? "⚑" : "✦"}</span>
                <span><strong>{message.isAnonymous ? t("رسالة من غير اسم", "Anonymous message") : <>{t("من", "From")} <bdi dir="auto">{message.senderName}</bdi></>}</strong><small>{message.openedAt ? t("اتقرت", "Read") : t("رسالة جديدة · اضغطي عشان تفتحيها", "New message · select to open")}</small></span>
                <span aria-hidden="true">←</span>
              </button>)}
            </div>
          )}
        </section>
        <p className="owner-feedback" role="status" aria-live="polite">{feedback}</p>
      </main>
      {activeMessage && <ResponsiveDialog title={activeMessage.isAnonymous ? t("رسالة من غير اسم", "Anonymous message") : <>{t("رسالة من", "Message from")} <bdi dir="auto">{activeMessage.senderName}</bdi></>} description={t("الرسالة دي خاصة بصاحبة الحارة.", "This message is private to the street owner.")} onClose={() => setActiveMessage(null)} className="owner-message-dialog">
        <span className="message-lantern" aria-hidden="true">✦</span>
        <p className="owner-private-message" dir="auto">{activeMessage.message}</p>
        <button type="button" className="danger-link" onClick={() => void removeMessage()} disabled={pending}>{t("احذفي الزينة والرسالة", "Delete decoration and message")}</button>
      </ResponsiveDialog>}
    </>
  );
}
