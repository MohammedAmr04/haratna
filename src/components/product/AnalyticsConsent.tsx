"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { analyticsConsentStorageKey, isSensitiveAnalyticsRoute, setAnalyticsConsent, track } from "@/lib/analytics";
import { setClarityConsent } from "@/lib/clarity";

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
  const locale = useLocale();
  const t = useTranslations("copy");
  const notice = [
    hasPostHog ? t("we-send-general-usage-events-to-postho-2dc135") : "",
    hasClarity ? t("clarity-records-browsing-on-home-and-c-022d61") : "",
    hasClarity ? t("recording-is-off-on-public-streets-acc-bca6fa") : "",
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
        <button className="analytics-settings" type="button" onClick={() => setOpen(true)} aria-label={t("analytics-and-privacy-settings-2c6c45")}>
          {t("privacy-cf0148")}
        </button>
      )}
      {open && (
        <aside className="analytics-consent" dir={locale === "en" ? "ltr" : "rtl"} aria-label={t("analytics-choice-38adb7")} aria-live="polite">
          <div>
            <strong>{t("help-improve-haratna-78fde5")}</strong>
            <p>{notice} {t("you-can-change-your-choice-using-the-p-cfbfbc")}</p>
          </div>
          <div className="analytics-consent-actions">
            <button type="button" onClick={() => choose(true)}>{hasClarity ? t("allow-analytics-and-browsing-recording-61c6f3") : t("allow-analytics-85a4b3")}</button>
            <button type="button" onClick={() => choose(false)}>{t("not-now-e45714")}</button>
          </div>
        </aside>
      )}
    </>
  );
}
