export type StreetCreationInput = { ownerName: string; email?: string };
export type StreetCreationResult =
  | { valid: true; value: { ownerName: string; email: string | undefined } }
  | { valid: false; errors: Partial<Record<"ownerName" | "email", string>> };

export type GuestDecorationInput = { message: string; senderName?: string; isAnonymous: boolean };
export type GuestDecorationResult =
  | { valid: true; value: { message: string; senderName: string | undefined; isAnonymous: boolean } }
  | { valid: false; errors: Partial<Record<"message" | "senderName", string>> };

export function validateStreetCreation(input: StreetCreationInput): StreetCreationResult {
  const ownerName = input.ownerName.trim();
  const email = input.email?.trim() ?? "";
  const errors: Partial<Record<"ownerName" | "email", string>> = {};

  if (!ownerName) errors.ownerName = "اكتب اسمك الأول.";
  else if (ownerName.length > 40) errors.ownerName = "الاسم لازم يكون ٤٠ حرف أو أقل.";

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "اكتب بريدًا إلكترونيًا صحيحًا أو سيبه فاضي.";
  }

  if (Object.keys(errors).length > 0) return { valid: false, errors };
  return { valid: true, value: { ownerName, email: email || undefined } };
}

export function validateGuestDecoration(input: GuestDecorationInput): GuestDecorationResult {
  const message = input.message.trim();
  const senderName = input.isAnonymous ? undefined : input.senderName?.trim() ?? "";
  const errors: Partial<Record<"message" | "senderName", string>> = {};

  if (!message) errors.message = "اكتب رسالتك الأول.";
  else if (message.length > 500) errors.message = "الرسالة بحد أقصى ٥٠٠ حرف.";

  if (!input.isAnonymous) {
    if (!senderName) errors.senderName = "اكتب اسمك أو اختار الإرسال كمجهول.";
    else if (senderName.length > 40) errors.senderName = "الاسم لازم يكون ٤٠ حرف أو أقل.";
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
  return /^(?:[A-Za-z0-9_-]{12}|[A-Za-z0-9_-]{24})$/.test(slug) ? slug : null;
}

export function validateRecoveryEmail(input: string):
  | { valid: true; email: string }
  | { valid: false; error: string } {
  const email = input.trim();
  if (!email) return { valid: false, error: "اكتب البريد الإلكتروني المرتبط بحارتك." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { valid: false, error: "اكتب بريدًا إلكترونيًا صحيحًا." };
  }
  return { valid: true, email };
}
