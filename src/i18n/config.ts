export const locales = ["ar-EG", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "ar-EG";
