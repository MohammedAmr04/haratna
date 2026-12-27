import { z } from "zod";

const optionalValue = z.preprocess((value) => value === "" ? undefined : value, z.string().optional());
const emailFrom = optionalValue.pipe(z.string().refine((value) => {
  const address = value.match(/<([^<>]+)>$/)?.[1] ?? value;
  return z.string().email().safeParse(address).success;
}, "Expected an email address, optionally with a display name.").optional());

export const emailConfigSchema = z.object({
  ADMIN_EMAIL: optionalValue.pipe(z.string().email().optional()),
  EMAIL_TRANSPORT: z.enum(["mock", "gmail"]).optional(),
  EMAIL_FROM: emailFrom,
  GMAIL_USER: optionalValue.pipe(z.string().email().optional()),
  GMAIL_APP_PASSWORD: z.preprocess(
    (value) => typeof value === "string" ? value.replace(/\s/g, "") : value,
    optionalValue.pipe(z.string().length(16).optional()),
  ),
}).superRefine((value, context) => {
  if (value.EMAIL_TRANSPORT === "gmail") {
    if (!value.EMAIL_FROM) context.addIssue({ code: "custom", path: ["EMAIL_FROM"], message: "A Gmail sender is required." });
    if (!value.GMAIL_USER) context.addIssue({ code: "custom", path: ["GMAIL_USER"], message: "A Gmail account is required." });
    if (!value.GMAIL_APP_PASSWORD) context.addIssue({ code: "custom", path: ["GMAIL_APP_PASSWORD"], message: "A Gmail app password is required." });

    const sender = value.EMAIL_FROM?.match(/<([^<>]+)>$/)?.[1] ?? value.EMAIL_FROM;
    if (sender && value.GMAIL_USER && sender.toLowerCase() !== value.GMAIL_USER.toLowerCase()) {
      context.addIssue({ code: "custom", path: ["EMAIL_FROM"], message: "Gmail sender must match the authenticated account." });
    }
  } else if (Boolean(value.GMAIL_USER) !== Boolean(value.GMAIL_APP_PASSWORD)) {
    context.addIssue({ code: "custom", message: "Gmail account and app password must be configured together." });
  }
});
