"use client";

import { localePath } from "@/lib/i18n";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { PublicDecoration } from "@/lib/demo/public-street";
import type { OrnamentType } from "@/lib/scene/slots";
import type { StreetCustomization } from "@/lib/scene/customization";
import { defaultStreetCustomization } from "@/lib/scene/customization";
import { SiteHeader } from "@/components/product/SiteHeader";
import { useLocale, useTranslations } from "next-intl";

const SceneCanvas = dynamic(() => import("./StreetScene").then((module) => module.StreetScene), {
  ssr: false,
  loading: () => <SceneLoading />,
});

const ornamentChoices = [
  { label: "فانوس", enLabel: "Lantern", mark: "♙", className: "lantern", slot: "v1-rope-a-02" },
  { label: "نجمة", enLabel: "Star", mark: "✦", className: "star", slot: "v1-rope-a-04" },
  { label: "قلب", enLabel: "Heart", mark: "♥", className: "heart", slot: "v1-rope-a-06" },
  { label: "هلال", enLabel: "Crescent", mark: "☾", className: "crescent", slot: "v1-rope-a-08" },
  { label: "طبلة", enLabel: "Drum", mark: "◉", className: "drum", slot: "v1-rope-a-10" },
  { label: "زينة", enLabel: "Bunting", mark: "⚑", className: "bunting", slot: "v1-rope-a-12" },
];

const ornamentLabel: Record<OrnamentType, { label: string; enLabel: string; mark: string; className: string }> = {
  lantern: { label: "فانوس", enLabel: "Lantern", mark: "♙", className: "lantern" },
  crescent: { label: "هلال", enLabel: "Crescent", mark: "☾", className: "crescent" },
  star: { label: "نجمة", enLabel: "Star", mark: "✦", className: "star" },
  bunting: { label: "زينة", enLabel: "Bunting", mark: "⚑", className: "bunting" },
  heart: { label: "قلب", enLabel: "Heart", mark: "♥", className: "heart" },
  drum: { label: "طبلة", enLabel: "Drum", mark: "◉", className: "drum" },
};

export type SceneExperienceMode = "showcase" | "guest" | "owner";

export default function SceneExperience({
  mode = "showcase",
  ownerName = "أمينة",
  decorationCount = 6,
  ornaments,
  customization = defaultStreetCustomization,
  onDecorationSelect,
  onCustomize,
  onLanguageSwitch,
}: {
  mode?: SceneExperienceMode;
  ownerName?: string;
  decorationCount?: number;
  ornaments?: (PublicDecoration & { openedAt?: Date | null })[];
  customization?: StreetCustomization;
  onDecorationSelect?: (slotId: string) => void;
  onCustomize?: (trigger: HTMLButtonElement) => void;
  onLanguageSwitch?: () => boolean;
}) {
  const locale = useLocale();
  const t = useTranslations("copy");
  const en = locale === "en";
  const [messageOpen, setMessageOpen] = useState(false);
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
    if (mode === "showcase") setMessageOpen(true);
    else onDecorationSelect?.(slotId);
  };
  const visibleOrnaments = mode === "owner" ? (ornaments ?? []).map((item) => ({ ...ornamentLabel[item.type], slot: item.slotId })) : ornamentChoices;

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
          <div className="street-title"><span className="street-pin" aria-hidden="true">✦</span><span>{t("street-of-846307")} <bdi dir="auto">{ownerName}</bdi></span><span className="street-separator">·</span><span className="street-count">{new Intl.NumberFormat(locale).format(decorationCount)} {t("decorations-0a374f")}</span></div>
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
              customization={customization}
              locale={locale}
              key={retryKey}
            />
          )}
          <div className="scene-vignette" aria-hidden="true" />
          {mode === "owner" && <button className="customize-button" type="button" onClick={(event) => onCustomize?.(event.currentTarget)}>{t("customize-your-hara")} <span aria-hidden="true">✦</span></button>}
          <div className="drag-hint"><span className="drag-arrows" aria-hidden="true">↔</span> {t("drag-to-explore-ccb71b")}</div>
        </div>
        <div className="scene-controls">
          <div className="orbit-controls" aria-label={t("rotate-the-street-2c3848")}>
            <button type="button" aria-label={t("rotate-right-b75f23")} onClick={() => window.dispatchEvent(new CustomEvent("scene-rotate", { detail: 0.55 }))}>←</button>
            <button type="button" aria-label={t("reset-rotation-8a07f5")} onClick={() => window.dispatchEvent(new Event("scene-reset"))}><span aria-hidden="true">⟳</span></button>
            <button type="button" aria-label={t("rotate-left-6f72f3")} onClick={() => window.dispatchEvent(new CustomEvent("scene-rotate", { detail: -0.55 }))}>→</button>
          </div>
          <span className="control-copy">{t("rotate-the-street-2c3848")}</span>
        </div>
      </section>

      <section className="ornament-strip" aria-label={mode === "guest" ? t("choose-a-decoration-to-send-68a86b") : t("choose-a-decoration-9c889e")}>
        <span className="strip-label">{mode === "guest" ? t("choose-your-decoration-f27a0a") : t("decorations-in-our-street-e3633a")}</span>
        <div className="ornament-options">
          {visibleOrnaments.map((ornament, index) => <button key={ornament.slot} ref={index === 0 ? returnFocusRef : undefined} className={`ornament-option ornament-${ornament.className}`} onClick={() => selectOrnament(ornament.slot)} aria-label={`${mode === "guest" ? t("choose-78b7c9") : t("open-cf9b77")} ${en ? ornament.enLabel : ornament.label}`}>
            <span aria-hidden="true">{ornament.mark}</span><small>{en ? ornament.enLabel : ornament.label}</small>
          </button>)}
        </div>
      </section>

      {mode === "guest" && (
        <div className="street-actions">
          <button className="primary-button" type="button" onClick={() => selectOrnament("v1-rope-a-02")}>{t("hang-a-decoration-ceffee")} <span aria-hidden="true">✦</span></button>
          <Link className="secondary-link" href={localePath(locale, "/create")}>{t("create-your-own-street-951684")}</Link>
        </div>
      )}

      {messageOpen && (
        <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeMessage(); }}>
          <section className="message-dialog" role="dialog" aria-modal="true" aria-labelledby="message-title" aria-describedby="message-body">
            <button className="dialog-close" ref={closeRef} onClick={closeMessage} aria-label={t("close-message-67a95a")}>×</button>
            <span className="message-lantern" aria-hidden="true">✦</span>
            <p className="dialog-kicker">{t("sample-message-25ca5e")}</p>
            <h2 id="message-title">{t("ramadan-mubarak-amina-c418ef")}</h2>
            <p id="message-body">{t("wishing-you-bright-joyful-days-and-a-s-ff0203")}</p>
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
      <div className="poster-stars" aria-hidden="true">✦　　 ·　　✧　　　 ·　 ✦</div>
      <div className="poster-crescent" aria-hidden="true">☾</div>
      <div className="poster-roof poster-roof-a" />
      <div className="poster-roof poster-roof-b" />
      <div className="poster-house poster-house-a"><i /><i /><i /></div>
      <div className="poster-house poster-house-b"><i /><i /><i /></div>
      <div className="poster-house poster-house-c"><i /><i /></div>
      <div className="poster-rope"><b>✦</b><b>♧</b><b>☾</b><b>♧</b><b>✦</b></div>
      <div className="poster-ground" />
      <span className="poster-label">{label}</span>
    </div>
  );
}

function SceneLoading() {
  const t = useTranslations("copy");
  return <ScenePoster label={t("preparing-the-street-55c3df")} />;
}
