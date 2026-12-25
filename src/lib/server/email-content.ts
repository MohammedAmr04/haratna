import { localePath, type Locale } from "../i18n";

export function oneTimeEmailContent(input: {
  locale: Locale;
  purpose: "verify" | "recover";
  token: string;
  origin: string;
}): { url: string; subject: string; body: string } {
  const link = new URL(localePath(input.locale, "/recover/verify"), input.origin);
  link.hash = new URLSearchParams({ token: input.token, purpose: input.purpose }).toString();
  const english = input.locale === "en";
  const subject = input.purpose === "verify"
    ? english ? "Verify your Haratna recovery email" : "تأكيد إيميل حارتك"
    : english ? "Recover your Haratna code" : "استعادة كود حارتك";
  const body = input.purpose === "verify"
    ? english
      ? `Open this link to verify the email linked to your street:\n${link}\n\nThe link is valid for 24 hours and can be used only once.`
      : `افتحي الرابط لتأكيد الإيميل المرتبط بحارتك:\n${link}\n\nالرابط صالح لمدة 24 ساعة ويُستخدم مرة واحدة.`
    : english
      ? `Open this link to confirm recovery of your street code:\n${link}\n\nThe link is valid for 15 minutes and can be used only once.`
      : `افتحي الرابط لتأكيد استعادة كود الحارة:\n${link}\n\nالرابط صالح لمدة 15 دقيقة ويُستخدم مرة واحدة.`;
  return { url: link.toString(), subject, body };
}
