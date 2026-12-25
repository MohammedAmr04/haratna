import assert from "node:assert/strict";
import test from "node:test";
import { decorationSubmissionSchema } from "../src/lib/validation/decorations";

test("decoration submission trims plain text and removes names for anonymous sends", () => {
  const parsed = decorationSubmissionSchema.parse({ type: "lantern", color: "gold", message: "  رمضان كريم  ", senderName: "  مريم ", isAnonymous: true });
  assert.equal(parsed.message, "رمضان كريم");
  assert.equal(parsed.senderName, undefined);
});

test("decoration submission rejects invalid types, colors, extra fields, blank and oversized content", () => {
  assert.equal(decorationSubmissionSchema.safeParse({ type: "globe", color: "gold", message: "hi", isAnonymous: true }).success, false);
  assert.equal(decorationSubmissionSchema.safeParse({ type: "star", color: "pink", message: "hi", isAnonymous: true }).success, false);
  assert.equal(decorationSubmissionSchema.safeParse({ type: "star", color: "gold", message: " ", isAnonymous: true }).success, false);
  assert.equal(decorationSubmissionSchema.safeParse({ type: "star", color: "gold", message: "x".repeat(501), isAnonymous: true }).success, false);
  assert.equal(decorationSubmissionSchema.safeParse({ type: "star", color: "gold", message: "hello\u0000world", isAnonymous: true }).success, false);
  assert.equal(decorationSubmissionSchema.safeParse({ type: "star", color: "gold", message: "hi", senderName: " ", isAnonymous: false }).success, false);
  assert.equal(decorationSubmissionSchema.safeParse({ type: "star", color: "gold", message: "hi", isAnonymous: true, slotId: "forged" }).success, false);
});
