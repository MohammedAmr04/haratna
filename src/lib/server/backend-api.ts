import "server-only";

export function backendApiUrl(path: `/api/${string}`): URL {
  const configuredOrigin = process.env.HARATNA_API_ORIGIN;
  if (!configuredOrigin) throw new Error("The Haratna API origin is not configured.");

  const origin = new URL(configuredOrigin);
  if (process.env.NODE_ENV === "production" && origin.protocol !== "https:") {
    throw new Error("The Haratna API origin must use HTTPS in production.");
  }
  if (origin.pathname !== "/" || origin.search || origin.hash) {
    throw new Error("The Haratna API origin must not include a path or query.");
  }

  return new URL(path, origin);
}
