import type { OrnamentType } from "@/lib/scene/slots";

export type AnalyticsDecorationColor = "gold" | "terracotta" | "emerald" | "cream" | "blue";

export type AnalyticsEvent =
  | { name: "landing_viewed"; properties: Record<string, never> }
  | { name: "create_street_started"; properties: { entry_source: "landing" } }
  | { name: "street_created"; properties: Record<string, never> }
  | { name: "share_clicked"; properties: { channel: "native_share" | "clipboard"; surface: "created_street" | "public_street" } }
  | { name: "street_visited"; properties: Record<string, never> }
  | { name: "scene_interacted"; properties: { input: "drag" | "keyboard" } }
  | { name: "decoration_started"; properties: { surface: "public_street" } }
  | { name: "decoration_selected"; properties: { type: OrnamentType; color: AnalyticsDecorationColor } }
  | { name: "decoration_submitted"; properties: { type: OrnamentType; color: AnalyticsDecorationColor } };

export const analyticsConsentStorageKey = "haratna_analytics_consent_v2";
const distinctIdKey = "haratna_analytics_session_v2";
const projectToken = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
const apiHost = process.env.NEXT_PUBLIC_POSTHOG_HOST;

const allowedProperties: Record<AnalyticsEvent["name"], string[]> = {
  landing_viewed: [],
  create_street_started: ["entry_source"],
  street_created: [],
  share_clicked: ["channel", "surface"],
  street_visited: [],
  scene_interacted: ["input"],
  decoration_started: ["surface"],
  decoration_selected: ["type", "color"],
  decoration_submitted: ["type", "color"],
};
const allowedDecorationTypes = new Set<OrnamentType>(["lantern", "crescent", "star", "bunting", "heart", "drum"]);
const allowedDecorationColors = new Set<AnalyticsDecorationColor>(["gold", "terracotta", "emerald", "cream", "blue"]);

export function isSensitiveAnalyticsRoute(pathname: string): boolean {
  return ["/access", "/recover", "/recover/verify", "/my-street"].some((route) =>
    [route, `/en${route}`].some((path) => pathname === path || pathname.startsWith(`${path}/`)),
  );
}

export function hasAnalyticsConsent() {
  try {
    return typeof window !== "undefined" && window.localStorage.getItem(analyticsConsentStorageKey) === "granted";
  } catch {
    return false;
  }
}

export function setAnalyticsConsent(granted: boolean) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(analyticsConsentStorageKey, granted ? "granted" : "denied");
    if (!granted) window.sessionStorage.removeItem(distinctIdKey);
  } catch {
    // If browser storage is blocked, the visitor's analytics choice stays local to the UI.
  }
}

export function track(event: AnalyticsEvent) {
  try {
    if (!projectToken || !apiHost || !hasAnalyticsConsent() || typeof window === "undefined" ||
      isSensitiveAnalyticsRoute(window.location.pathname)) return;

    let distinctId = window.sessionStorage.getItem(distinctIdKey);
    if (!distinctId) {
      distinctId = crypto.randomUUID();
      window.sessionStorage.setItem(distinctIdKey, distinctId);
    }

    const incoming = event.properties as Record<string, unknown>;
    if ((event.name === "decoration_selected" || event.name === "decoration_submitted") &&
      (!allowedDecorationTypes.has(event.properties.type) || !allowedDecorationColors.has(event.properties.color))) return;
    const properties = Object.fromEntries(allowedProperties[event.name].flatMap((key) =>
      key in incoming ? [[key, incoming[key]]] : [],
    ));

    void fetch(`${apiHost.replace(/\/$/, "")}/i/v0/e/`, {
      method: "POST",
      mode: "cors",
      credentials: "omit",
      keepalive: true,
      referrerPolicy: "no-referrer",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: projectToken,
        event: event.name,
        distinct_id: distinctId,
        properties: { ...properties, $process_person_profile: false },
      }),
    }).catch(() => undefined);
  } catch {
    // Analytics failure must never interrupt the product flow.
  }
}
