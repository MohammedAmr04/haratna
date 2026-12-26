import "server-only";
import nodemailer from "nodemailer";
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

  if (process.env.NODE_ENV !== "production" && env.EMAIL_TRANSPORT !== "gmail") {
    mockMailbox.push({ to: input.to, subject, url });
    return;
  }

  if (env.EMAIL_TRANSPORT !== "gmail" || !env.GMAIL_USER || !env.GMAIL_APP_PASSWORD || !env.EMAIL_FROM) {
    throw new Error("Email transport is not configured.");
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user: env.GMAIL_USER, pass: env.GMAIL_APP_PASSWORD },
  });
  await transporter.sendMail({ from: env.EMAIL_FROM, to: input.to, subject, text: body });
}
