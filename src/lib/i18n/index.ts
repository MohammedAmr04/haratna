import type { Locale } from "@/i18n/config";
import { routing } from "../../i18n/routing";
export type { Locale } from "@/i18n/config";

export function localeFromPath(pathname: string): Locale {
  return pathname === "/en" || pathname.startsWith("/en/") ? "en" : "ar-EG";
}

export function localeFromHeader(value: string | null): Locale {
  const preferred = value?.split(",", 1)[0]?.split(";", 1)[0]?.trim().toLowerCase() ?? "";
  return preferred === "en" || preferred.startsWith("en-") ? "en" : "ar-EG";
}

export function localePath(locale: Locale, pathname: string): string {
  const clean = pathname.split(/[?#]/, 1)[0] || "/";
  const base = routing.locales.reduce((path, candidate) => {
    if (path === `/${candidate}`) return "/";
    return path.startsWith(`/${candidate}/`) ? path.slice(candidate.length + 1) : path;
  }, clean);
  return locale === routing.defaultLocale ? base : `/${locale}${base === "/" ? "" : base}`;
}

export function publicUrl(origin: string, path: string): string {
  return new URL(path, origin).toString();
}
