"use client";

import { useState } from "react";
import { track } from "@/lib/analytics";

export function CopyButton({ value, label, copiedLabel = "اتنسخ" }: { value: string; label: string; copiedLabel?: string }) {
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
      <button type="button" className="copy-button" onClick={copy}>{copied ? copiedLabel : label}</button>
      <span className="copy-feedback" role="status" aria-live="polite">{failed ? "النسخ مش متاح هنا. حدّد الرابط وانسخه." : copied ? "تم النسخ." : ""}</span>
    </div>
  );
}

export function SharePublicLink({ url, surface }: { url: string; surface?: "created_street" | "public_street" }) {
  const [status, setStatus] = useState<"idle" | "shared" | "copied" | "failed">("idle");
  const share = async () => {
    try {
      if (navigator.share) {
        if (surface) track({ name: "share_clicked", properties: { channel: "native_share", surface } });
        await navigator.share({ title: "حارة أمينة", text: "تعالى نوّر حارتنا بزينة ورسالة حلوة", url });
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

  return <div className="share-action"><button type="button" className="share-button" onClick={share}>شارك الحارة</button><span className="copy-feedback" role="status" aria-live="polite">{status === "shared" ? "اتشاركت الحارة." : status === "copied" ? "الرابط اتنسخ." : status === "failed" ? "انسخ الرابط من الخانة اللي فوق." : ""}</span></div>;
}
