"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { PublicDecoration } from "@/lib/demo/public-street";
import type { OrnamentType } from "@/lib/scene/slots";
import { SiteHeader } from "@/components/product/SiteHeader";
import { localePath, translate } from "@/lib/i18n";
import { useLocale } from "@/lib/i18n/use-locale";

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
  onDecorationSelect,
  onLanguageSwitch,
}: {
  mode?: SceneExperienceMode;
  ownerName?: string;
  decorationCount?: number;
  ornaments?: PublicDecoration[];
  onDecorationSelect?: (slotId: string) => void;
  onLanguageSwitch?: () => boolean;
}) {
  const locale = useLocale();
  const en = locale === "en";
  const t = (ar: string, english: string) => translate(locale, ar, english);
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
    ? t("اختار زينة وسيب لصاحبة الحارة كلمة حلوة.", "Choose a decoration and leave a kind message for the street's owner.")
    : mode === "owner"
      ? t("لفّ في حارتك وشوف قد إيه بقت منوّرة.", "Look around your street and see how bright it has become.")
      : t("اعمل حارتك الرمضانية، شارك رابطها مع أصحابك، وخليهم يعلّقوا زينة برسائل خاصة.", "Explore the street, then create your own and invite friends to decorate it with private messages.");

  return (
    <main className={`page-shell scene-experience scene-mode-${mode}`}>
      <SiteHeader onLanguageSwitch={onLanguageSwitch} />

      <section className="intro" id="home">
        <p className="eyebrow"><span /> {t("ليلة من ليالي حارتنا", "A Ramadan night in our street")} <span /></p>
        <h1>{mode === "showcase" ? t("كل زينة وراها حكاية", "Every decoration tells a story") : mode === "guest" ? <>{t("حارة", "The street of")} <bdi dir="auto">{ownerName}</bdi> {t("مستنياك", "is waiting for you")}</> : <>{t("حارتك بتكبر بمحبتهم يا", "Your street shines brighter with friends,")} <bdi dir="auto">{ownerName}</bdi></>}</h1>
        <p className="intro-copy">{introCopy}</p>
        {mode === "showcase" && (
          <div className="landing-actions">
            <Link className="primary-button" href={localePath(locale, "/create")}>{t("اعمل حارتك", "Create your street")} <span aria-hidden="true">←</span></Link>
            <Link className="secondary-link" href={localePath(locale, "/access")}>{t("عندك حارة؟ ادخل بكودك", "Have a street? Enter your code")}</Link>
          </div>
        )}
      </section>

      <section className="scene-card" aria-label={en ? `Interactive street of ${ownerName}` : `حارة ${ownerName} التفاعلية`}>
        <div className="scene-topline">
          <div className="street-title"><span className="street-pin" aria-hidden="true">✦</span><span>{t("حارة", "Street of")} <bdi dir="auto">{ownerName}</bdi></span><span className="street-separator">·</span><span className="street-count">{new Intl.NumberFormat(locale).format(decorationCount)} {t("زينات", "decorations")}</span></div>
          <div className="scene-top-actions">
            {mode === "showcase" && <button className="capacity-toggle" type="button" aria-pressed={fullCapacity} onClick={() => setFullCapacity((value) => !value)}>{fullCapacity ? t("عرض عادي", "Normal view") : t("املا الحارة", "Fill the street")}</button>}
            <span className="scene-season">{t("ليالي رمضان", "Ramadan nights")}</span>
          </div>
        </div>
        <div className="canvas-stage">
          {webglAvailable === false ? (
            <div className="fallback-wrap">
              <ScenePoster label="" />
              <div className="fallback-message"><span className="fallback-glyph">☾</span><strong>{t("الحارة مستنياك", "The street is waiting")}</strong><span>{t("المتصفح ده مشغّلش المشهد التفاعلي، بس تقدر تشوف الزينة من هنا.", "Your browser couldn't load the interactive scene, but you can still see the decorations here.")}</span><button type="button" onClick={() => { setWebglAvailable(true); setRetryKey((key) => key + 1); }}>{t("جرّب تاني", "Try again")}</button></div>
            </div>
          ) : (
            <SceneCanvas
              onOrnamentClick={selectOrnament}
              onFallback={() => setWebglAvailable(false)}
              fullCapacity={fullCapacity}
              ornaments={ornaments}
              locale={locale}
              key={retryKey}
            />
          )}
          <div className="scene-vignette" aria-hidden="true" />
          <div className="drag-hint"><span className="drag-arrows" aria-hidden="true">↔</span> {t("اسحب واكتشف", "Drag to explore")}</div>
        </div>
        <div className="scene-controls">
          <div className="orbit-controls" aria-label={t("تحريك الحارة", "Rotate the street")}>
            <button type="button" aria-label={t("لف الحارة لليمين", "Rotate right")} onClick={() => window.dispatchEvent(new CustomEvent("scene-rotate", { detail: 0.55 }))}>←</button>
            <button type="button" aria-label={t("إرجاع الحارة لوضع البداية", "Reset rotation")} onClick={() => window.dispatchEvent(new Event("scene-reset"))}><span aria-hidden="true">⟳</span></button>
            <button type="button" aria-label={t("لف الحارة للشمال", "Rotate left")} onClick={() => window.dispatchEvent(new CustomEvent("scene-rotate", { detail: -0.55 }))}>→</button>
          </div>
          <span className="control-copy">{t("حرّك الحارة", "Rotate the street")}</span>
        </div>
      </section>

      <section className="ornament-strip" aria-label={mode === "guest" ? t("اختار زينة تبعتها", "Choose a decoration to send") : t("اختار زينة", "Choose a decoration")}>
        <span className="strip-label">{mode === "guest" ? t("اختار زينتك", "Choose your decoration") : t("زينة من حارتنا", "Decorations in our street")}</span>
        <div className="ornament-options">
          {visibleOrnaments.map((ornament, index) => <button key={ornament.slot} ref={index === 0 ? returnFocusRef : undefined} className={`ornament-option ornament-${ornament.className}`} onClick={() => selectOrnament(ornament.slot)} aria-label={`${mode === "guest" ? t("اختار زينة", "Choose") : t("افتح زينة", "Open")} ${en ? ornament.enLabel : ornament.label}`}>
            <span aria-hidden="true">{ornament.mark}</span><small>{en ? ornament.enLabel : ornament.label}</small>
          </button>)}
        </div>
      </section>

      {mode === "showcase" && (
        <div className="landing-quiet-links"><Link href={localePath(locale, "/recover")}>{t("نسيت كودك؟ استرجعه بالإيميل", "Forgot your code? Recover it by email")}</Link></div>
      )}

      {mode === "guest" && (
        <div className="street-actions">
          <button className="primary-button" type="button" onClick={() => selectOrnament("v1-rope-a-02")}>{t("علّق زينة", "Hang a decoration")} <span aria-hidden="true">✦</span></button>
          <Link className="secondary-link" href={localePath(locale, "/create")}>{t("اعمل حارتك أنت كمان", "Create your own street")}</Link>
        </div>
      )}

      {messageOpen && (
        <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeMessage(); }}>
          <section className="message-dialog" role="dialog" aria-modal="true" aria-labelledby="message-title" aria-describedby="message-body">
            <button className="dialog-close" ref={closeRef} onClick={closeMessage} aria-label={t("إغلاق الرسالة", "Close message")}>×</button>
            <span className="message-lantern" aria-hidden="true">✦</span>
            <p className="dialog-kicker">{t("معاينة شكل الرسالة", "Sample message")}</p>
            <h2 id="message-title">{t("رمضان كريم يا أمينة", "Ramadan Mubarak, Amina")}</h2>
            <p id="message-body">{t("ربنا يجعل أيامك كلها نور وفرحة، وتفضلي دايمًا منوّرة حارتنا.", "Wishing you bright, joyful days and a street full of love.")}</p>
            <span className="message-signature">{t("— جارتك أم نور", "— Your neighbor")}</span>
            <button className="dialog-done" onClick={closeMessage}>{t("تسلمي يا حبيبتي", "Thank you")}</button>
          </section>
        </div>
      )}
    </main>
  );
}

function ScenePoster({ label }: { label: string }) {
  const locale = useLocale();
  return (
    <div className="scene-poster" role="img" aria-label={translate(locale, "رسم مبسط لحارة مصرية مضاءة في ليلة رمضان", "Illustration of a warmly lit Egyptian street on a Ramadan night")}>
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
  const locale = useLocale();
  return <ScenePoster label={translate(locale, "بنجهز الحارة…", "Preparing the street…")} />;
}
