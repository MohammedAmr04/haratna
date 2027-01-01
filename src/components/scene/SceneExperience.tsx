"use client";

import { localePath } from "@/lib/i18n";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { PublicDecoration } from "@/lib/demo/public-street";
import type { StreetCustomization } from "@/lib/scene/customization";
import { defaultStreetCustomization } from "@/lib/scene/customization";
import { decorationCapacity, sceneSlots } from "@/lib/scene/slots";
import { SiteHeader } from "@/components/product/SiteHeader";
import { useLocale, useTranslations } from "next-intl";

const SceneCanvas = dynamic(() => import("./StreetScene").then((module) => module.StreetScene), {
  ssr: false,
  loading: () => <SceneLoading />,
});

const ornamentChoices = [
  { label: "فانوس", enLabel: "Lantern", mark: "♙", className: "lantern", slot: "v1-rope-a-02" },
  { label: "نجمة", enLabel: "Star", mark: "★", className: "star", slot: "v1-rope-a-04" },
  { label: "قلب", enLabel: "Heart", mark: "♥", className: "heart", slot: "v1-rope-a-06" },
  { label: "هلال", enLabel: "Crescent", mark: "☾", className: "crescent", slot: "v1-rope-a-08" },
  { label: "طبلة", enLabel: "Drum", mark: "◉", className: "drum", slot: "v1-rope-a-10" },
  { label: "زينة", enLabel: "Bunting", mark: "⚑", className: "bunting", slot: "v1-rope-a-12" },
];

const sampleMessageTitles = [
  "sample-message-title-1",
  "sample-message-title-2",
  "sample-message-title-3",
  "sample-message-title-4",
  "sample-message-title-5",
  "sample-message-title-6",
] as const;
const sampleMessageBodies = [
  "sample-message-body-1",
  "sample-message-body-2",
  "sample-message-body-3",
  "sample-message-body-4",
  "sample-message-body-5",
  "sample-message-body-6",
] as const;

export type SceneExperienceMode = "showcase" | "guest" | "owner";

