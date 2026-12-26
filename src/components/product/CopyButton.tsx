"use client";

import { useState } from "react";
import { track } from "@/lib/analytics";
import { useTranslations } from "next-intl";

export function CopyButton({ value, label, copiedLabel }: { value: string; label: string; copiedLabel?: string }) {
  const t = useTranslations("copy");
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setFailed(false);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
      setFailed(true);
    }
  };

  return (
    <div className="copy-action">
      <button type="button" className="copy-button" onClick={copy}>{copied ? copiedLabel ?? t("copied-8e3df4") : label}</button>
      <span className="copy-feedback" role="status" aria-live="polite">{failed ? t("copying-isn-t-available-here-select-th-e0d2bb") : copied ? t("copied-dd2ce2") : ""}</span>
    </div>
  );
}

export function SharePublicLink({ url, surface }: { url: string; surface?: "created_street" | "public_street" }) {
  const t = useTranslations("copy");
  const [status, setStatus] = useState<"idle" | "shared" | "copied" | "failed">("idle");
  const share = async () => {
    try {
      if (navigator.share) {
        if (surface) track({ name: "share_clicked", properties: { channel: "native_share", surface } });
        await navigator.share({ title: t("a-street-awaits-your-decoration-haratn-4d3806"), text: t("brighten-this-ramadan-street-with-a-de-ac7c86"), url });
        setStatus("shared");
        return;
      }
      if (surface) track({ name: "share_clicked", properties: { channel: "clipboard", surface } });
      await navigator.clipboard.writeText(url);
      setStatus("copied");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setStatus("failed");
    }
  };

  return <div className="share-action"><button type="button" className="share-button" onClick={share}>{t("share-street-b658d6")}</button><span className="copy-feedback" role="status" aria-live="polite">{status === "shared" ? t("street-shared-33f33e") : status === "copied" ? t("link-copied-ed1ed2") : status === "failed" ? t("copy-the-link-shown-here-690846") : ""}</span>{status === "failed" && <input className="share-fallback-url" readOnly aria-label={t("public-street-link-to-copy-a0b67d")} value={url} dir="ltr" onFocus={(event) => event.currentTarget.select()} />}</div>;
}
