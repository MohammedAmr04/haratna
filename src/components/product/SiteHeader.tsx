"use client";

import { localePath } from "@/lib/i18n";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { RamadanAudioPlayer } from "./RamadanAudioPlayer";
import { HaratnaMark } from "./HaratnaMark";

export function SiteHeader({ onLanguageSwitch }: { onLanguageSwitch?: () => boolean } = {}) {
  const locale = useLocale();
  const t = useTranslations("copy");
  const pathname = usePathname();
  return (
    <header className="topbar">
      <div className="topbar-start">
        <Link className="wordmark" href={localePath(locale, "/")} aria-label={t("haratna-home-19de5f")}>
          <HaratnaMark />
          <span>{t("haratna-4e6388")}</span>
        </Link>
        <RamadanAudioPlayer />
      </div>
      <div className="topbar-end">
        <span className="topbar-note">{t("ramadan-is-brighter-together-7bac1d")}</span>
        <Link className="language-switch" href={localePath(locale === "en" ? "ar-EG" : "en", pathname)} lang={locale === "en" ? "ar" : "en"} hrefLang={locale === "en" ? "ar-EG" : "en"} onClick={(event) => { if (onLanguageSwitch && !onLanguageSwitch()) event.preventDefault(); }} aria-label={t("switch-to-arabic-c62582")}>{locale === "en" ? "العربية" : "English"}</Link>
      </div>
    </header>
  );
}

export function ProductShell({ children, width = "narrow", onLanguageSwitch }: { children: React.ReactNode; width?: "narrow" | "wide"; onLanguageSwitch?: () => boolean }) {
  const t = useTranslations("copy");
  return (
    <main className={`page-shell flow-shell flow-shell-${width}`}>
      <SiteHeader onLanguageSwitch={onLanguageSwitch} />
      <div className="flow-content">{children}</div>
      <footer className="page-footer"><span>{t("made-with-love-in-haratna-b2a40e")}</span><span className="footer-crescent" aria-hidden="true">☾</span></footer>
    </main>
  );
}
