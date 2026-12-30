"use client";

import { localePath } from "@/lib/i18n";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { RamadanAudioPlayer } from "./RamadanAudioPlayer";
import { HaratnaMark } from "./HaratnaMark";
import { ResponsiveDialog } from "./ResponsiveDialog";

export function SiteHeader({ onLanguageSwitch }: { onLanguageSwitch?: () => boolean } = {}) {
  const locale = useLocale();
  const t = useTranslations("copy");
  const pathname = usePathname();
  const [helpOpen, setHelpOpen] = useState(false);
  return (
    <><header className="topbar">
      <div className="topbar-start">
        <Link className="wordmark" href={localePath(locale, "/")} aria-label={t("haratna-home-19de5f")}>
          <HaratnaMark />
          <span>{t("haratna-4e6388")}</span>
        </Link>
        <RamadanAudioPlayer />
      </div>
      <div className="topbar-end">
        <span className="topbar-note">{t("ramadan-is-brighter-together-7bac1d")}</span>
        <button className="header-help" type="button" onClick={() => setHelpOpen(true)} aria-label={t("help-title")}>؟</button>
        <Link className="language-switch" href={localePath(locale === "en" ? "ar-EG" : "en", pathname)} lang={locale === "en" ? "ar" : "en"} hrefLang={locale === "en" ? "ar-EG" : "en"} onClick={(event) => { if (onLanguageSwitch && !onLanguageSwitch()) event.preventDefault(); }} aria-label={t("switch-to-arabic-c62582")}>{locale === "en" ? "العربية" : "English"}</Link>
      </div>
    </header>
    {helpOpen && <ResponsiveDialog title={t("help-title")} onClose={() => setHelpOpen(false)} className="help-dialog">
      {(["what", "who", "when", "return", "recover"] as const).map((item) => <div className="help-answer" key={item}><strong>{t(`help-${item}-question`)}</strong><p>{t(`help-${item}-answer`)}</p></div>)}
    </ResponsiveDialog>}</>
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
