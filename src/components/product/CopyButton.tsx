"use client";

import { useState } from "react";
import { track } from "@/lib/analytics";
import { translate } from "@/lib/i18n";
import { useLocale } from "@/lib/i18n/use-locale";

export function CopyButton({ value, label, copiedLabel }: { value: string; label: string; copiedLabel?: string }) {
  const locale = useLocale();
  const t = (ar: string, en: string) => translate(locale, ar, en);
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
      <button type="button" className="copy-button" onClick={copy}>{copied ? copiedLabel ?? t("اتنسخ", "Copied") : label}</button>
      <span className="copy-feedback" role="status" aria-live="polite">{failed ? t("النسخ مش متاح هنا. حدّد القيمة وانسخها.", "Copying isn't available here. Select the value and copy it manually.") : copied ? t("تم النسخ.", "Copied.") : ""}</span>
    </div>
  );
}

export function SharePublicLink({ url, surface }: { url: string; surface?: "created_street" | "public_street" }) {
  const locale = useLocale();
  const t = (ar: string, en: string) => translate(locale, ar, en);
  const [status, setStatus] = useState<"idle" | "shared" | "copied" | "failed">("idle");
  const share = async () => {
    try {
      if (navigator.share) {
        if (surface) track({ name: "share_clicked", properties: { channel: "native_share", surface } });
        await navigator.share({ title: t("حارة مستنية زينتك | حارتنا", "A street awaits your decoration | Haratna"), text: t("تعالى نوّر الحارة بزينة ورسالة حلوة", "Brighten this Ramadan street with a decoration and a kind private message."), url });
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

  return <div className="share-action"><button type="button" className="share-button" onClick={share}>{t("شارك الحارة", "Share street")}</button><span className="copy-feedback" role="status" aria-live="polite">{status === "shared" ? t("اتشاركت الحارة.", "Street shared.") : status === "copied" ? t("الرابط اتنسخ.", "Link copied.") : status === "failed" ? t("انسخ الرابط الظاهر هنا.", "Copy the link shown here.") : ""}</span>{status === "failed" && <input className="share-fallback-url" readOnly aria-label={t("رابط الحارة العام للنسخ", "Public street link to copy")} value={url} dir="ltr" onFocus={(event) => event.currentTarget.select()} />}</div>;
}
