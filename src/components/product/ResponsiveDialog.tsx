"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useTranslations } from "next-intl";

export function ResponsiveDialog({
  title,
  description,
  onClose,
  children,
  className = "",
  backdropClassName = "",
}: {
  title: ReactNode;
  description?: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
  backdropClassName?: string;
}) {
  const t = useTranslations("copy");
  const dialogRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseRef.current();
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
  }, []);

  return (
      <div className={`dialog-backdrop ${backdropClassName}`} role="presentation" onPointerDown={(event) => { if (event.target === event.currentTarget) onCloseRef.current(); }}>
      <section className={`message-dialog responsive-dialog ${className}`} ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="responsive-dialog-title" aria-describedby={description ? "responsive-dialog-description" : undefined}>
        <button className="dialog-close" type="button" ref={closeRef} onClick={onClose} aria-label={t("close-dialog-7b2902")}>×</button>
        <p className="dialog-kicker">{t("haratna-4e6388")}</p>
        <h2 id="responsive-dialog-title">{title}</h2>
        {description && <p id="responsive-dialog-description" className="dialog-description">{description}</p>}
        <div className="dialog-content">{children}</div>
      </section>
    </div>
  );
}
