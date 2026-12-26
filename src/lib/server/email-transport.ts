import "server-only";
import { getApplicationOrigin, getServerEnv } from "./env";
import type { Locale } from "../i18n";
import { oneTimeEmailContent } from "./email-content";

export type MockEmail = { to: string; subject: string; url: string };

const mockMailbox: MockEmail[] = [];

export function clearMockMailbox(): void {
  mockMailbox.length = 0;
}

export function getMockMailbox(): MockEmail[] {
  return mockMailbox.map((mail) => ({ ...mail }));
}

export async function sendOneTimeLinkEmail(input: {
  to: string;
  purpose: "verify" | "recover";
  token: string;
  requestOrigin: string;
  locale?: Locale;
}): Promise<void> {
  const env = getServerEnv();
  const { url, subject, body } = oneTimeEmailContent({ ...input, locale: input.locale ?? "ar-EG", origin: getApplicationOrigin(input.requestOrigin) });

  if (process.env.NODE_ENV !== "production" && (env.EMAIL_TRANSPORT === "mock" || !env.RESEND_API_KEY)) {
    mockMailbox.push({ to: input.to, subject, url });
    return;
  }

  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) throw new Error("Email transport is not configured.");

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from: env.EMAIL_FROM, to: [input.to], subject, text: body }),
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) throw new Error("Email delivery failed.");
}
