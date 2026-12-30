"use client";

import { localePath } from "@/lib/i18n";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import type { PublicStreet, PublicDecoration } from "@/lib/demo/public-street";
import { decorationCapacity, type OrnamentType } from "@/lib/scene/slots";
import { validateGuestDecoration } from "@/lib/forms";
import SceneExperience from "@/components/scene/SceneExperience";
import { ResponsiveDialog } from "./ResponsiveDialog";
import { SharePublicLink } from "./CopyButton";
import { usePublicUrl } from "./usePublicUrl";
import { track, type AnalyticsDecorationColor } from "@/lib/analytics";
import { useLocale, useTranslations } from "next-intl";

const ornamentTypes: { value: OrnamentType; label: string; enLabel: string; mark: string }[] = [
  { value: "lantern", label: "فانوس", enLabel: "Lantern", mark: "♙" },
  { value: "crescent", label: "هلال", enLabel: "Crescent", mark: "☾" },
  { value: "star", label: "نجمة", enLabel: "Star", mark: "★" },
  { value: "bunting", label: "زينة", enLabel: "Bunting", mark: "⚑" },
  { value: "heart", label: "قلب", enLabel: "Heart", mark: "♥" },
  { value: "drum", label: "طبلة", enLabel: "Drum", mark: "◉" },
];
const palette: { value: AnalyticsDecorationColor; label: string; enLabel: string; color: string }[] = [
  { value: "gold", label: "ذهبي", enLabel: "Gold", color: "#e9b65b" },
  { value: "terracotta", label: "طوبي", enLabel: "Terracotta", color: "#ac5941" },
  { value: "emerald", label: "أخضر", enLabel: "Emerald", color: "#397d77" },
  { value: "cream", label: "كريمي", enLabel: "Cream", color: "#f5e5c8" },
  { value: "blue", label: "أزرق", enLabel: "Blue", color: "#627fa7" },
];

type Draft = { type: OrnamentType; color: AnalyticsDecorationColor; message: string; senderName: string; isAnonymous: boolean };

