"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { analyticsConsentStorageKey, setAnalyticsConsent, track } from "@/lib/analytics";
import { setClarityConsent } from "@/lib/clarity";

const enabled = Boolean(
  (process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN && process.env.NEXT_PUBLIC_POSTHOG_HOST) ||
  process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID,
);
const hasPostHog = Boolean(process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN && process.env.NEXT_PUBLIC_POSTHOG_HOST);
const hasClarity = Boolean(process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID);
const isSensitiveRoute = (pathname: string) => ["/access", "/recover", "/recover/verify", "/my-street"].some((route) => pathname === route || pathname.startsWith(`${route}/`));
const canRecordWithClarity = (pathname: string) => pathname === "/" || pathname === "/create";
const trackCurrentPage = (pathname: string) => {
  if (pathname === "/") track({ name: "landing_viewed", properties: {} });
  else if (pathname === "/create") track({ name: "create_street_started", properties: { entry_source: "landing" } });
  else if (pathname.startsWith("/s/")) track({ name: "street_visited", properties: {} });
};
const notice = [
  hasPostHog ? "بنبعت أحداث استخدام عامة لـ PostHog بمعرّف عشوائي مؤقت للجلسة." : "",
  hasClarity ? "Clarity بيسجل التصفح في الرئيسية وإنشاء الحارة عشان نفهم تجربة الاستخدام؛ الحقول وكود الدخول مخفيين." : "",
  hasClarity ? "التسجيل مش شغال في الحارات العامة أو صفحات الدخول والاسترجاع ولوحة الرسائل." : "",
].filter(Boolean).join(" ");

export function AnalyticsConsent() {
  const pathname = usePathname();
  const [choice, setChoice] = useState<"unknown" | "granted" | "denied">("unknown");
  const [open, setOpen] = useState(false);
  const sensitive = isSensitiveRoute(pathname);

  useEffect(() => {
    if (!enabled) return;
    const timer = window.setTimeout(() => {
      if (sensitive) { setOpen(false); return; }
      try {
        const stored = window.localStorage.getItem(analyticsConsentStorageKey);
        if (stored === "granted" || stored === "denied") setChoice(stored);
        else setOpen(true);
      } catch {
        setOpen(true);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [pathname, sensitive]);

  useEffect(() => {
    setClarityConsent(choice === "granted" && canRecordWithClarity(pathname));
  }, [choice, pathname]);

  if (!enabled || sensitive) return null;

  const choose = (granted: boolean) => {
    const wasGranted = choice === "granted";
    setAnalyticsConsent(granted);
    setChoice(granted ? "granted" : "denied");
    setOpen(false);
    if (granted && !wasGranted) trackCurrentPage(pathname);
  };

  return (
    <>
      {choice !== "unknown" && !open && (
        <button className="analytics-settings" type="button" onClick={() => setOpen(true)} aria-label="إعدادات التحليلات والخصوصية">
          الخصوصية
        </button>
      )}
      {open && (
        <aside className="analytics-consent" dir="rtl" aria-label="اختيار التحليلات" aria-live="polite">
          <div>
            <strong>تحسين تجربة حارتنا</strong>
            <p>{notice} تقدري تغيّري اختيارك من زر الخصوصية.</p>
          </div>
          <div className="analytics-consent-actions">
            <button type="button" onClick={() => choose(true)}>{hasClarity ? "موافقة على التحليلات وتسجيل التصفح" : "موافقة على التحليلات"}</button>
            <button type="button" onClick={() => choose(false)}>مش دلوقتي</button>
          </div>
        </aside>
      )}
    </>
  );
}
