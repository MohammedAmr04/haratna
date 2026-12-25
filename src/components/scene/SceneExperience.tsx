"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { PublicDecoration } from "@/lib/demo/public-street";
import type { OrnamentType } from "@/lib/scene/slots";
import { SiteHeader } from "@/components/product/SiteHeader";

const SceneCanvas = dynamic(() => import("./StreetScene").then((module) => module.StreetScene), {
  ssr: false,
  loading: () => <ScenePoster label="بنجهز الحارة…" />,
});

const ornamentChoices = [
  { label: "فانوس", mark: "♙", className: "lantern", slot: "v1-rope-a-02" },
  { label: "نجمة", mark: "✦", className: "star", slot: "v1-rope-a-04" },
  { label: "قلب", mark: "♥", className: "heart", slot: "v1-rope-a-06" },
  { label: "هلال", mark: "☾", className: "crescent", slot: "v1-rope-a-08" },
  { label: "طبلة", mark: "◉", className: "drum", slot: "v1-rope-a-10" },
  { label: "زينة", mark: "⚑", className: "bunting", slot: "v1-rope-a-12" },
];

const ornamentLabel: Record<OrnamentType, { label: string; mark: string; className: string }> = {
  lantern: { label: "فانوس", mark: "♙", className: "lantern" },
  crescent: { label: "هلال", mark: "☾", className: "crescent" },
  star: { label: "نجمة", mark: "✦", className: "star" },
  bunting: { label: "زينة", mark: "⚑", className: "bunting" },
  heart: { label: "قلب", mark: "♥", className: "heart" },
  drum: { label: "طبلة", mark: "◉", className: "drum" },
};

export type SceneExperienceMode = "showcase" | "guest" | "owner";

