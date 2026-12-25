export type StreetCreationInput = { ownerName: string; email?: string };
export type StreetCreationResult =
  | { valid: true; value: { ownerName: string; email: string | undefined } }
  | { valid: false; errors: Partial<Record<"ownerName" | "email", string>> };

export type GuestDecorationInput = { message: string; senderName?: string; isAnonymous: boolean };
export type GuestDecorationResult =
  | { valid: true; value: { message: string; senderName: string | undefined; isAnonymous: boolean } }
  | { valid: false; errors: Partial<Record<"message" | "senderName", string>> };

export function validateStreetCreation(input: StreetCreationInput, locale: Locale = "ar-EG"): StreetCreationResult {
  const ownerName = input.ownerName.trim();
  const email = input.email?.trim() ?? "";
  const errors: Partial<Record<"ownerName" | "email", string>> = {};

  if (!ownerName) errors.ownerName = translate(locale, "اكتب اسمك الأول.", "Enter your name first.");
  else if (ownerName.length > 40) errors.ownerName = translate(locale, "الاسم لازم يكون ٤٠ حرف أو أقل.", "Name must be 40 characters or fewer.");

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = translate(locale, "اكتب بريدًا إلكترونيًا صحيحًا أو سيبه فاضي.", "Enter a valid email address or leave it blank.");
  }

  if (Object.keys(errors).length > 0) return { valid: false, errors };
  return { valid: true, value: { ownerName, email: email || undefined } };
}

export function validateGuestDecoration(input: GuestDecorationInput, locale: Locale = "ar-EG"): GuestDecorationResult {
  const message = input.message.trim();
  const senderName = input.isAnonymous ? undefined : input.senderName?.trim() ?? "";
  const errors: Partial<Record<"message" | "senderName", string>> = {};

  if (!message) errors.message = translate(locale, "اكتب رسالتك الأول.", "Write your message first.");
  else if (message.length > 500) errors.message = translate(locale, "الرسالة بحد أقصى ٥٠٠ حرف.", "Message must be 500 characters or fewer.");

  if (!input.isAnonymous) {
    if (!senderName) errors.senderName = translate(locale, "اكتب اسمك أو اختار الإرسال كمجهول.", "Enter your name or send anonymously.");
    else if (senderName.length > 40) errors.senderName = translate(locale, "الاسم لازم يكون ٤٠ حرف أو أقل.", "Name must be 40 characters or fewer.");
  }

  if (Object.keys(errors).length > 0) return { valid: false, errors };
  return { valid: true, value: { message, senderName: senderName || undefined, isAnonymous: input.isAnonymous } };
}

export function normalizeAccessCode(code: string): string {
  return code.replace(/\s+/g, "").toUpperCase();
}

export function validateRecoveryEmail(input: string, locale: Locale = "ar-EG"):
  | { valid: true; email: string }
  | { valid: false; error: string } {
  const email = input.trim();
  if (!email) return { valid: false, error: translate(locale, "اكتب البريد الإلكتروني المرتبط بحارتك.", "Enter the email address linked to your street.") };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { valid: false, error: translate(locale, "اكتب بريدًا إلكترونيًا صحيحًا.", "Enter a valid email address.") };
  }
  return { valid: true, email };
}
import { translate, type Locale } from "./i18n";
