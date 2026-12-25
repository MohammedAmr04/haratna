type ClarityApi = ((...args: unknown[]) => void) & { q?: unknown[][] };

declare global {
  interface Window {
    clarity?: ClarityApi;
  }
}

const projectId = process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID;

function loadClarity() {
  if (!projectId || typeof window === "undefined") return null;
  if (!window.clarity) {
    const clarity = ((...args: unknown[]) => {
      clarity.q?.push(args);
    }) as ClarityApi;
    clarity.q = [];
    window.clarity = clarity;
  }

  if (!document.getElementById("haratna-clarity-tag")) {
    const script = document.createElement("script");
    script.id = "haratna-clarity-tag";
    script.async = true;
    script.src = `https://www.clarity.ms/tag/${encodeURIComponent(projectId)}`;
    document.head.appendChild(script);
  }
  return window.clarity;
}

export function setClarityConsent(granted: boolean) {
  if (typeof window === "undefined") return;
  if (!granted) {
    window.clarity?.("consent", false);
    return;
  }

  const clarity = loadClarity();
  clarity?.("consentv2", { ad_Storage: "denied", analytics_Storage: "granted" });
}
