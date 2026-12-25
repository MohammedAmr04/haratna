import "server-only";
import { getApplicationOrigin } from "./env";

export function apiResponse(data: unknown, status = 200, extraHeaders?: HeadersInit): Response {
  const headers = new Headers(extraHeaders);
  headers.set("Cache-Control", "private, no-store, max-age=0");
  headers.set("Pragma", "no-cache");
  headers.set("Referrer-Policy", "no-referrer");
  headers.set("X-Content-Type-Options", "nosniff");
  return Response.json({ data }, { status, headers });
}

export function apiError(code: string, message: string, status: number, extraHeaders?: HeadersInit): Response {
  const headers = new Headers(extraHeaders);
  headers.set("Cache-Control", "private, no-store, max-age=0");
  headers.set("Pragma", "no-cache");
  headers.set("Referrer-Policy", "no-referrer");
  headers.set("X-Content-Type-Options", "nosniff");
  return Response.json({ error: { code, message } }, { status, headers });
}

export function sameOriginRequest(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  if (request.headers.get("sec-fetch-site") === "cross-site") return false;
  try {
    const requestOrigin = new URL(request.url).origin;
    return new URL(origin).origin === getApplicationOrigin(requestOrigin);
  } catch {
    return false;
  }
}

export function clientIpKey(request: Request): string {
  const direct = request.headers.get("x-real-ip");
  const forwarded = request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim();
  return (direct || forwarded || "unknown").slice(0, 64);
}

export function requestOrigin(request: Request): string {
  return new URL(request.url).origin;
}

export function requestIdempotencyKey(request: Request): string {
  return request.headers.get("idempotency-key")?.trim() ?? "";
}

const SESSION_COOKIE = "haratna_session";
const SECURE_SESSION_COOKIE = "__Host-haratna_session";

export function sessionCookieName(): string {
  return process.env.NODE_ENV === "production" ? SECURE_SESSION_COOKIE : SESSION_COOKIE;
}

export function readSessionToken(request: Request): string | null {
  const cookieHeader = request.headers.get("cookie") ?? "";
  const name = sessionCookieName();
  for (const cookie of cookieHeader.split(";")) {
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

export function withSessionCookie(response: Response, token: string, expiresAt: Date): Response {
  const maxAge = Math.max(0, Math.floor((expiresAt.getTime() - Date.now()) / 1000));
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.headers.append("Set-Cookie", `${sessionCookieName()}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`);
  return response;
}

export function withoutSessionCookie(response: Response): Response {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.headers.append("Set-Cookie", `${sessionCookieName()}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`);
  return response;
}

export async function readJson<T>(request: Request, schema: { safeParse(value: unknown): { success: true; data: T } | { success: false } }): Promise<T | null> {
  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (contentLength > 8192 || !request.body) return null;
  try {
    const reader = request.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 8192) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    const body: unknown = JSON.parse(new TextDecoder().decode(bytes));
    const parsed = schema.safeParse(body);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
