"use client";

import { useCallback, useState, type FormEvent } from "react";
import type { PublicStreet, PublicDecoration } from "@/lib/demo/public-street";
import { addPublicDecoration } from "@/lib/demo/public-street";
import type { OrnamentType } from "@/lib/scene/slots";
import { validateGuestDecoration } from "@/lib/forms";
import SceneExperience from "@/components/scene/SceneExperience";
import { ResponsiveDialog } from "./ResponsiveDialog";
import { SharePublicLink } from "./CopyButton";
import { usePublicUrl } from "./usePublicUrl";

const ornamentTypes: { value: OrnamentType; label: string; mark: string }[] = [
  { value: "lantern", label: "فانوس", mark: "♙" },
  { value: "crescent", label: "هلال", mark: "☾" },
  { value: "star", label: "نجمة", mark: "✦" },
  { value: "bunting", label: "زينة", mark: "⚑" },
  { value: "heart", label: "قلب", mark: "♥" },
  { value: "drum", label: "طبلة", mark: "◉" },
];
const palette = [
  { value: "gold", label: "ذهبي", color: "#e9b65b" },
  { value: "terracotta", label: "طوبي", color: "#ac5941" },
  { value: "emerald", label: "أخضر", color: "#397d77" },
  { value: "cream", label: "كريمي", color: "#f5e5c8" },
  { value: "blue", label: "أزرق", color: "#627fa7" },
];

type Draft = { type: OrnamentType; color: string; message: string; senderName: string; isAnonymous: boolean };

export function GuestStreetExperience({ street }: { street: PublicStreet }) {
  const [decorations, setDecorations] = useState<PublicDecoration[]>(street.decorations);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>({ type: "lantern", color: "gold", message: "", senderName: "", isAnonymous: false });
  const [errors, setErrors] = useState<{ message?: string; senderName?: string }>({});
  const [capacityError, setCapacityError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const openPicker = useCallback((slotId: string) => {
    setSelectedSlot(slotId);
    setErrors({});
    setCapacityError("");
    setPickerOpen(true);
  }, []);
  const closePicker = useCallback(() => setPickerOpen(false), []);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = validateGuestDecoration(draft);
    if (!result.valid) {
      setErrors(result.errors);
      setFeedback("");
      return;
    }
    setErrors({});
    setSubmitting(true);
    window.setTimeout(() => {
      const [next, newDecoration] = addPublicDecoration(decorations, draft.type, draft.color);
      setSubmitting(false);
      if (!next || !newDecoration) {
        setCapacityError("الحارة امتلت. رسالتك لسه موجودة، تقدري تنسخيها وتحفظيها.");
        return;
      }
      setDecorations(next);
      setSelectedSlot(newDecoration.slotId);
      setDraft((current) => ({ ...current, message: "", senderName: "", isAnonymous: false }));
      setPickerOpen(false);
      setFeedback("اتعلقت زينتك، الحارة نورت!");
    }, 180);
  };

  const publicUrl = usePublicUrl(`/s/${street.publicSlug}`);
  const selectedOrnament = ornamentTypes.find((ornament) => ornament.value === draft.type) ?? ornamentTypes[0];

  return (
    <>
      <SceneExperience mode="guest" ownerName={street.ownerName} decorationCount={decorations.length} ornaments={decorations} onDecorationSelect={openPicker} />
      <div className="guest-share-row"><span>عجبتك الحارة؟ خلي أصحابك يزوروها.</span><SharePublicLink url={publicUrl} /></div>
      <p className="guest-feedback" role="status" aria-live="polite">{feedback}</p>

      {pickerOpen && (
        <ResponsiveDialog title="علّق زينة وسيب كلمة حلوة" description="رسالتك خاصة بصاحبة الحارة، ومش بتظهر للزوار." onClose={closePicker} className="ornament-picker">
          {capacityError && <p className="form-alert" role="alert">{capacityError}</p>}
          <div className="ornament-preview" aria-live="polite">
            <span className="ornament-preview-mark" style={{ color: palette.find((item) => item.value === draft.color)?.color }}>{selectedOrnament.mark}</span>
            <div><strong>{selectedOrnament.label}</strong><small>هتتعلق في أول مكان فاضي</small></div>
            <span className="selected-slot" aria-label={`المكان المحدد ${selectedSlot ?? "تلقائي"}`}>مكان تلقائي</span>
          </div>

          <form className="decoration-form" onSubmit={submit} noValidate>
            <fieldset className="form-fieldset">
              <legend>اختار شكل الزينة</legend>
              <div className="type-choices">
                {ornamentTypes.map((ornament) => <button key={ornament.value} type="button" className={`type-choice ${draft.type === ornament.value ? "is-selected" : ""}`} aria-pressed={draft.type === ornament.value} onClick={() => setDraft((current) => ({ ...current, type: ornament.value }))}><span aria-hidden="true">{ornament.mark}</span><small>{ornament.label}</small></button>)}
              </div>
            </fieldset>

            <fieldset className="form-fieldset color-fieldset">
              <legend>اللون</legend>
              <div className="color-choices">
                {palette.map((color) => <button key={color.value} type="button" className={`color-choice ${draft.color === color.value ? "is-selected" : ""}`} style={{ "--swatch": color.color } as React.CSSProperties} aria-label={color.label} aria-pressed={draft.color === color.value} onClick={() => setDraft((current) => ({ ...current, color: color.value }))} />)}
              </div>
            </fieldset>

            <label className="form-field">
              <span>رسالتك <small>(لحد ٥٠٠ حرف)</small></span>
              <textarea rows={4} maxLength={520} value={draft.message} onChange={(event) => { setDraft((current) => ({ ...current, message: event.target.value })); setErrors((current) => ({ ...current, message: undefined })); }} aria-invalid={Boolean(errors.message)} aria-describedby={errors.message ? "decoration-message-error" : "decoration-message-count"} placeholder="اكتب كلمة حلوة تفضل فاكرة…" />
              {errors.message ? <small className="field-error" id="decoration-message-error" role="alert">{errors.message}</small> : <small className="field-help" id="decoration-message-count">{new Intl.NumberFormat("ar-EG").format(draft.message.length)} / ٥٠٠</small>}
            </label>
            {!draft.isAnonymous && <label className="form-field">
              <span>اسمك اللي هيظهر</span>
              <input maxLength={50} value={draft.senderName} onChange={(event) => { setDraft((current) => ({ ...current, senderName: event.target.value })); setErrors((current) => ({ ...current, senderName: undefined })); }} aria-invalid={Boolean(errors.senderName)} aria-describedby={errors.senderName ? "sender-name-error" : undefined} placeholder="اسمك الأول" />
              {errors.senderName && <small className="field-error" id="sender-name-error" role="alert">{errors.senderName}</small>}
            </label>}
            <label className="anonymous-toggle"><input type="checkbox" checked={draft.isAnonymous} onChange={(event) => { setDraft((current) => ({ ...current, isAnonymous: event.target.checked })); setErrors((current) => ({ ...current, senderName: undefined })); }} /><span className="checkmark" aria-hidden="true" /><span>ابعتها من غير اسم</span></label>
            <div className="picker-footer"><span>رسالتك بتفضل خاصة لصاحبة الحارة.</span><button type="submit" className="primary-button" disabled={submitting || decorations.length >= 12}>{submitting ? "بعلّق الزينة…" : "علّق الزينة"} <span aria-hidden="true">←</span></button></div>
            {decorations.length >= 12 && <p className="field-error capacity-note" role="status">الحارة وصلت لسعتها في المعاينة دي.</p>}
          </form>
        </ResponsiveDialog>
      )}
    </>
  );
}
