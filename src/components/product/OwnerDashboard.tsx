"use client";

import { localePath } from "@/lib/i18n";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import SceneExperience from "@/components/scene/SceneExperience";
import type { OwnerMessage } from "@/lib/demo/public-street";
import { ResponsiveDialog } from "./ResponsiveDialog";
import { SharePublicLink } from "./CopyButton";
import { usePublicUrl } from "./usePublicUrl";
import { useLocale, useTranslations } from "next-intl";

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
  const t = useTranslations("copy");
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
      .catch(() => { if (current) setFeedback(t("we-couldn-t-load-your-messages-refresh-4f9971")); })
      .finally(() => { if (current) setMessagesLoading(false); });
    return () => { current = false; };
  }, [isUnlocked, locale, t]);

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
      setFeedback(t("we-couldn-t-update-the-message-status-fedfdb"));
    }
  };

  const removeMessage = async () => {
    if (!activeMessage || !window.confirm(t("delete-this-decoration-and-message-per-1eca34"))) return;
    setPending(true);
    try {
      const response = await fetch(`/api/me/messages/${activeMessage.id}`, { method: "DELETE" });
      if (!response.ok) throw new Error();
      setMessages((current) => current.filter((item) => item.id !== activeMessage.id));
      setActiveMessage(null);
      setFeedback(t("decoration-and-message-deleted-de0523"));
      router.refresh();
    } catch {
      setFeedback(t("we-couldn-t-delete-the-decoration-try--66ea16"));
    } finally {
      setPending(false);
    }
  };

  const requestVerification = async () => {
    setPending(true);
    setFeedback("");
    try {
      const response = await fetch("/api/auth/email/request", { method: "POST", headers: { "Accept-Language": locale } });
      if (!response.ok) throw new Error(t("we-couldn-t-send-the-verification-emai-56bfe9"));
      setFeedback(t("if-your-street-has-an-unverified-email-ec0f60"));
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : t("we-couldn-t-send-the-verification-emai-56bfe9"));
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
    ? t("messages-open-on-date", { date: new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "Africa/Cairo" }).format(new Date(unlockAt)) })
    : t("messages-stay-hidden-until-the-ramadan-95f076");

  return (
    <>
      <SceneExperience mode="owner" ownerName={ownerName} decorationCount={decorationCount} ornaments={messages} onDecorationSelect={(slotId) => {
        const message = messages.find((item) => item.slotId === slotId);
        if (message) void openMessage(message);
      }} />
      <main className="owner-content" aria-labelledby="owner-panel-title">
        <div className="owner-review-banner"><span aria-hidden="true">✦</span><span><strong>{t("street-owner-access-5164a2")}</strong><small>{t("access-is-protected-by-your-private-st-ee9637")}</small></span><button type="button" className="secondary-link" disabled={pending} onClick={logout}>{t("sign-out-dc1649")}</button></div>
        <section className="owner-status-card">
          <div className="owner-status-top"><div><p className="eyebrow">{t("message-status-756912")}</p><h2 id="owner-panel-title">{isUnlocked ? t("your-street-is-ready-5a0da9") : t("your-messages-are-waiting-93b130")}</h2></div><span className={`status-pill ${isUnlocked ? "is-unlocked" : "is-locked"}`}><span aria-hidden="true">{isUnlocked ? "✦" : "⌑"}</span>{isUnlocked ? t("open-cf9b77") : t("locked-a79888")}</span></div>
          <p className="owner-status-copy">{isUnlocked ? t("your-friends-private-messages-appear-h-44c813") : lockCopy}</p>
          <div className="owner-status-bottom"><span>{new Intl.NumberFormat(locale).format(decorationCount)} {t("decorations-in-your-street-340c38")}</span></div>
        </section>

        {hasEmail && !emailVerified && <section className="owner-share-card" aria-label={t("verify-recovery-email-e0b684")}>
          <div><strong>{t("verify-your-recovery-email-0b3e43")}</strong><small>{t("a-verified-email-helps-you-recover-you-f3a633")}</small></div>
          <button type="button" className="secondary-link" disabled={pending} onClick={requestVerification}>{pending ? t("sending-cf7655") : t("send-verification-email-d8fa89")}</button>
        </section>}
        {hasEmail && emailVerified && <p className="owner-feedback" role="status">{t("recovery-email-verified-c3618d")}</p>}

        <section className="owner-share-card" aria-label={t("share-your-street-7c25bf")}>
          <div><strong>{t("invite-friends-to-brighten-your-street-9987f6")}</strong><small>{t("the-link-is-public-their-messages-stay-b3701e")}</small></div>
          <SharePublicLink url={publicUrl} />
        </section>

        <section className="owner-messages-section" aria-labelledby="messages-heading">
          <div className="section-heading"><div><p className="eyebrow">{t("what-arrived-in-your-street-289d58")}</p><h2 id="messages-heading">{t("friends-decorations-39118a")} <span>{new Intl.NumberFormat(locale).format(decorationCount)}</span></h2></div><span className="message-lock-icon" aria-hidden="true">{isUnlocked ? "✦" : "⌑"}</span></div>
          {!isUnlocked ? (
            <div className="locked-messages"><span className="locked-illustration" aria-hidden="true">☾</span><strong>{t("kind-words-are-waiting-for-you-028dc9")}</strong><p>{lockCopy}</p><span className="locked-count">{new Intl.NumberFormat(locale).format(decorationCount)} {t("locked-decorations-4e5367")}</span></div>
          ) : messagesLoading ? (
            <div className="empty-messages" role="status">{t("loading-your-friends-messages-e4baa5")}</div>
          ) : messages.length === 0 ? (
            <div className="empty-messages"><span aria-hidden="true">✧</span><strong>{t("no-decorations-yet-fb5de1")}</strong><p>{t("when-someone-hangs-a-decoration-you-ll-e576ea")}</p></div>
          ) : (
            <div className="owner-message-list" aria-label={t("decoration-messages-6dd359")}>
              {messages.map((message) => <button className={`owner-message-item ${message.openedAt ? "is-opened" : ""}`} type="button" key={message.id} onClick={() => void openMessage(message)}>
                <span className="owner-message-ornament" aria-hidden="true">{message.type === "lantern" ? "♙" : message.type === "crescent" ? "☾" : message.type === "heart" ? "♥" : message.type === "drum" ? "◉" : message.type === "bunting" ? "⚑" : "✦"}</span>
                <span><strong>{message.isAnonymous ? t("anonymous-message-5f3a7d") : <>{t("from-3f6605")} <bdi dir="auto">{message.senderName}</bdi></>}</strong><small>{message.openedAt ? t("read-852b43") : t("new-message-select-to-open-abf90e")}</small></span>
                <span aria-hidden="true">←</span>
              </button>)}
            </div>
          )}
        </section>
        <p className="owner-feedback" role="status" aria-live="polite">{feedback}</p>
      </main>
      {activeMessage && <ResponsiveDialog title={activeMessage.isAnonymous ? t("anonymous-message-5f3a7d") : <>{t("message-from-8bfd0d")} <bdi dir="auto">{activeMessage.senderName}</bdi></>} description={t("this-message-is-private-to-the-street--0fa5cf")} onClose={() => setActiveMessage(null)} className="owner-message-dialog">
        <span className="message-lantern" aria-hidden="true">✦</span>
        <p className="owner-private-message" dir="auto">{activeMessage.message}</p>
        <button type="button" className="danger-link" onClick={() => void removeMessage()} disabled={pending}>{t("delete-decoration-and-message-cd95ec")}</button>
      </ResponsiveDialog>}
    </>
  );
}
