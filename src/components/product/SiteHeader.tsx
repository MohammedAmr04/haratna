"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { localePath, translate } from "@/lib/i18n";
import { useLocale } from "@/lib/i18n/use-locale";

export function SiteHeader({ onLanguageSwitch }: { onLanguageSwitch?: () => boolean } = {}) {
  const locale = useLocale();
  const pathname = usePathname();
  const t = (arabic: string, english: string) => translate(locale, arabic, english);
  return (
    <header className="topbar">
      <Link className="wordmark" href={localePath(locale, "/")} aria-label={t("حارتنا، الرئيسية", "Haratna, home")}>
        <span className="wordmark-mark" aria-hidden="true">ح</span>
        <span>{t("حارتنا", "Haratna")}</span>
      </Link>
      <div className="topbar-end">
        <span className="topbar-note"><span className="tiny-star" aria-hidden="true">✦</span> {t("رمضان بيحلى بناسه", "Ramadan is brighter together")}</span>
        <Link className="language-switch" href={localePath(locale === "en" ? "ar-EG" : "en", pathname)} lang={locale === "en" ? "ar" : "en"} hrefLang={locale === "en" ? "ar-EG" : "en"} onClick={(event) => { if (onLanguageSwitch && !onLanguageSwitch()) event.preventDefault(); }} aria-label={t("التبديل إلى الإنجليزية", "Switch to Arabic")}>{locale === "en" ? "العربية" : "English"}</Link>
      </div>
    </header>
  );
}

export function ProductShell({ children, width = "narrow", onLanguageSwitch }: { children: React.ReactNode; width?: "narrow" | "wide"; onLanguageSwitch?: () => boolean }) {
  const locale = useLocale();
  return (
    <main className={`page-shell flow-shell flow-shell-${width}`}>
      <SiteHeader onLanguageSwitch={onLanguageSwitch} />
      <div className="flow-content">{children}</div>
      <footer className="page-footer"><span>{translate(locale, "صُنعت بمحبة في حارتنا", "Made with love in Haratna")}</span><span className="footer-crescent" aria-hidden="true">☾</span></footer>
    </main>
  );
}
