"use client";

import { localePath } from "@/lib/i18n";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { validateStreetCreation } from "@/lib/forms";
import { track } from "@/lib/analytics";
import { usePublicUrl } from "./usePublicUrl";
import { CopyButton, SharePublicLink } from "./CopyButton";
import { ProductShell } from "./SiteHeader";
import { useLocale, useTranslations } from "next-intl";
import { defaultStreetCustomization, type StreetCustomization } from "@/lib/scene/customization";
import { downloadStreetShareImage } from "@/lib/share-image";

const StreetPreview = dynamic(() => import("@/components/scene/StreetScene").then((module) => module.StreetScene), { ssr: false });

export function CreateStreetFlow() {
  const locale = useLocale();
  const t = useTranslations("copy");
  const [ownerName, setOwnerName] = useState("");
  const [email, setEmail] = useState("");
  const [customization, setCustomization] = useState<StreetCustomization>(defaultStreetCustomization);
  const [previewFailed, setPreviewFailed] = useState(false);
  const [errors, setErrors] = useState<{ ownerName?: string; email?: string }>({});
  const [createdStreet, setCreatedStreet] = useState<{
    publicSlug: string;
    ownerName: string;
    accessCode: string;
    emailVerificationPending: boolean;
    emailDeliveryFailed: boolean;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [savedCodeConfirmed, setSavedCodeConfirmed] = useState(false);
  const [imageStatus, setImageStatus] = useState("");
  const idempotencyKey = useRef<string | null>(null);
  const startTracked = useRef(false);
  const publicUrl = usePublicUrl(localePath(locale, createdStreet ? `/s/${createdStreet.publicSlug}` : "/"));

  useEffect(() => {
    if (startTracked.current) return;
    startTracked.current = true;
    track({ name: "create_street_started", properties: { entry_source: "landing" } });
  }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = validateStreetCreation({ ownerName, email }, locale);
    if (!result.valid) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    setSubmitError("");
    setSubmitting(true);
    idempotencyKey.current ??= crypto.randomUUID();
    try {
      const response = await fetch("/api/streets", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": idempotencyKey.current, "Accept-Language": locale },
        body: JSON.stringify({ ...result.value, customization }),
      });
      const payload = await response.json() as { data?: typeof createdStreet };
      if (!response.ok || !payload.data) throw new Error(t("we-couldn-t-create-your-street-right-n-541cf7"));
      setOwnerName(payload.data.ownerName);
      setCreatedStreet(payload.data);
      track({ name: "street_created", properties: {} });
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : t("we-couldn-t-create-your-street-please--562355"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ProductShell onLanguageSwitch={() => !createdStreet && !ownerName.trim() && !email.trim() && customization === defaultStreetCustomization || window.confirm(createdStreet ? t("your-code-won-t-appear-again-after-swi-c2e175") : t("your-unsaved-form-entries-will-be-lost-3b3b7e"))}>
      <div className="flow-heading">
        <Link className="back-link" href={localePath(locale, "/")}>← {t("back-to-the-street-0bff6f")}</Link>
        <p className="eyebrow"><span /> {t("your-street-starts-here-9c7d54")} <span /></p>
        <h1>{createdStreet ? t("your-street-is-ready-5a0da9") : t("let-s-light-up-your-street-3cd96c")}</h1>
        <p data-clarity-mask={createdStreet ? "true" : undefined}>{createdStreet ? <>{t("congratulations-3c305b")} <bdi dir="auto">{ownerName}</bdi>{t("here-are-the-keys-to-your-street-4bf0f7")}</> : t("enter-your-name-then-share-your-ramada-b85d86")}</p>
      </div>

      {!createdStreet ? (
        <form className="flow-card create-form" onSubmit={submit} noValidate>
          <div className="demo-notice">{t("your-private-details-stay-private-the--63ee10")}</div>
          <div className="creation-preview" aria-label={t("create-preview-title")}>
            {previewFailed ? <div className="creation-preview-fallback" role="img" aria-label={t("create-preview-fallback")}>☾</div> : <StreetPreview onOrnamentClick={() => {}} onFallback={() => setPreviewFailed(true)} fullCapacity={false} ornaments={[]} customization={customization} locale={locale} />}
            <span className="creation-preview-name">{ownerName.trim() ? <>{t("street-of-846307")} <bdi dir="auto">{ownerName.trim()}</bdi></> : t("create-preview-name")}</span>
          </div>
          <p className="field-help">{t("create-preview-title")}</p>
          <label className="form-field">
            <span>{t("name-shown-on-your-street-92a090")} <b aria-hidden="true">*</b></span>
            <input data-clarity-mask="true" autoComplete="name" maxLength={60} value={ownerName} onChange={(event) => { idempotencyKey.current = null; setOwnerName(event.target.value); }} aria-invalid={Boolean(errors.ownerName)} aria-describedby={errors.ownerName ? "owner-name-error" : undefined} placeholder={t("example-amina-ceed2e")} dir="auto" />
            {errors.ownerName && <small className="field-error" id="owner-name-error" role="alert">{errors.ownerName}</small>}
          </label>
          <label className="form-field">
            <span>{t("recovery-email-495cbc")} <small>{t("optional-b16c7a")}</small></span>
            <input data-clarity-mask="true" type="email" inputMode="email" autoComplete="email" dir="ltr" value={email} onChange={(event) => { idempotencyKey.current = null; setEmail(event.target.value); }} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? "email-error" : "email-help"} placeholder="name@example.com" />
            {errors.email ? <small className="field-error" id="email-error" role="alert">{errors.email}</small> : <small className="field-help" id="email-help">{t("if-you-lose-your-code-you-can-recover--6e8be2")}</small>}
          </label>
          <fieldset className="create-appearance">
            <legend>{t("appearance")}</legend>
            <label><span>{t("building-colors")}</span><select value={customization.buildingPalette} onChange={(event) => { idempotencyKey.current = null; setCustomization((value) => ({ ...value, buildingPalette: event.target.value as StreetCustomization["buildingPalette"] })); }}><option value="sand">{t("sand-palette")}</option><option value="terracotta">{t("terracotta-palette")}</option><option value="blue">{t("blue-palette")}</option></select></label>
            <label><span>{t("atmosphere")}</span><select value={customization.atmosphere} onChange={(event) => { idempotencyKey.current = null; setCustomization((value) => ({ ...value, atmosphere: event.target.value as StreetCustomization["atmosphere"] })); }}><option value="night">{t("night-atmosphere")}</option><option value="sunset">{t("sunset-atmosphere")}</option><option value="suhoor">{t("suhoor-atmosphere")}</option></select></label>
            <label><span>{t("facade-details")}</span><select value={customization.facadeStyle} onChange={(event) => { idempotencyKey.current = null; setCustomization((value) => ({ ...value, facadeStyle: event.target.value as StreetCustomization["facadeStyle"] })); }}><option value="arches">{t("arched-facades")}</option><option value="mashrabiya">{t("mashrabiya-facades")}</option><option value="rooftops">{t("rooftop-facades")}</option></select></label>
          </fieldset>
          {submitError && <p className="field-error" role="alert">{submitError}</p>}
          <button className="primary-button flow-submit" type="submit" disabled={submitting}>{submitting ? t("creating-your-street-c5d642") : t("create-my-street-70da43")} <span aria-hidden="true">←</span></button>
          <p className="form-footnote">{t("no-account-or-password-needed-890bf2")}</p>
        </form>
      ) : (
        <section className="success-card" aria-live="polite">
          <span className="success-mark" aria-hidden="true">✓</span>
          <h2>{t("your-street-awaits-029ec8")}</h2>
          <p className="success-copy">{savedCodeConfirmed ? t("share-the-link-with-friends-keep-the-c-58985b") : t("create-save-code-first")}</p>

          {createdStreet.emailVerificationPending && <p className="demo-notice" role="status">{createdStreet.emailDeliveryFailed ? t("your-street-is-ready-but-the-verificat-28e4e3") : t("we-sent-an-email-to-verify-your-recove-f898c7")}</p>}

          <div className="share-panel private-code-panel" data-clarity-mask="true">
            <div className="panel-label"><span className="panel-icon private-icon" aria-hidden="true">⌑</span><div><strong>{t("private-access-code-4ab4c7")}</strong><small>{t("do-not-send-it-with-the-link-8d9800")}</small></div><span className="private-badge">{t("only-for-you-33c822")}</span></div>
            <div className="private-code-row"><code dir="ltr">{createdStreet.accessCode}</code><CopyButton value={createdStreet.accessCode} label={t("copy-code-6c1069")} copiedLabel={t("code-copied-1cca33")} /></div>
            <p className="private-warning"><span aria-hidden="true">!</span> {t("save-your-code-and-never-share-it-e0e956")}</p>
            <small className="demo-code-note">{t("this-code-won-t-be-shown-again-keep-it-26e7cd")}</small>
          </div>

          {!savedCodeConfirmed && <button className="primary-button flow-submit" type="button" onClick={() => setSavedCodeConfirmed(true)}>{t("create-code-saved-continue")}</button>}

          {savedCodeConfirmed && <div className="share-panel public-share-panel" data-clarity-mask="true">
            <div className="panel-label"><span className="panel-icon" aria-hidden="true">↗</span><div><strong>{t("your-street-link-13f5ff")}</strong><small>{t("send-this-to-friends-867af0")}</small></div><span className="public-badge">{t("shareable-ae38aa")}</span></div>
            <div className="copy-row"><input readOnly aria-label={t("public-street-link-4abb19")} value={publicUrl} dir="ltr" /><CopyButton value={publicUrl} label={t("copy-link-2f84ee")} /></div>
            <SharePublicLink url={publicUrl} surface="created_street" />
            <button className="secondary-link" type="button" onClick={async () => { try { await downloadStreetShareImage({ ownerName, url: publicUrl, locale, customization }); setImageStatus(t("create-image-saved")); } catch { setImageStatus(t("create-image-failed")); } }}>{t("create-save-image")}</button>
            <span className="copy-feedback" role="status">{imageStatus}</span>
          </div>}

          {savedCodeConfirmed && <div className="success-actions" data-clarity-mask="true"><Link className="primary-button" href={localePath(locale, `/s/${createdStreet.publicSlug}`)}>{t("open-street-ded153")} <span aria-hidden="true">←</span></Link><Link className="secondary-link" href={localePath(locale, "/my-street")}>{t("open-my-dashboard-ff0ba1")}</Link></div>}
        </section>
      )}
    </ProductShell>
  );
}