export default function SceneExperience({
  mode = "showcase",
  ownerName = "أمينة",
  decorationCount = 6,
  ornaments,
  onDecorationSelect,
}: {
  mode?: SceneExperienceMode;
  ownerName?: string;
  decorationCount?: number;
  ornaments?: PublicDecoration[];
  onDecorationSelect?: (slotId: string) => void;
}) {
  const [messageOpen, setMessageOpen] = useState(false);
  const [webglAvailable, setWebglAvailable] = useState<boolean | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [fullCapacity, setFullCapacity] = useState(false);
  const returnFocusRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const checkFrame = window.requestAnimationFrame(() => {
      try {
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("webgl2") || canvas.getContext("webgl");
        setWebglAvailable(Boolean(context));
        context?.getExtension("WEBGL_lose_context")?.loseContext();
      } catch {
        setWebglAvailable(false);
      }
    });
    return () => window.cancelAnimationFrame(checkFrame);
  }, [retryKey]);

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

  const introTitle = mode === "guest"
    ? `حارة ${ownerName} مستنياك`
    : mode === "owner"
      ? `حارتك بتكبر بمحبتهم يا ${ownerName}`
      : "كل زينة وراها حكاية";
  const introCopy = mode === "guest"
    ? "اختار زينة وسيب لصاحبة الحارة كلمة حلوة."
    : mode === "owner"
      ? "لفّ في حارتك وشوف قد إيه بقت منوّرة."
      : "لفّ في الحارة واكتشف زينة أصحابنا ورسائلهم.";

  return (
    <main className={`page-shell scene-experience scene-mode-${mode}`}>
      <SiteHeader />

      <section className="intro" id="home">
        <p className="eyebrow"><span /> ليلة من ليالي حارتنا <span /></p>
        <h1>{introTitle.split(" ").map((part, index) => <span key={`${part}-${index}`}>{index > 0 ? " " : ""}{index === introTitle.split(" ").length - 1 && mode === "showcase" ? <em>{part}</em> : part}</span>)}</h1>
        <p className="intro-copy">{introCopy}</p>
        {mode === "showcase" && (
          <div className="landing-actions">
            <Link className="primary-button" href="/create">اعمل حارتك <span aria-hidden="true">←</span></Link>
            <Link className="secondary-link" href="/access">عندك حارة؟ ادخل بكودك</Link>
          </div>
        )}
      </section>

      <section className="scene-card" aria-label={`حارة ${ownerName} التفاعلية`}>
        <div className="scene-topline">
          <div className="street-title"><span className="street-pin" aria-hidden="true">✦</span><span>حارة {ownerName}</span><span className="street-separator">·</span><span className="street-count">{new Intl.NumberFormat("ar-EG").format(decorationCount)} زينات</span></div>
          <div className="scene-top-actions">
            {mode === "showcase" && <button className="capacity-toggle" type="button" aria-pressed={fullCapacity} onClick={() => setFullCapacity((value) => !value)}>{fullCapacity ? "عرض عادي" : "املا الحارة"}</button>}
            <span className="scene-season">رمضان ١٤٤٨</span>
          </div>
        </div>
        <div className="canvas-stage">
          {webglAvailable === false ? (
            <div className="fallback-wrap">
              <ScenePoster label="" />
              <div className="fallback-message"><span className="fallback-glyph">☾</span><strong>الحارة مستنياك</strong><span>المتصفح ده مشغّلش المشهد التفاعلي، بس تقدر تشوف الزينة من هنا.</span><button type="button" onClick={() => setRetryKey((key) => key + 1)}>جرّب تاني</button></div>
            </div>
          ) : (
            <SceneCanvas
              onOrnamentClick={selectOrnament}
              onFallback={() => setWebglAvailable(false)}
              fullCapacity={fullCapacity}
              ornaments={ornaments}
              key={retryKey}
            />
          )}
          <div className="scene-vignette" aria-hidden="true" />
          <div className="drag-hint"><span className="drag-arrows" aria-hidden="true">↔</span> اسحب واكتشف</div>
        </div>
        <div className="scene-controls">
          <div className="orbit-controls" aria-label="تحريك الحارة">
            <button type="button" aria-label="لف الحارة لليمين" onClick={() => window.dispatchEvent(new CustomEvent("scene-rotate", { detail: 0.55 }))}>←</button>
            <button type="button" aria-label="إرجاع الحارة لوضع البداية" onClick={() => window.dispatchEvent(new Event("scene-reset"))}><span aria-hidden="true">⟳</span></button>
            <button type="button" aria-label="لف الحارة للشمال" onClick={() => window.dispatchEvent(new CustomEvent("scene-rotate", { detail: -0.55 }))}>→</button>
          </div>
          <span className="control-copy">حرّك الحارة</span>
        </div>
      </section>

      <section className="ornament-strip" aria-label={mode === "guest" ? "اختار زينة تبعتها" : "اختار زينة"}>
        <span className="strip-label">{mode === "guest" ? "اختار زينتك" : "زينة من حارتنا"}</span>
        <div className="ornament-options">
          {visibleOrnaments.map((ornament, index) => <button key={ornament.slot} ref={index === 0 ? returnFocusRef : undefined} className={`ornament-option ornament-${ornament.className}`} onClick={() => selectOrnament(ornament.slot)} aria-label={`${mode === "guest" ? "اختار زينة" : "افتح زينة"} ${ornament.label}`}>
            <span aria-hidden="true">{ornament.mark}</span><small>{ornament.label}</small>
          </button>)}
        </div>
      </section>

      {mode === "showcase" && (
        <div className="landing-quiet-links"><Link href="/s/hara-amina">اتفرّج على حارة أمينة</Link><span>·</span><Link href="/recover">نسيت كودك؟ استرجعه بالإيميل</Link></div>
      )}

      {mode === "guest" && (
        <div className="street-actions">
          <button className="primary-button" type="button" onClick={() => selectOrnament("v1-rope-a-02")}>علّق زينة <span aria-hidden="true">✦</span></button>
          <Link className="secondary-link" href="/create">اعمل حارتك أنت كمان</Link>
        </div>
      )}

      {messageOpen && (
        <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeMessage(); }}>
          <section className="message-dialog" role="dialog" aria-modal="true" aria-labelledby="message-title" aria-describedby="message-body">
            <button className="dialog-close" ref={closeRef} onClick={closeMessage} aria-label="إغلاق الرسالة">×</button>
            <span className="message-lantern" aria-hidden="true">✦</span>
            <p className="dialog-kicker">معاينة شكل الرسالة</p>
            <h2 id="message-title">رمضان كريم يا أمينة</h2>
            <p id="message-body">ربنا يجعل أيامك كلها نور وفرحة، وتفضلي دايمًا منوّرة حارتنا.</p>
            <span className="message-signature">— جارتك أم نور</span>
            <button className="dialog-done" onClick={closeMessage}>تسلمي يا حبيبتي</button>
          </section>
        </div>
      )}
    </main>
  );
}

function ScenePoster({ label }: { label: string }) {
  return (
    <div className="scene-poster" role="img" aria-label="رسم مبسط لحارة مصرية مضاءة في ليلة رمضان">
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
