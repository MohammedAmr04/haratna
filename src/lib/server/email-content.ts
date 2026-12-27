import { localePath, type Locale } from "../i18n";
import { messageFor } from "../i18n/messages";

export function oneTimeEmailContent(input: {
  locale: Locale;
  purpose: "verify" | "recover";
  token: string;
  origin: string;
}): { url: string; subject: string; body: string } {
  const link = new URL(localePath(input.locale, "/recover/verify"), input.origin);
  link.hash = new URLSearchParams({ token: input.token, purpose: input.purpose }).toString();
  const subject = messageFor(input.locale, input.purpose === "verify" ? "email-verify-subject" : "email-recover-subject");
  const body = messageFor(input.locale, input.purpose === "verify" ? "email-verify-body" : "email-recover-body").replace("{url}", link.toString());
  return { url: link.toString(), subject, body };
}

export function adminOtpEmailContent(input: {
  locale: Locale;
  purpose: "activation" | "reset";
  code: string;
}): { subject: string; body: string } {
  const activation = input.purpose === "activation";
  const subject = messageFor(input.locale, activation ? "admin-activation-email-subject" : "admin-reset-email-subject");
  const body = messageFor(input.locale, activation ? "admin-activation-email-body" : "admin-reset-email-body")
    .replace("{code}", input.code)
    .replace("{minutes}", "10");
  return { subject, body };
}
