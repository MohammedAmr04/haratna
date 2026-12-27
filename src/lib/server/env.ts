import "server-only";
import { z } from "zod";
import { emailConfigSchema } from "./email-config";

const serverEnvSchema = z.object({
  DATABASE_URL: z.string().url(),
  ACCESS_CODE_PEPPER: z.string().min(32),
  SESSION_TOKEN_PEPPER: z.string().min(32),
  RATE_LIMIT_PEPPER: z.string().min(32),
  ADMIN_DASHBOARD_SECRET: z.preprocess((value) => value === "" ? undefined : value, z.string().min(32).max(256).optional()),
  APP_ORIGIN: z.preprocess((value) => value === "" ? undefined : value, z.string().url().optional()),
  HARATNA_API_ORIGIN: z.preprocess((value) => value === "" ? undefined : value, z.string().url().optional()),
}).and(emailConfigSchema);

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
