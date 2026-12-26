import { createHash, createHmac, randomBytes } from "node:crypto";

const ACCESS_CODE_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const NEW_ACCESS_CODE_LENGTH = 8;
const LEGACY_ACCESS_CODE_LENGTH = 26;

export function canonicalizeAccessCode(value: string): string | null {
  const canonical = value.replace(/[\s-]/g, "").toUpperCase();

  if (canonical.length !== NEW_ACCESS_CODE_LENGTH && canonical.length !== LEGACY_ACCESS_CODE_LENGTH) return null;
  if ([...canonical].some((character) => !ACCESS_CODE_ALPHABET.includes(character))) return null;

  return canonical;
}

export function createAccessCode(): string {
  let characters: string[];
  do {
    const bytes = randomBytes(5);
    let bits = "";
    for (const byte of bytes) bits += byte.toString(2).padStart(8, "0");
    characters = Array.from({ length: NEW_ACCESS_CODE_LENGTH }, (_, index) => {
      const start = index * 5;
      return ACCESS_CODE_ALPHABET[Number.parseInt(bits.slice(start, start + 5), 2)];
    });
  } while (!characters.some((character) => /[A-HJKMNP-TV-Z]/.test(character)) || !characters.some((character) => /[0-9]/.test(character)));

  return `${characters.slice(0, 4).join("")}-${characters.slice(4).join("")}`;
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
  return randomBytes(9).toString("base64url");
}
