import "server-only";
import { getApplicationOrigin, getServerEnv } from "./env";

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
}): Promise<void> {
  const env = getServerEnv();
  const link = new URL("/recover/verify", getApplicationOrigin(input.requestOrigin));
  link.searchParams.set("token", input.token);
  link.searchParams.set("purpose", input.purpose);
  const subject = input.purpose === "verify" ? "تأكيد إيميل حارتك" : "استعادة كود حارتك";
  const body = input.purpose === "verify"
    ? `افتحي الرابط لتأكيد الإيميل المرتبط بحارتك:\n${link.toString()}\n\nالرابط صالح لمدة 24 ساعة ويُستخدم مرة واحدة.`
    : `افتحي الرابط لتأكيد استعادة كود الحارة:\n${link.toString()}\n\nالرابط صالح لمدة 15 دقيقة ويُستخدم مرة واحدة.`;

  if (process.env.NODE_ENV !== "production" && (env.EMAIL_TRANSPORT === "mock" || !env.RESEND_API_KEY)) {
    mockMailbox.push({ to: input.to, subject, url: link.toString() });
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