export default function SceneExperience({
  mode = "showcase",
  ownerName = "brazilyy",
  decorationCount = 6,
  ornaments,
  ornamentNames,
  customization = defaultStreetCustomization,
  onDecorationSelect,
  onCustomize,
  onLanguageSwitch,
}: {
  mode?: SceneExperienceMode;
  ownerName?: string;
  decorationCount?: number;
  ornaments?: (PublicDecoration & { openedAt?: Date | null })[];
  ornamentNames?: Record<string, string>;
  customization?: StreetCustomization;
  onDecorationSelect?: (slotId: string) => void;
  onCustomize?: (trigger: HTMLButtonElement) => void;
  onLanguageSwitch?: () => boolean;
}) {
  const locale = useLocale();
  const t = useTranslations("copy");
  const en = locale === "en";
  const [messageOpen, setMessageOpen] = useState(false);
  const [sampleMessageIndex, setSampleMessageIndex] = useState(0);
  const [webglAvailable, setWebglAvailable] = useState<boolean | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [fullCapacity, setFullCapacity] = useState(false);
  const returnFocusRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!messageOpen) return;
    closeRef.current?.focus();
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMessageOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [messageOpen]);

  const closeMessage = () => {
    setMessageOpen(false);
    window.setTimeout(() => returnFocusRef.current?.focus(), 0);
  };

  const selectOrnament = (slotId: string) => {
    if (mode === "showcase") {
      const index = sceneSlots.findIndex((slot) => slot.id === slotId);
      if (index >= 0) setSampleMessageIndex(index % sampleMessageBodies.length);
      setMessageOpen(true);
    }
    else onDecorationSelect?.(slotId);
  };

  const introCopy = mode === "guest"
    ? t("choose-a-decoration-and-leave-a-kind-m-1f7267")
    : mode === "owner"
      ? t("look-around-your-street-and-see-how-br-b56b8c")
      : t("explore-the-street-then-create-your-ow-bae5b6");

  return (
    <main className={`page-shell scene-experience scene-mode-${mode}`}>
      <SiteHeader onLanguageSwitch={onLanguageSwitch} />

      <section className="intro" id="home">
        <p className="eyebrow"><span /> {t("a-ramadan-night-in-our-street-1386cc")} <span /></p>
        <h1>{mode === "showcase" ? t("every-decoration-tells-a-story-19c1a8") : mode === "guest" ? <>{t("the-street-of-bc1ec3")} <bdi dir="auto">{ownerName}</bdi> {t("is-waiting-for-you-dc3fcf")}</> : <>{t("your-street-shines-brighter-with-frien-90bf66")} <bdi dir="auto">{ownerName}</bdi></>}</h1>
        <p className="intro-copy">{introCopy}</p>
        {mode === "guest" && (
          <div className="street-actions guest-street-actions">
            <button className="primary-button" type="button" onClick={() => selectOrnament("v1-rope-a-02")}>{t("hang-a-decoration-ceffee")}</button>
            <Link className="secondary-link" href={localePath(locale, "/create")}>{t("create-your-own-street-951684")}</Link>
          </div>
        )}
        {mode === "showcase" && (
          <div className="landing-actions">
            <Link className="primary-button" href={localePath(locale, "/create")}>{t("create-your-street-7da5dc")} <span aria-hidden="true">←</span></Link>
            <Link className="secondary-link" href={localePath(locale, "/access")}>{t("have-a-street-enter-your-code-40d478")}</Link>
          </div>
        )}
        {mode === "showcase" && <div className="landing-quiet-links"><Link href={localePath(locale, "/recover")}>{t("forgot-your-code-recover-it-by-email-07d609")}</Link></div>}
      </section>

      <section className="scene-card" aria-label={en ? `Interactive street of ${ownerName}` : `حارة ${ownerName} التفاعلية`}>
        <div className="scene-topline">
          <div className="street-title"><span className="street-name">{t("street-of-846307")} <bdi dir="auto">{ownerName}</bdi></span><span className="street-count">{new Intl.NumberFormat(locale).format(mode === "showcase" && fullCapacity ? decorationCapacity : decorationCount)} {t("decorations-0a374f")}</span></div>
          <div className="scene-top-actions">
            {mode === "showcase" && <button className="capacity-toggle" type="button" aria-pressed={fullCapacity} onClick={() => setFullCapacity((value) => !value)}>{fullCapacity ? t("normal-view-cf30c9") : t("fill-the-street-aa2749")}</button>}
            <span className="scene-season">{t("ramadan-nights-d97c0e")}</span>
          </div>
        </div>
        <div className="canvas-stage">
          {webglAvailable === false ? (
            <div className="fallback-wrap">
              <ScenePoster label="" />
              <div className="fallback-message"><span className="fallback-glyph">☾</span><strong>{t("the-street-is-waiting-7afc26")}</strong><span>{t("your-browser-couldn-t-load-the-interac-fefc07")}</span><button type="button" onClick={() => { setWebglAvailable(true); setRetryKey((key) => key + 1); }}>{t("try-again-042c86")}</button></div>
            </div>
          ) : (
            <SceneCanvas
              onOrnamentClick={selectOrnament}
              onFallback={() => setWebglAvailable(false)}
              fullCapacity={fullCapacity}
              ornaments={ornaments}
              ornamentNames={ornamentNames}
              customization={customization}
              locale={locale}
              key={retryKey}
            />
          )}
          <div className="scene-vignette" aria-hidden="true" />
          {mode === "owner" && <button className="customize-button" type="button" onClick={(event) => onCustomize?.(event.currentTarget)}>{t("customize-your-hara")}</button>}
          <div className="drag-hint"><span className="drag-arrows" aria-hidden="true">↔</span> {t("drag-to-explore-ccb71b")}</div>
        </div>
      </section>

      {mode !== "owner" && <section className="ornament-strip" aria-label={mode === "guest" ? t("choose-a-decoration-to-send-68a86b") : t("choose-a-decoration-9c889e")}>
        <span className="strip-label">{mode === "guest" ? t("choose-your-decoration-f27a0a") : t("decorations-in-our-street-e3633a")}</span>
        <div className="ornament-options">
          {ornamentChoices.map((ornament, index) => <button key={ornament.slot} ref={index === 0 ? returnFocusRef : undefined} className={`ornament-option ornament-${ornament.className}`} onClick={() => selectOrnament(ornament.slot)} aria-label={`${mode === "guest" ? t("choose-78b7c9") : t("open-cf9b77")} ${en ? ornament.enLabel : ornament.label}`}>
            <span aria-hidden="true">{ornament.mark}</span><small>{en ? ornament.enLabel : ornament.label}</small>
          </button>)}
        </div>
      </section>}

      {messageOpen && (
        <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeMessage(); }}>
          <section className="message-dialog" role="dialog" aria-modal="true" aria-labelledby="message-title" aria-describedby="message-body">
            <button className="dialog-close" ref={closeRef} onClick={closeMessage} aria-label={t("close-message-67a95a")}>×</button>
            <p className="dialog-kicker">{t("sample-message-25ca5e")}</p>
            <h2 id="message-title">{t(sampleMessageTitles[sampleMessageIndex])}</h2>
            <p id="message-body">{t(sampleMessageBodies[sampleMessageIndex])}</p>
            <span className="message-signature">{t("your-neighbor-ce6d55")}</span>
            <button className="dialog-done" onClick={closeMessage}>{t("thank-you-6b50e3")}</button>
          </section>
        </div>
      )}
    </main>
  );
}

function ScenePoster({ label }: { label: string }) {
  const t = useTranslations("copy");
  return (
    <div className="scene-poster" role="img" aria-label={t("illustration-of-a-warmly-lit-egyptian--bff4b3")}>
      <div className="poster-crescent" aria-hidden="true">☾</div>
      <div className="poster-roof poster-roof-a" />
      <div className="poster-roof poster-roof-b" />
      <div className="poster-house poster-house-a"><i /><i /><i /></div>
      <div className="poster-house poster-house-b"><i /><i /><i /></div>
      <div className="poster-house poster-house-c"><i /><i /></div>
      <div className="poster-rope"><b>♙</b><b>♧</b><b>☾</b><b>♧</b><b>♙</b></div>
      <div className="poster-ground" />
      <span className="poster-label">{label}</span>
    </div>
  );
}

function SceneLoading() {
  const t = useTranslations("copy");
  return <ScenePoster label={t("preparing-the-street-55c3df")} />;
}
