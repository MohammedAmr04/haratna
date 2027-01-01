"use client";

import { localePath } from "@/lib/i18n";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import SceneExperience from "@/components/scene/SceneExperience";
import type { OwnerDecorationPreview, OwnerMessage } from "@/lib/demo/public-street";
import { ResponsiveDialog } from "./ResponsiveDialog";
import { CopyButton, SharePublicLink } from "./CopyButton";
import { usePublicUrl } from "./usePublicUrl";
import { useLocale, useTranslations } from "next-intl";
import { defaultStreetCustomization, type StreetCustomization } from "@/lib/scene/customization";
import { downloadStreetShareImage } from "@/lib/share-image";

export function OwnerDashboard({
  ownerName,
  publicSlug,
  decorationCount,
  decorations,
  isUnlocked,
  unlockAt,
  eidUnlockAt,
  hasEmail,
  emailVerified,
  customization: initialCustomization = defaultStreetCustomization,
}: {
  ownerName: string;
  publicSlug: string;
  decorationCount: number;
  decorations: OwnerDecorationPreview[];
  isUnlocked: boolean;
  unlockAt: string | null;
  eidUnlockAt: string | null;
  hasEmail: boolean;
  emailVerified: boolean;
  customization?: StreetCustomization;
}) {
  const locale = useLocale();
  const t = useTranslations("copy");
  const router = useRouter();
  const [feedback, setFeedback] = useState("");
  const [pending, setPending] = useState(false);
  const [messages, setMessages] = useState<OwnerMessage[]>([]);
  const [eidMessages, setEidMessages] = useState<OwnerMessage[]>([]);
  const [ramadanAvailable, setRamadanAvailable] = useState(isUnlocked);
  const [eidAvailable, setEidAvailable] = useState(Boolean(eidUnlockAt && new Date(eidUnlockAt) <= new Date()));
  const [sequenceIndex, setSequenceIndex] = useState<number | null>(null);
  const [messagesLoading, setMessagesLoading] = useState(true);
  const [messagesError, setMessagesError] = useState(false);
  const [removedIds, setRemovedIds] = useState<string[]>([]);
  const [activeMessage, setActiveMessage] = useState<OwnerMessage | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareImageStatus, setShareImageStatus] = useState("");
  const [inboxOpen, setInboxOpen] = useState(false);
  const [customization, setCustomization] = useState<StreetCustomization>(initialCustomization);
  const [savedCustomization, setSavedCustomization] = useState<StreetCustomization>(initialCustomization);
  const [customizationOpen, setCustomizationOpen] = useState(false);
  const [customizationPending, setCustomizationPending] = useState(false);
  const customizationTrigger = useRef<HTMLButtonElement | null>(null);
  const inboxTrigger = useRef<HTMLButtonElement | null>(null);
  const returnMessageFocusToInbox = useRef(false);

  const closeCustomization = useCallback((restore = true) => {
    if (restore) setCustomization(savedCustomization);
    setCustomizationOpen(false);
    window.requestAnimationFrame(() => customizationTrigger.current?.focus());
  }, [savedCustomization]);
  const publicUrl = usePublicUrl(localePath(locale, `/s/${publicSlug}`));

  useEffect(() => {
    let current = true;
    const load = () => fetch("/api/me/messages", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Messages unavailable");
        const payload = await response.json() as { data?: { ramadan?: { locked: boolean; messages?: OwnerMessage[] }; eid?: { locked: boolean; messages?: OwnerMessage[] } } };
        if (!payload.data) throw new Error("Messages unavailable");
        if (current) {
          setMessages(payload.data.ramadan?.messages ?? []);
          setEidMessages(payload.data.eid?.messages ?? []);
          setRamadanAvailable(Boolean(payload.data.ramadan && !payload.data.ramadan.locked));
          setEidAvailable(Boolean(payload.data.eid && !payload.data.eid.locked));
          setMessagesError(false);
        }
      })
      .catch(() => {
        if (current) {
          setMessagesError(true);
          setFeedback(t("we-couldn-t-load-your-messages-refresh-4f9971"));
        }
      })
      .finally(() => { if (current) setMessagesLoading(false); });
    void load();
    const timer = window.setInterval(() => void load(), 60_000);
    return () => { current = false; window.clearInterval(timer); };
  }, [locale, t]);

  useEffect(() => {
    if (!customizationOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") { closeCustomization(); return; }
      if (event.key !== "Tab") return;
      const panel = document.querySelector<HTMLElement>(".customization-panel");
      const controls = panel ? [...panel.querySelectorAll<HTMLElement>('button:not([disabled]), select:not([disabled])')] : [];
      const first = controls.at(0);
      const last = controls.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    window.addEventListener("keydown", closeOnEscape);
    window.setTimeout(() => document.querySelector<HTMLSelectElement>(".customization-panel select")?.focus(), 0);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [closeCustomization, customizationOpen]);

  const openMessage = async (message: OwnerMessage) => {
    setSequenceIndex(null);
    setActiveMessage(message);
    if (message.openedAt) return;
    try {
      const response = await fetch(`/api/me/messages/${message.id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ opened: true }),
      });
      if (!response.ok) throw new Error();
      const openedAt = new Date().toISOString();
      const update = (current: OwnerMessage[]) => current.map((item) => item.id === message.id ? { ...item, openedAt: new Date(openedAt) } : item);
      setMessages(update);
      setEidMessages(update);
    } catch {
      setFeedback(t("we-couldn-t-update-the-message-status-fedfdb"));
    }
  };

  const startEidSequence = async () => {
    if (!eidMessages.length) return;
    setSequenceIndex(0);
    await openMessage(eidMessages[0]);
    setSequenceIndex(0);
  };

  const nextEidMessage = async () => {
    if (sequenceIndex === null) return;
    const nextIndex = sequenceIndex + 1;
    if (nextIndex >= eidMessages.length) {
      setSequenceIndex(null);
      setActiveMessage(null);
      setFeedback(t("eid-messages-finished"));
      return;
    }
    setSequenceIndex(nextIndex);
    const next = eidMessages[nextIndex];
    setActiveMessage(next);
    if (!next.openedAt) {
      try {
        const response = await fetch(`/api/me/messages/${next.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ opened: true }) });
        if (!response.ok) throw new Error();
        const openedAt = new Date();
        setEidMessages((current) => current.map((item) => item.id === next.id ? { ...item, openedAt } : item));
      } catch { setFeedback(t("we-couldn-t-update-the-message-status-fedfdb")); }
    }
  };

  const closeActiveMessage = () => {
    setActiveMessage(null);
    if (returnMessageFocusToInbox.current) {
      returnMessageFocusToInbox.current = false;
      window.requestAnimationFrame(() => inboxTrigger.current?.focus());
    }
  };

  const removeMessage = async () => {
    if (!activeMessage || !window.confirm(t("delete-this-decoration-and-message-per-1eca34"))) return;
    setPending(true);
    try {
      const response = await fetch(`/api/me/messages/${activeMessage.id}`, { method: "DELETE" });
      if (!response.ok) throw new Error();
      setMessages((current) => current.filter((item) => item.id !== activeMessage.id));
      setEidMessages((current) => current.filter((item) => item.id !== activeMessage.id));
      setSequenceIndex(null);
      setRemovedIds((current) => [...current, activeMessage.id]);
      closeActiveMessage();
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
  const previews = decorations.filter((item) => !removedIds.includes(item.id));
  const visibleOrnaments = ramadanAvailable && !messagesLoading && !messagesError ? [...messages, ...(eidAvailable ? eidMessages : [])] : previews;
  const ornamentNames = Object.fromEntries(previews.map((item) => [item.slotId, item.isAnonymous || !item.senderName ? t("anonymous-message-5f3a7d") : item.senderName]));

  return (
    <div className="owner-dashboard-layout">
      <SceneExperience mode="owner" ownerName={ownerName} decorationCount={previews.length} ornaments={visibleOrnaments} ornamentNames={ornamentNames} customization={customization} onCustomize={(trigger) => { customizationTrigger.current = trigger; setCustomizationOpen(true); }} onDecorationSelect={(slotId) => {
        const message = [...messages, ...(eidAvailable ? eidMessages : [])].find((item) => item.slotId === slotId);
        if (message) void openMessage(message);
      }} />
      <main className="owner-content" aria-labelledby="owner-panel-title">
        <header className="owner-rail-header">
          <div>
            <p className="eyebrow">{t("street-owner-access-5164a2")}</p>
            <h1 id="owner-panel-title">{t("street-of-846307")} <bdi dir="auto">{ownerName}</bdi></h1>
            <p className="owner-rail-copy">{t("owner-rail-copy")}</p>
          </div>
          <button type="button" className="secondary-link" disabled={pending} onClick={logout}>{t("sign-out-dc1649")}</button>
        </header>
        <section className="owner-status-card">
          <div className="owner-status-top"><div><p className="eyebrow">{t("message-status-756912")}</p><h2>{ramadanAvailable ? t("your-street-is-ready-5a0da9") : t("your-messages-are-waiting-93b130")}</h2></div><span className={`status-pill ${ramadanAvailable ? "is-unlocked" : "is-locked"}`}>{ramadanAvailable ? t("open-cf9b77") : t("locked-a79888")}</span></div>
          <p className="owner-status-copy">{ramadanAvailable ? t("your-friends-private-messages-appear-h-44c813") : lockCopy}</p>
          <div className="owner-status-bottom"><span>{new Intl.NumberFormat(locale).format(decorationCount)} {t("decorations-in-your-street-340c38")}</span></div>
        </section>

        <div className="owner-rail-actions">
          <button type="button" className="primary-button" onClick={() => setShareOpen(true)} aria-haspopup="dialog" aria-expanded={shareOpen}>{t("owner-share-cta")}</button>
          <button ref={inboxTrigger} type="button" className="owner-inbox-trigger" onClick={() => setInboxOpen(true)} aria-haspopup="dialog" aria-expanded={inboxOpen}>
            <span>{t("owner-messages-cta")}</span><span className="owner-inbox-count">{new Intl.NumberFormat(locale).format(decorationCount)}</span>
          </button>
        </div>
        {eidAvailable && eidMessages.length > 0 && <button type="button" className="primary-button owner-eid-sequence" onClick={() => { if (sequenceIndex !== null && sequenceIndex < eidMessages.length) { setActiveMessage(eidMessages[sequenceIndex]); } else void startEidSequence(); }}>
          {sequenceIndex !== null ? t("continue-eid-decorations") : t("view-eid-decorations")} <span aria-hidden="true">({new Intl.NumberFormat(locale).format(eidMessages.length)})</span>
        </button>}

        {hasEmail && !emailVerified && <section className="owner-email-reminder" aria-label={t("verify-recovery-email-e0b684")}>
          <div><strong>{t("verify-your-recovery-email-0b3e43")}</strong><small>{t("a-verified-email-helps-you-recover-you-f3a633")}</small></div>
          <button type="button" className="secondary-link" disabled={pending} onClick={requestVerification}>{pending ? t("sending-cf7655") : t("send-verification-email-d8fa89")}</button>
        </section>}
        {hasEmail && emailVerified && <p className="owner-feedback owner-email-feedback" role="status">{t("recovery-email-verified-c3618d")}</p>}
        <p className="owner-feedback" role="status" aria-live="polite">{feedback}</p>
      </main>
      {shareOpen && <ResponsiveDialog title={t("owner-share-dialog-title")} description={t("the-link-is-public-their-messages-stay-b3701e")} onClose={() => setShareOpen(false)} className="owner-share-dialog">
        <div className="owner-public-link">
          <div className="owner-public-link-row"><input readOnly aria-label={t("public-street-link-to-copy-a0b67d")} value={publicUrl} dir="ltr" onFocus={(event) => event.currentTarget.select()} /><CopyButton value={publicUrl} label={t("copy-link-2f84ee")} /></div>
          <SharePublicLink url={publicUrl} />
          <button className="secondary-link" type="button" onClick={async () => { try { await downloadStreetShareImage({ ownerName, url: publicUrl, locale, customization: savedCustomization }); setShareImageStatus(t("create-image-saved")); } catch { setShareImageStatus(t("create-image-failed")); } }}>{t("create-save-image")}</button>
          <span className="copy-feedback" role="status">{shareImageStatus}</span>
        </div>
      </ResponsiveDialog>}
      {inboxOpen && <ResponsiveDialog title={t("owner-inbox-dialog-title")} description={ramadanAvailable ? t("owner-inbox-dialog-description") : lockCopy} onClose={() => setInboxOpen(false)} className="owner-inbox-dialog" backdropClassName="owner-inbox-backdrop">
        {!ramadanAvailable ? (
          <><div className="locked-messages"><span className="locked-illustration" aria-hidden="true">☾</span><strong>{t("kind-words-are-waiting-for-you-028dc9")}</strong><p>{lockCopy}</p><span className="locked-count">{new Intl.NumberFormat(locale).format(previews.length)} {t("locked-decorations-4e5367")}</span></div>
          <div className="owner-message-list owner-preview-list" aria-label={t("decorations-in-your-street-340c38")}>
            {previews.map((item) => <div className="owner-message-item" key={item.id}><span className="owner-message-ornament" aria-hidden="true">{item.type === "lantern" ? "♙" : item.type === "crescent" ? "☾" : item.type === "heart" ? "♥" : item.type === "drum" ? "◉" : item.type === "bunting" ? "⚑" : "★"}</span><span><strong><bdi dir="auto">{item.isAnonymous || !item.senderName ? t("anonymous-message-5f3a7d") : item.senderName}</bdi></strong><small>{lockCopy}</small></span></div>)}
          </div></>
        ) : messagesLoading ? (
          <div className="empty-messages" role="status">{t("loading-your-friends-messages-e4baa5")}</div>
        ) : messagesError ? (
          <div className="empty-messages" role="alert">{t("we-couldn-t-load-your-messages-refresh-4f9971")}</div>
        ) : messages.length === 0 ? (
          <div className="empty-messages"><strong>{t("no-decorations-yet-fb5de1")}</strong><p>{t("when-someone-hangs-a-decoration-you-ll-e576ea")}</p></div>
        ) : (
          <div className="owner-message-list" aria-label={t("decoration-messages-6dd359")}>
            {messages.map((message) => <button className={`owner-message-item ${message.openedAt ? "is-opened" : ""}`} type="button" key={message.id} onClick={() => { returnMessageFocusToInbox.current = true; setInboxOpen(false); void openMessage(message); }}>
              <span className="owner-message-ornament" aria-hidden="true">{message.type === "lantern" ? "♙" : message.type === "crescent" ? "☾" : message.type === "heart" ? "♥" : message.type === "drum" ? "◉" : message.type === "bunting" ? "⚑" : "★"}</span>
              <span><strong>{message.isAnonymous ? t("anonymous-message-5f3a7d") : <>{t("from-3f6605")} <bdi dir="auto">{message.senderName}</bdi></>}</strong><small>{message.openedAt ? t("read-852b43") : t("new-message-select-to-open-abf90e")}</small></span>
              <span aria-hidden="true">←</span>
            </button>)}
          </div>
        )}
      </ResponsiveDialog>}
      {customizationOpen && <div className="customization-backdrop" role="presentation" onMouseDown={(event) => {
        if (event.currentTarget === event.target) closeCustomization();
      }}>
        <aside className="customization-panel" role="dialog" aria-modal="true" aria-labelledby="customization-title">
          <div className="customization-heading"><div><p className="eyebrow">{t("customize-your-hara")}</p><h2 id="customization-title">{t("appearance")}</h2></div><button type="button" className="dialog-close" aria-label={t("close-message-67a95a")} onClick={() => closeCustomization()}>×</button></div>
          <p className="customization-preview-copy">{t("customization-preview")}</p>
          <label className="customization-field"><span>{t("building-colors")}</span><select value={customization.buildingPalette} onChange={(event) => setCustomization((value) => ({ ...value, buildingPalette: event.target.value as StreetCustomization["buildingPalette"] }))}><option value="sand">{t("sand-palette")}</option><option value="terracotta">{t("terracotta-palette")}</option><option value="blue">{t("blue-palette")}</option></select></label>
          <label className="customization-field"><span>{t("facade-details")}</span><select value={customization.facadeStyle} onChange={(event) => setCustomization((value) => ({ ...value, facadeStyle: event.target.value as StreetCustomization["facadeStyle"] }))}><option value="arches">{t("arched-facades")}</option><option value="mashrabiya">{t("mashrabiya-facades")}</option><option value="rooftops">{t("rooftop-facades")}</option></select></label>
          <label className="customization-field"><span>{t("atmosphere")}</span><select value={customization.atmosphere} onChange={(event) => setCustomization((value) => ({ ...value, atmosphere: event.target.value as StreetCustomization["atmosphere"] }))}><option value="sunset">{t("sunset-atmosphere")}</option><option value="night">{t("night-atmosphere")}</option><option value="suhoor">{t("suhoor-atmosphere")}</option></select></label>
          <label className="customization-field"><span>{t("personal-character")}</span><select value={customization.characterPreset} onChange={(event) => setCustomization((value) => ({ ...value, characterPreset: event.target.value as StreetCustomization["characterPreset"] }))}><option value="none">{t("no-character")}</option><option value="mesaharaty">{t("mesaharaty-character")}</option><option value="lantern-carrier">{t("lantern-carrier-character")}</option><option value="neighbor">{t("neighbor-character")}</option><option value="storyteller">{t("storyteller-character")}</option></select></label>
          {customization.characterPreset !== "none" && <label className="customization-field"><span>{t("outfit-color")}</span><select value={customization.characterColor} onChange={(event) => setCustomization((value) => ({ ...value, characterColor: event.target.value as StreetCustomization["characterColor"] }))}><option value="gold">{t("sand-palette")}</option><option value="terracotta">{t("terracotta-palette")}</option><option value="emerald">{t("emerald-outfit")}</option><option value="blue">{t("blue-palette")}</option></select></label>}
          <div className="customization-actions"><button type="button" className="primary-button" disabled={customizationPending} onClick={async () => {
            setCustomizationPending(true);
            try {
              const response = await fetch("/api/me/street", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(customization) });
              if (!response.ok) throw new Error("Save failed");
              setSavedCustomization(customization);
              closeCustomization(false);
              setFeedback(t("customization-saved"));
            } catch { setFeedback(t("customization-failed")); }
            finally { setCustomizationPending(false); }
          }}>{customizationPending ? t("sending-cf7655") : t("save-customization")}</button><button type="button" className="secondary-link" onClick={() => closeCustomization()}>{t("cancel-customization")}</button><button type="button" className="reset-customization" onClick={() => setCustomization(defaultStreetCustomization)}>{t("reset-customization")}</button></div>
        </aside>
      </div>}
      {activeMessage && <ResponsiveDialog title={activeMessage.isAnonymous ? t("anonymous-message-5f3a7d") : <>{t("message-from-8bfd0d")} <bdi dir="auto">{activeMessage.senderName}</bdi></>} description={sequenceIndex !== null ? t("eid-message-progress", { current: sequenceIndex + 1, total: eidMessages.length }) : t("this-message-is-private-to-the-street--0fa5cf")} onClose={closeActiveMessage} className="owner-message-dialog">
        <p className="owner-private-message" dir="auto">{activeMessage.message}</p>
        {sequenceIndex !== null && <button type="button" className="primary-button owner-eid-next" onClick={() => void nextEidMessage()}>{sequenceIndex + 1 >= eidMessages.length ? t("finish-eid-decorations") : t("next-eid-decoration")}</button>}
        <button type="button" className="danger-link" onClick={() => void removeMessage()} disabled={pending}>{t("delete-decoration-and-message-cd95ec")}</button>
      </ResponsiveDialog>}
    </div>
  );
}
