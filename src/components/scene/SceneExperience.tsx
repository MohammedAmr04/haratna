"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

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

export default function SceneExperience() {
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

  return (
    <main className="page-shell">
      <header className="topbar">
        <a className="wordmark" href="#home" aria-label="حارتنا، الرئيسية">
          <span className="wordmark-mark" aria-hidden="true">ح</span>
          <span>حارتنا</span>
        </a>
        <span className="topbar-note"><span className="tiny-star">✦</span> رمضان بيحلى بناسه</span>
      </header>

      <section className="intro" id="home">
        <p className="eyebrow"><span /> ليلة من ليالي حارتنا <span /></p>
        <h1>كل زينة وراها <em>حكاية</em></h1>
        <p className="intro-copy">لفّ في الحارة واكتشف زينة أصحابنا ورسائلهم.</p>
      </section>

      <section className="scene-card" aria-label="حارة رمضان تفاعلية">
        <div className="scene-topline">
          <div className="street-title"><span className="street-pin" aria-hidden="true">✦</span><span>حارة أمينة</span><span className="street-separator">·</span><span className="street-count">{fullCapacity ? "١٢" : "٦"} زينات</span></div>
          <div className="scene-top-actions"><button className="capacity-toggle" type="button" aria-pressed={fullCapacity} onClick={() => setFullCapacity((value) => !value)}>{fullCapacity ? "عرض عادي" : "املا الحارة"}</button><span className="scene-season">رمضان ١٤٤٨</span></div>
        </div>
        <div className="canvas-stage">
          {webglAvailable === false ? (
            <div className="fallback-wrap">
              <ScenePoster label="" />
              <div className="fallback-message"><span className="fallback-glyph">☾</span><strong>الحارة مستنياك</strong><span>المتصفح ده مشغّلش المشهد التفاعلي، بس تقدر تشوف الزينة من هنا.</span><button type="button" onClick={() => setRetryKey((key) => key + 1)}>جرّب تاني</button></div>
            </div>
          ) : (
            <SceneCanvas onOrnamentClick={() => setMessageOpen(true)} onFallback={() => setWebglAvailable(false)} fullCapacity={fullCapacity} key={retryKey} />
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

      <section className="ornament-strip" aria-label="اختار زينة وشوف رسالتها">
        <span className="strip-label">زينة من حارتنا</span>
        <div className="ornament-options">
          {ornamentChoices.map((ornament, index) => <button key={ornament.slot} ref={index === 0 ? returnFocusRef : undefined} className={`ornament-option ornament-${ornament.className}`} onClick={() => setMessageOpen(true)} aria-label={`افتح رسالة ${ornament.label}`}>
            <span aria-hidden="true">{ornament.mark}</span><small>{ornament.label}</small>
          </button>)}
        </div>
      </section>

      <footer className="page-footer"><span>صُنعت بمحبة في حارتنا</span><span className="footer-crescent">☾</span></footer>

      {messageOpen && (
        <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeMessage(); }}>
          <section className="message-dialog" role="dialog" aria-modal="true" aria-labelledby="message-title" aria-describedby="message-body">
            <button className="dialog-close" ref={closeRef} onClick={closeMessage} aria-label="إغلاق الرسالة">×</button>
            <span className="message-lantern" aria-hidden="true">✦</span>
            <p className="dialog-kicker">رسالة من حارتنا</p>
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
