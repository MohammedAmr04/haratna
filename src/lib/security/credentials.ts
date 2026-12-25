import { createHash, createHmac, randomBytes } from "node:crypto";

const ACCESS_CODE_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const ACCESS_CODE_LENGTH = 26;

export function canonicalizeAccessCode(value: string): string | null {
  const canonical = value.replace(/[\s-]/g, "").toUpperCase();

  if (canonical.length !== ACCESS_CODE_LENGTH) return null;
  if ([...canonical].some((character) => !ACCESS_CODE_ALPHABET.includes(character))) return null;

  return canonical;
}

export function createAccessCode(): string {
  const bytes = randomBytes(16);
  let bits = "";

  for (const byte of bytes) bits += byte.toString(2).padStart(8, "0");
  bits += "00";

  const characters = Array.from({ length: ACCESS_CODE_LENGTH }, (_, index) => {
    const start = index * 5;
    const alphabetIndex = Number.parseInt(bits.slice(start, start + 5), 2);
    return ACCESS_CODE_ALPHABET[alphabetIndex];
  });

  return [
    characters.slice(0, 6).join(""),
    characters.slice(6, 12).join(""),
    characters.slice(12, 18).join(""),
    characters.slice(18, 24).join(""),
    characters.slice(24).join(""),
  ].join("-");
}

export function digestAccessCode(value: string, pepper: string): string {
  const canonical = canonicalizeAccessCode(value);
  if (!canonical) throw new Error("Invalid access code format");
  return createHmac("sha256", pepper).update(canonical, "utf8").digest("hex");
}

export function createOpaqueToken(): string {
  return randomBytes(32).toString("base64url");
}

export function digestOpaqueToken(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

export function digestSessionToken(value: string, pepper: string): string {
  return createHmac("sha256", pepper).update(value, "utf8").digest("hex");
}

export function createPublicSlug(): string {
  return randomBytes(18).toString("base64url");
}
