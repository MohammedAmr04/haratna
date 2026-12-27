import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { getServerEnv } from "./env";

const ADMIN_SESSION_SECONDS = 30 * 60;
const DEVELOPMENT_COOKIE = "haratna_admin";
const PRODUCTION_COOKIE = "__Host-haratna_admin";

function cookieName(): string {
  return process.env.NODE_ENV === "production" ? PRODUCTION_COOKIE : DEVELOPMENT_COOKIE;
}

export function getAdminDashboardSecret(): string | undefined {
  return getServerEnv().ADMIN_DASHBOARD_SECRET;
}

function equalStrings(left: string, right: string): boolean {
  const leftDigest = createHash("sha256").update(left, "utf8").digest();
  const rightDigest = createHash("sha256").update(right, "utf8").digest();
  return timingSafeEqual(leftDigest, rightDigest);
}

export function verifyAdminCredential(candidate: string, expected: string): boolean {
  return equalStrings(candidate, expected);
}

function signature(expiresAt: number, secret: string): string {
  return createHmac("sha256", secret).update(`haratna-admin:${expiresAt}`, "utf8").digest("base64url");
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

export function isAdminRequest(request: Request, now = Date.now()): boolean {
  const secret = getAdminDashboardSecret();
  if (!secret) return false;
  const value = readAdminCookie(request);
  if (!value) return false;
  const [expiresValue, receivedSignature, ...extra] = value.split(".");
  const expiresAt = Number(expiresValue);
  if (extra.length || !Number.isSafeInteger(expiresAt) || expiresAt <= now || !receivedSignature) return false;
  return equalStrings(receivedSignature, signature(expiresAt, secret));
}

export function withAdminCookie(response: Response, now = Date.now()): Response {
  const secret = getAdminDashboardSecret();
  if (!secret) return response;
  const expiresAt = now + ADMIN_SESSION_SECONDS * 1000;
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.headers.append("Set-Cookie", `${cookieName()}=${expiresAt}.${signature(expiresAt, secret)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${ADMIN_SESSION_SECONDS}${secure}`);
  return response;
}

export function withoutAdminCookie(response: Response): Response {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.headers.append("Set-Cookie", `${cookieName()}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secure}`);
  return response;
}
