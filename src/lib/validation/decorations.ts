import { z } from "zod";

export const decorationSubmissionSchema = z.strictObject({
  type: z.enum(["lantern", "crescent", "star", "bunting", "heart", "drum"]),
  color: z.enum(["gold", "terracotta", "emerald", "cream", "blue"]),
  senderName: z.string().trim().max(40).optional(),
  isAnonymous: z.boolean(),
  message: z.string().trim().min(1).max(500).refine((value) => !/[\u0000-\u001F\u007F]/.test(value), "Message cannot contain control characters."),
}).superRefine((input, context) => {
  if (!input.isAnonymous && !input.senderName) {
    context.addIssue({ code: "custom", path: ["senderName"], message: "A sender name is required unless anonymous." });
  }
}).transform((input) => ({ ...input, senderName: input.isAnonymous ? undefined : input.senderName }));

export const messageIdSchema = z.string().uuid();
export const openedMessageSchema = z.strictObject({ opened: z.literal(true) });
