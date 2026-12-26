import { z } from "zod";

const emailSchema = z.string().trim().toLowerCase().email().max(320);

export const streetCreateRequestSchema = z.strictObject({
  ownerName: z.string().trim().min(1).max(40),
  email: emailSchema.optional(),
});

export const accessCodeRequestSchema = z.strictObject({
  publicSlug: z.string().trim().regex(/^(?:[A-Za-z0-9_-]{12}|[A-Za-z0-9_-]{24})$/),
  accessCode: z.string().trim().min(1).max(64),
});

export const recoveryRequestSchema = z.strictObject({ email: emailSchema });

export const verifyTokenRequestSchema = z.strictObject({
  token: z.string().min(40).max(200),
  purpose: z.enum(["verify", "recover"]),
});
