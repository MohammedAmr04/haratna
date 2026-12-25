import "server-only";
import { z } from "zod";

const optionalValue = z.preprocess((value) => value === "" ? undefined : value, z.string().optional());

const serverEnvSchema = z.object({
  DATABASE_URL: z.string().url(),
  ACCESS_CODE_PEPPER: z.string().min(32),
  SESSION_TOKEN_PEPPER: z.string().min(32),
  RATE_LIMIT_PEPPER: z.string().min(32),
  APP_ORIGIN: optionalValue.pipe(z.string().url().optional()),
  HARATNA_API_ORIGIN: optionalValue.pipe(z.string().url().optional()),
  EMAIL_FROM: optionalValue.pipe(z.string().refine((value) => {
    const address = value.match(/<([^<>]+)>$/)?.[1] ?? value;
    return z.string().email().safeParse(address).success;
  }, "Expected an email address, optionally with a display name.").optional()),
  RESEND_API_KEY: optionalValue,
  EMAIL_TRANSPORT: z.enum(["mock", "resend"]).optional(),
}).superRefine((value, context) => {
  if (Boolean(value.EMAIL_FROM) !== Boolean(value.RESEND_API_KEY)) {
    context.addIssue({ code: "custom", message: "Email sender and provider key must be configured together." });
  }
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function getServerEnv(): ServerEnv {
  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) throw new Error("The server environment is incomplete or invalid.");
  return parsed.data;
}

export function getApplicationOrigin(requestOrigin: string): string {
  const env = getServerEnv();
  if (env.APP_ORIGIN) return new URL(env.APP_ORIGIN).origin;
  if (process.env.NODE_ENV === "production") throw new Error("APP_ORIGIN is required in production.");
  return new URL(requestOrigin).origin;
}
