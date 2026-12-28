export type StreetCreationInput = { ownerName: string; email?: string };
export type StreetCreationResult =
  | { valid: true; value: { ownerName: string; email: string | undefined } }
  | { valid: false; errors: Partial<Record<"ownerName" | "email", string>> };

export type GuestDecorationInput = { message: string; senderName?: string; isAnonymous: boolean };
export type GuestDecorationResult =
  | { valid: true; value: { message: string; senderName: string | undefined; isAnonymous: boolean } }
  | { valid: false; errors: Partial<Record<"message" | "senderName", string>> };

import type { Locale } from "@/i18n/config";
import { messageFor } from "./i18n/messages";
import { isPublicSlug } from "./public-slug";

export function validateStreetCreation(input: StreetCreationInput, locale: Locale = "ar-EG"): StreetCreationResult {
  const ownerName = input.ownerName.trim();
  const email = input.email?.trim() ?? "";
  const errors: Partial<Record<"ownerName" | "email", string>> = {};

  if (!ownerName) errors.ownerName = messageFor(locale, "validation-name-required");
  else if (ownerName.length > 40) errors.ownerName = messageFor(locale, "validation-name-too-long");

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = messageFor(locale, "validation-email-invalid-optional");
  }

  if (Object.keys(errors).length > 0) return { valid: false, errors };
  return { valid: true, value: { ownerName, email: email || undefined } };
}

export function validateGuestDecoration(input: GuestDecorationInput, locale: Locale = "ar-EG"): GuestDecorationResult {
  const message = input.message.trim();
  const senderName = input.isAnonymous ? undefined : input.senderName?.trim() ?? "";
  const errors: Partial<Record<"message" | "senderName", string>> = {};

  if (!message) errors.message = messageFor(locale, "validation-message-required");
  else if (message.length > 500) errors.message = messageFor(locale, "validation-message-too-long");

  if (!input.isAnonymous) {
    if (!senderName) errors.senderName = messageFor(locale, "validation-sender-required");
    else if (senderName.length > 40) errors.senderName = messageFor(locale, "validation-name-too-long");
  }

  if (Object.keys(errors).length > 0) return { valid: false, errors };
  return { valid: true, value: { message, senderName: senderName || undefined, isAnonymous: input.isAnonymous } };
}

export function normalizeAccessCode(code: string): string {
  return code.replace(/\s+/g, "").toUpperCase();
}

export function normalizePublicSlug(input: string): string | null {
  const value = input.trim();
  const sharedUrlMatch = value.match(/\/s\/([A-Za-z0-9_-]+)\/?(?:[?#].*)?$/);
  const slug = sharedUrlMatch?.[1] ?? value;
  return isPublicSlug(slug) ? slug : null;
}

export function validateRecoveryEmail(input: string, locale: Locale = "ar-EG"):
  | { valid: true; email: string }
  | { valid: false; error: string } {
  const email = input.trim();
  if (!email) return { valid: false, error: messageFor(locale, "validation-recovery-email-required") };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { valid: false, error: messageFor(locale, "validation-email-invalid") };
  }
  return { valid: true, email };
}
