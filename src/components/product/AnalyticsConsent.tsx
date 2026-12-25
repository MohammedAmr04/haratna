"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { analyticsConsentStorageKey, isSensitiveAnalyticsRoute, setAnalyticsConsent, track } from "@/lib/analytics";
import { setClarityConsent } from "@/lib/clarity";
import { localeFromPath, translate } from "@/lib/i18n";

const enabled = Boolean(
  (process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN && process.env.NEXT_PUBLIC_POSTHOG_HOST) ||
  process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID,
);
const hasPostHog = Boolean(process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN && process.env.NEXT_PUBLIC_POSTHOG_HOST);
const hasClarity = Boolean(process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID);
const canRecordWithClarity = (pathname: string) => ["/", "/create", "/en", "/en/create"].includes(pathname);
const trackCurrentPage = (pathname: string) => {
  const route = pathname === "/en" ? "/" : pathname.startsWith("/en/") ? pathname.slice(3) : pathname;
  if (route === "/") track({ name: "landing_viewed", properties: {} });
  else if (route === "/create") track({ name: "create_street_started", properties: { entry_source: "landing" } });
  else if (route.startsWith("/s/")) track({ name: "street_visited", properties: {} });
};

export function AnalyticsConsent() {
  const pathname = usePathname();
  const locale = localeFromPath(pathname);
  const t = (ar: string, en: string) => translate(locale, ar, en);
  const notice = [
    hasPostHog ? t("بنبعت أحداث استخدام عامة لـ PostHog بمعرّف عشوائي مؤقت للجلسة.", "We send general usage events to PostHog using a temporary random session ID.") : "",
    hasClarity ? t("Clarity بيسجل التصفح في الرئيسية وإنشاء الحارة عشان نفهم تجربة الاستخدام؛ الحقول وكود الدخول مخفيين.", "Clarity records browsing on home and create pages to help improve the experience; form fields and access codes are masked.") : "",
    hasClarity ? t("التسجيل مش شغال في الحارات العامة أو صفحات الدخول والاسترجاع ولوحة الرسائل.", "Recording is off on public streets, access, recovery, and message pages.") : "",
  ].filter(Boolean).join(" ");
  const [choice, setChoice] = useState<"unknown" | "granted" | "denied">("unknown");
  const [open, setOpen] = useState(false);
  const sensitive = isSensitiveAnalyticsRoute(pathname);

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
        <button className="analytics-settings" type="button" onClick={() => setOpen(true)} aria-label={t("إعدادات التحليلات والخصوصية", "Analytics and privacy settings")}>
          {t("الخصوصية", "Privacy")}
        </button>
      )}
      {open && (
        <aside className="analytics-consent" dir={locale === "en" ? "ltr" : "rtl"} aria-label={t("اختيار التحليلات", "Analytics choice")} aria-live="polite">
          <div>
            <strong>{t("تحسين تجربة حارتنا", "Help improve Haratna")}</strong>
            <p>{notice} {t("تقدري تغيّري اختيارك من زر الخصوصية.", "You can change your choice using the Privacy button.")}</p>
          </div>
          <div className="analytics-consent-actions">
            <button type="button" onClick={() => choose(true)}>{hasClarity ? t("موافقة على التحليلات وتسجيل التصفح", "Allow analytics and browsing recording") : t("موافقة على التحليلات", "Allow analytics")}</button>
            <button type="button" onClick={() => choose(false)}>{t("مش دلوقتي", "Not now")}</button>
          </div>
        </aside>
      )}
    </>
  );
}
