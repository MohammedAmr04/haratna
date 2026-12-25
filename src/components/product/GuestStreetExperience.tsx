"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import type { PublicStreet, PublicDecoration } from "@/lib/demo/public-street";
import type { OrnamentType } from "@/lib/scene/slots";
import { validateGuestDecoration } from "@/lib/forms";
import SceneExperience from "@/components/scene/SceneExperience";
import { ResponsiveDialog } from "./ResponsiveDialog";
import { SharePublicLink } from "./CopyButton";
import { usePublicUrl } from "./usePublicUrl";
import { track, type AnalyticsDecorationColor } from "@/lib/analytics";
import { localePath, translate } from "@/lib/i18n";
import { useLocale } from "@/lib/i18n/use-locale";

const ornamentTypes: { value: OrnamentType; label: string; enLabel: string; mark: string }[] = [
  { value: "lantern", label: "فانوس", enLabel: "Lantern", mark: "♙" },
  { value: "crescent", label: "هلال", enLabel: "Crescent", mark: "☾" },
  { value: "star", label: "نجمة", enLabel: "Star", mark: "✦" },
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
  const en = locale === "en";
  const t = (ar: string, english: string) => translate(locale, ar, english);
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
        if (body.error?.code === "CAPACITY") setCapacityError(t("الحارة امتلت. رسالتك لسه موجودة، تقدري تنسخيها وتحفظيها.", "This street is full. Your message is still here so you can copy and save it."));
        else if (body.error?.code === "RATE_LIMITED") setCapacityError(t("استقبلنا محاولات كتير. استني شوية وجربي تاني.", "Too many attempts. Wait a little and try again."));
        else setCapacityError(t("مش قادرين نعلّق الزينة دلوقتي. جربي تاني، ورسالتك محفوظة هنا.", "We couldn't hang your decoration. Try again; your message is still here."));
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
      setFeedback(t("اتعلقت زينتك، الحارة نورت!", "Your decoration is up. The street is brighter!"));
    } catch {
      setCapacityError(t("الاتصال فصل. جربي تاني؛ هنعيد نفس الطلب من غير ما نكرر الزينة.", "Connection lost. Try again; we'll retry the same request without duplicating your decoration."));
    } finally {
      setSubmitting(false);
    }
  };

  const publicUrl = usePublicUrl(localePath(locale, `/s/${street.publicSlug}`));
  const selectedOrnament = ornamentTypes.find((ornament) => ornament.value === draft.type) ?? ornamentTypes[0];

  return (
    <>
      <SceneExperience mode="guest" ownerName={street.ownerName} decorationCount={decorations.length} ornaments={decorations} onDecorationSelect={openPicker} onLanguageSwitch={() => !draft.message.trim() && !draft.senderName.trim() || window.confirm(t("الرسالة اللي كتبتيها هتضيع لو غيرتي اللغة. تكملي؟", "Your unsent message will be lost if you switch languages. Continue?"))} />
      <div className="guest-share-row"><span>{t("عجبتك الحارة؟ خلي أصحابك يزوروها.", "Like this street? Invite your friends to visit.")}</span><SharePublicLink url={publicUrl} surface="public_street" /></div>
      <p className="guest-feedback" role="status" aria-live="polite">{feedback}</p>

      {pickerOpen && (
        <ResponsiveDialog title={t("علّق زينة وسيب كلمة حلوة", "Hang a decoration and leave a kind message")} description={t("رسالتك خاصة بصاحبة الحارة، ومش بتظهر للزوار.", "Your message is private to the street owner and is not shown to visitors.")} onClose={closePicker} className="ornament-picker">
          {capacityError && <p className="form-alert" role="alert">{capacityError}</p>}
          <div className="ornament-preview" aria-live="polite">
            <span className="ornament-preview-mark" style={{ color: palette.find((item) => item.value === draft.color)?.color }}>{selectedOrnament.mark}</span>
            <div><strong>{en ? selectedOrnament.enLabel : selectedOrnament.label}</strong><small>{t("هتتعلق في أول مكان فاضي", "It will hang in the next free spot")}</small></div>
            <span className="selected-slot" aria-label={en ? `Selected spot ${selectedSlot ?? "automatic"}` : `المكان المحدد ${selectedSlot ?? "تلقائي"}`}>{t("مكان تلقائي", "Automatic spot")}</span>
          </div>

          <form className="decoration-form" onSubmit={submit} noValidate>
            <fieldset className="form-fieldset">
              <legend>{t("اختار شكل الزينة", "Choose a decoration")}</legend>
              <div className="type-choices">
                {ornamentTypes.map((ornament) => <button key={ornament.value} type="button" className={`type-choice ${draft.type === ornament.value ? "is-selected" : ""}`} aria-pressed={draft.type === ornament.value} onClick={() => { idempotencyRef.current = null; setDraft((current) => ({ ...current, type: ornament.value })); track({ name: "decoration_selected", properties: { type: ornament.value, color: draft.color } }); }}><span aria-hidden="true">{ornament.mark}</span><small>{en ? ornament.enLabel : ornament.label}</small></button>)}
              </div>
            </fieldset>

            <fieldset className="form-fieldset color-fieldset">
              <legend>{t("اللون", "Color")}</legend>
              <div className="color-choices">
                {palette.map((color) => <button key={color.value} type="button" className={`color-choice ${draft.color === color.value ? "is-selected" : ""}`} style={{ "--swatch": color.color } as React.CSSProperties} aria-label={en ? color.enLabel : color.label} aria-pressed={draft.color === color.value} onClick={() => { idempotencyRef.current = null; setDraft((current) => ({ ...current, color: color.value })); track({ name: "decoration_selected", properties: { type: draft.type, color: color.value } }); }} />)}
              </div>
            </fieldset>

            <label className="form-field">
              <span>{t("رسالتك", "Your message")} <small>{t("(لحد ٥٠٠ حرف)", "(up to 500 characters)")}</small></span>
              <textarea rows={4} maxLength={520} value={draft.message} onChange={(event) => { idempotencyRef.current = null; setDraft((current) => ({ ...current, message: event.target.value })); setErrors((current) => ({ ...current, message: undefined })); }} aria-invalid={Boolean(errors.message)} aria-describedby={errors.message ? "decoration-message-error" : "decoration-message-count"} placeholder={t("اكتب كلمة حلوة تفضل فاكرة…", "Write a kind message they'll remember…")} dir="auto" />
              {errors.message ? <small className="field-error" id="decoration-message-error" role="alert">{errors.message}</small> : <small className="field-help" id="decoration-message-count">{new Intl.NumberFormat(locale).format(draft.message.length)} / {new Intl.NumberFormat(locale).format(500)}</small>}
            </label>
            {!draft.isAnonymous && <label className="form-field">
              <span>{t("اسمك اللي هيظهر", "Name shown to the owner")}</span>
              <input maxLength={50} value={draft.senderName} onChange={(event) => { idempotencyRef.current = null; setDraft((current) => ({ ...current, senderName: event.target.value })); setErrors((current) => ({ ...current, senderName: undefined })); }} aria-invalid={Boolean(errors.senderName)} aria-describedby={errors.senderName ? "sender-name-error" : undefined} placeholder={t("اسمك الأول", "Your first name")} dir="auto" />
              {errors.senderName && <small className="field-error" id="sender-name-error" role="alert">{errors.senderName}</small>}
            </label>}
            <label className="anonymous-toggle"><input type="checkbox" checked={draft.isAnonymous} onChange={(event) => { idempotencyRef.current = null; setDraft((current) => ({ ...current, isAnonymous: event.target.checked })); setErrors((current) => ({ ...current, senderName: undefined })); }} /><span className="checkmark" aria-hidden="true" /><span>{t("ابعتها من غير اسم", "Send anonymously")}</span></label>
            <div className="picker-footer"><span>{t("رسالتك بتفضل خاصة لصاحبة الحارة.", "Your message stays private to the street owner.")}</span><button type="submit" className="primary-button" disabled={submitting || decorations.length >= 12}>{submitting ? t("بعلّق الزينة…", "Hanging decoration…") : t("علّق الزينة", "Hang decoration")} <span aria-hidden="true">←</span></button></div>
            {decorations.length >= 12 && <p className="field-error capacity-note" role="status">{t("الحارة وصلت لسعتها في المعاينة دي.", "This street has reached its decoration limit.")}</p>}
          </form>
        </ResponsiveDialog>
      )}
    </>
  );
}
