import "server-only";
import { createHmac, randomBytes, randomInt, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { getPrisma } from "./db";
import { getServerEnv } from "./env";

const ADMIN_SESSION_SECONDS = 30 * 60;
const DEVELOPMENT_COOKIE = "haratna_admin";
const PRODUCTION_COOKIE = "__Host-haratna_admin";
const DUMMY_SALT = "2e7c4146b9e8455d55a4b36976e9b28f";
const DUMMY_DIGEST = "0".repeat(128);

function cookieName(): string {
  return process.env.NODE_ENV === "production" ? PRODUCTION_COOKIE : DEVELOPMENT_COOKIE;
}

function safeEqual(left: Buffer, right: Buffer): boolean {
  return left.length === right.length && timingSafeEqual(left, right);
}

function adminCookieKey(passwordDigest: string): Buffer {
  return createHmac("sha256", getServerEnv().SESSION_TOKEN_PEPPER)
    .update(`haratna-admin-cookie-v1:${passwordDigest}`, "utf8")
    .digest();
}

function signature(expiresAt: number, passwordDigest: string): string {
  return createHmac("sha256", adminCookieKey(passwordDigest))
    .update(`haratna-admin:${expiresAt}`, "utf8")
    .digest("base64url");
}

function readAdminCookie(request: Request): string | null {
  const name = cookieName();
  for (const cookie of (request.headers.get("cookie") ?? "").split(";")) {
    const separator = cookie.indexOf("=");
    if (separator < 0 || cookie.slice(0, separator).trim() !== name) continue;
    try {
      return decodeURIComponent(cookie.slice(separator + 1).trim());
    } catch {
      return null;
    }
  }
  return null;
}

export async function isAdminRequest(request: Request, now = Date.now()): Promise<boolean> {
  const value = readAdminCookie(request);
  if (!value) return false;
  const [expiresValue, receivedSignature, ...extra] = value.split(".");
  const expiresAt = Number(expiresValue);
  if (extra.length || !Number.isSafeInteger(expiresAt) || expiresAt <= now || !receivedSignature) return false;

  const account = await getPrisma().adminAccount.findUnique({ where: { id: "primary" }, select: { passwordDigest: true } });
  if (!account) return false;
  const expected = signature(expiresAt, account.passwordDigest);
  return safeEqual(Buffer.from(receivedSignature), Buffer.from(expected));
}

export function withAdminCookie(response: Response, passwordDigest: string, now = Date.now()): Response {
  const expiresAt = now + ADMIN_SESSION_SECONDS * 1000;
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.headers.append("Set-Cookie", `${cookieName()}=${expiresAt}.${signature(expiresAt, passwordDigest)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${ADMIN_SESSION_SECONDS}${secure}`);
  return response;
}

export function withoutAdminCookie(response: Response): Response {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.headers.append("Set-Cookie", `${cookieName()}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secure}`);
  return response;
}

async function scryptDigest(password: string, salt: string): Promise<Buffer> {
  return await new Promise((resolve, reject) => {
    scryptCallback(password, salt, 64, { N: 16_384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (error, digest) => {
      if (error) reject(error);
      else resolve(digest);
    });
  });
}

export async function hashAdminPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${(await scryptDigest(password, salt)).toString("hex")}`;
}

async function matchesPassword(password: string, storedDigest: string | undefined): Promise<boolean> {
  const [salt, expectedHex, ...extra] = storedDigest?.split(":") ?? [];
  const validStoredDigest = Boolean(salt && expectedHex && !extra.length && /^[a-f0-9]{32}$/.test(salt) && /^[a-f0-9]{128}$/.test(expectedHex));
  const selectedSalt = validStoredDigest ? salt : DUMMY_SALT;
  const expected = validStoredDigest ? Buffer.from(expectedHex, "hex") : Buffer.from(DUMMY_DIGEST, "hex");
  const actual = await scryptDigest(password, selectedSalt);
  return safeEqual(actual, expected) && Boolean(validStoredDigest);
}

export async function authenticateAdmin(email: string, password: string): Promise<{ passwordDigest: string } | null> {
  const env = getServerEnv();
  const configuredEmail = (env.ADMIN_EMAIL ?? env.GMAIL_USER)?.trim().toLowerCase();
  const suppliedEmail = email.trim().toLowerCase();
  const account = await getPrisma().adminAccount.findUnique({ where: { id: "primary" }, select: { passwordDigest: true } });
  const passwordMatches = await matchesPassword(password, account?.passwordDigest);
  if (!configuredEmail || suppliedEmail !== configuredEmail || !account || !passwordMatches) return null;
  return account;
}

export function getAdminEmail(): string | undefined {
  const env = getServerEnv();
  return (env.ADMIN_EMAIL ?? env.GMAIL_USER)?.trim().toLowerCase();
}

export function digestAdminOtp(purpose: "activation" | "reset", code: string): string {
  return createHmac("sha256", getServerEnv().SESSION_TOKEN_PEPPER)
    .update(`haratna-admin-otp-v1:${purpose}:${code}`, "utf8")
    .digest("hex");
}

export function adminOtpMatches(purpose: "activation" | "reset", code: string, expectedDigest: string): boolean {
  const actual = Buffer.from(digestAdminOtp(purpose, code), "hex");
  const expected = Buffer.from(expectedDigest, "hex");
  return safeEqual(actual, expected);
}

export function createAdminOtpCode(): string {
  return String(randomInt(100_000, 1_000_000));
}