export function GuestStreetExperience({ street }: { street: PublicStreet }) {
  const locale = useLocale();
  const t = useTranslations("copy");
  const en = locale === "en";
  const [decorations, setDecorations] = useState<PublicDecoration[]>(street.decorations);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>({ type: "lantern", color: "gold", message: "", senderName: "", isAnonymous: false });
  const [errors, setErrors] = useState<{ message?: string; senderName?: string }>({});
  const [capacityError, setCapacityError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const idempotencyRef = useRef<{ digest: string; key: string } | null>(null);

  useEffect(() => {
    track({ name: "street_visited", properties: {} });
  }, []);

  const openPicker = useCallback((slotId: string) => {
    setSelectedSlot(slotId);
    setErrors({});
    setCapacityError("");
    setPickerOpen(true);
    track({ name: "decoration_started", properties: { surface: "public_street" } });
  }, []);
  const closePicker = useCallback(() => setPickerOpen(false), []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = validateGuestDecoration(draft, locale);
    if (!result.valid) {
      setErrors(result.errors);
      setFeedback("");
      return;
    }
    setErrors({});
    setSubmitting(true);
    const payload = { ...result.value, type: draft.type, color: draft.color };
    const digest = JSON.stringify(payload);
    if (!idempotencyRef.current || idempotencyRef.current.digest !== digest) idempotencyRef.current = { digest, key: crypto.randomUUID() };
    try {
      const response = await fetch(`/api/streets/${street.publicSlug}/decorations`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": idempotencyRef.current.key },
        body: JSON.stringify(payload),
      });
      const body = await response.json() as { data?: { decoration: PublicDecoration }; error?: { code?: string } };
      if (!response.ok || !body.data) {
        if (body.error?.code === "CAPACITY") setCapacityError(t("this-street-is-full-your-message-is-st-df7b7d"));
        else if (body.error?.code === "RATE_LIMITED") setCapacityError(t("too-many-attempts-wait-a-little-and-tr-d632fe"));
        else setCapacityError(t("we-couldn-t-hang-your-decoration-try-a-4582a1"));
        return;
      }
      idempotencyRef.current = null;
      track({ name: "decoration_submitted", properties: { type: draft.type, color: draft.color } });
      setSelectedSlot(body.data.decoration.slotId);
      const refresh = await fetch(`/api/streets/${street.publicSlug}`, { cache: "no-store" });
      if (refresh.ok) {
        const publicStreet = await refresh.json() as { data?: PublicStreet };
        if (publicStreet.data) setDecorations(publicStreet.data.decorations);
        else setDecorations((current) => [...current, body.data!.decoration]);
      } else setDecorations((current) => [...current, body.data!.decoration]);
      setDraft((current) => ({ ...current, message: "", senderName: "", isAnonymous: false }));
      setPickerOpen(false);
      setFeedback(t("your-decoration-is-up-the-street-is-br-221297"));
    } catch {
      setCapacityError(t("connection-lost-try-again-we-ll-retry--495e8a"));
    } finally {
      setSubmitting(false);
    }
  };

  const publicUrl = usePublicUrl(localePath(locale, `/s/${street.publicSlug}`));
  const selectedOrnament = ornamentTypes.find((ornament) => ornament.value === draft.type) ?? ornamentTypes[0];

  return (
    <>
      <SceneExperience mode="guest" ownerName={street.ownerName} decorationCount={decorations.length} ornaments={decorations} onDecorationSelect={openPicker} onLanguageSwitch={() => !draft.message.trim() && !draft.senderName.trim() || window.confirm(t("your-unsent-message-will-be-lost-if-yo-f5e56e"))} />
      <div className="guest-share-row"><span>{t("like-this-street-invite-your-friends-t-278f99")}</span><SharePublicLink url={publicUrl} surface="public_street" /></div>
      <p className="guest-feedback" role="status" aria-live="polite">{feedback}</p>

      {pickerOpen && (
        <ResponsiveDialog title={t("hang-a-decoration-and-leave-a-kind-mes-1b8a27")} description={t("your-message-is-private-to-the-street--c7a4b7")} onClose={closePicker} className="ornament-picker">
          {capacityError && <p className="form-alert" role="alert">{capacityError}</p>}
          <div className="ornament-preview" aria-live="polite">
            <span className="ornament-preview-mark" style={{ color: palette.find((item) => item.value === draft.color)?.color }}>{selectedOrnament.mark}</span>
            <div><strong>{en ? selectedOrnament.enLabel : selectedOrnament.label}</strong><small>{t("it-will-hang-in-the-next-free-spot-839cb9")}</small></div>
            <span className="selected-slot" aria-label={en ? `Selected spot ${selectedSlot ?? "automatic"}` : `المكان المحدد ${selectedSlot ?? "تلقائي"}`}>{t("automatic-spot-e87921")}</span>
          </div>

          <form className="decoration-form" onSubmit={submit} noValidate>
            <fieldset className="form-fieldset">
              <legend>{t("choose-a-decoration-9c889e")}</legend>
              <div className="type-choices">
                {ornamentTypes.map((ornament) => <button key={ornament.value} type="button" className={`type-choice ${draft.type === ornament.value ? "is-selected" : ""}`} aria-pressed={draft.type === ornament.value} onClick={() => { idempotencyRef.current = null; setDraft((current) => ({ ...current, type: ornament.value })); track({ name: "decoration_selected", properties: { type: ornament.value, color: draft.color } }); }}><span aria-hidden="true">{ornament.mark}</span><small>{en ? ornament.enLabel : ornament.label}</small></button>)}
              </div>
            </fieldset>

            <fieldset className="form-fieldset color-fieldset">
              <legend>{t("color-1d0c83")}</legend>
              <div className="color-choices">
                {palette.map((color) => <button key={color.value} type="button" className={`color-choice ${draft.color === color.value ? "is-selected" : ""}`} style={{ "--swatch": color.color } as React.CSSProperties} aria-label={en ? color.enLabel : color.label} aria-pressed={draft.color === color.value} onClick={() => { idempotencyRef.current = null; setDraft((current) => ({ ...current, color: color.value })); track({ name: "decoration_selected", properties: { type: draft.type, color: color.value } }); }} />)}
              </div>
            </fieldset>

            <label className="form-field">
              <span>{t("your-message-f190c9")} <small>{t("up-to-500-characters-835506")}</small></span>
              <textarea rows={4} maxLength={520} value={draft.message} onChange={(event) => { idempotencyRef.current = null; setDraft((current) => ({ ...current, message: event.target.value })); setErrors((current) => ({ ...current, message: undefined })); }} aria-invalid={Boolean(errors.message)} aria-describedby={errors.message ? "decoration-message-error" : "decoration-message-count"} placeholder={t("write-a-kind-message-they-ll-remember-f9ef8d")} dir="auto" />
              {errors.message ? <small className="field-error" id="decoration-message-error" role="alert">{errors.message}</small> : <small className="field-help" id="decoration-message-count">{new Intl.NumberFormat(locale).format(draft.message.length)} / {new Intl.NumberFormat(locale).format(500)}</small>}
            </label>
            {!draft.isAnonymous && <label className="form-field">
              <span>{t("name-shown-to-the-owner-092a62")}</span>
              <input maxLength={50} value={draft.senderName} onChange={(event) => { idempotencyRef.current = null; setDraft((current) => ({ ...current, senderName: event.target.value })); setErrors((current) => ({ ...current, senderName: undefined })); }} aria-invalid={Boolean(errors.senderName)} aria-describedby={errors.senderName ? "sender-name-error" : undefined} placeholder={t("your-first-name-8ee982")} dir="auto" />
              {errors.senderName && <small className="field-error" id="sender-name-error" role="alert">{errors.senderName}</small>}
            </label>}
            <label className="anonymous-toggle"><input type="checkbox" checked={draft.isAnonymous} onChange={(event) => { idempotencyRef.current = null; setDraft((current) => ({ ...current, isAnonymous: event.target.checked })); setErrors((current) => ({ ...current, senderName: undefined })); }} /><span className="checkmark" aria-hidden="true" /><span>{t("send-anonymously-0606da")}</span></label>
            <div className="picker-footer"><span>{t("your-message-stays-private-to-the-stre-cc46f2")}</span><button type="submit" className="primary-button" disabled={submitting || decorations.length >= decorationCapacity}>{submitting ? t("hanging-decoration-d0e8d0") : t("hang-decoration-195c26")} <span aria-hidden="true">←</span></button></div>
            {decorations.length >= decorationCapacity && <p className="field-error capacity-note" role="status">{t("this-street-has-reached-its-decoration-cdf04d")}</p>}
          </form>
        </ResponsiveDialog>
      )}
    </>
  );
}
