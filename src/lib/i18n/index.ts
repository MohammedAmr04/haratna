export type Locale = "ar-EG" | "en";

export function localeFromPath(pathname: string): Locale {
  return pathname === "/en" || pathname.startsWith("/en/") ? "en" : "ar-EG";
}

export function localeFromHeader(value: string | null): Locale {
  const preferred = value?.split(",", 1)[0]?.split(";", 1)[0]?.trim().toLowerCase() ?? "";
  return preferred === "en" || preferred.startsWith("en-") ? "en" : "ar-EG";
}

export function localePath(locale: Locale, pathname: string): string {
  const clean = pathname.split(/[?#]/, 1)[0] || "/";
  const base = localeFromPath(clean) === "en" ? clean.slice(3) || "/" : clean;
  return locale === "en" ? base === "/" ? "/en" : `/en${base}` : base;
}

export function publicUrl(origin: string, path: string): string {
  return new URL(path, origin).toString();
}

const ar = {
  createButton: "اعمل حارتك",
} as const;

const en: Record<keyof typeof ar, string> = {
  createButton: "Create your street",
};

export type MessageKey = keyof typeof ar;

export function getMessages(locale: Locale): Record<MessageKey, string> {
  return locale === "en" ? en : ar;
}

export function translate(locale: Locale, arabic: string, english: string): string {
  return locale === "en" ? english : arabic;
}
