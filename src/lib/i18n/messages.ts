import arabic from "../../../messages/ar-EG.json";
import english from "../../../messages/en.json";
import type { Locale } from "@/i18n/config";

export type MessageKey = keyof typeof english.copy;

export function messageFor(locale: Locale, key: MessageKey): string {
  const messages = locale === "en" ? english.copy : arabic.copy;
  return messages[key];
}
