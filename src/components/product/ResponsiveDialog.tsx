"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { translate } from "@/lib/i18n";
import { useLocale } from "@/lib/i18n/use-locale";

export function ResponsiveDialog({
  title,
  description,
  onClose,
  children,
  className = "",
}: {
  title: ReactNode;
  description?: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}) {
  const locale = useLocale();
  const dialogRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key !== "Tab") return;
      const buttons = dialogRef.current?.querySelectorAll<HTMLElement>("button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [href]");
      if (!buttons?.length) return;
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      previousFocus?.focus();
    };
  }, [onClose]);

  return (
    <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className={`message-dialog responsive-dialog ${className}`} ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="responsive-dialog-title" aria-describedby={description ? "responsive-dialog-description" : undefined}>
        <button className="dialog-close" type="button" ref={closeRef} onClick={onClose} aria-label={translate(locale, "إغلاق النافذة", "Close dialog")}>×</button>
        <p className="dialog-kicker">{translate(locale, "حارتنا", "Haratna")}</p>
        <h2 id="responsive-dialog-title">{title}</h2>
        {description && <p id="responsive-dialog-description" className="dialog-description">{description}</p>}
        <div className="dialog-content">{children}</div>
      </section>
    </div>
  );
}
