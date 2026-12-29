"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import {
  NO_RAMADAN_AUDIO_CHOICE,
  RAMADAN_AUDIO_TRACKS,
  type RamadanAudioChoice,
} from "@/lib/ramadan-audio";
import { useRamadanAudio } from "./RamadanAudioProvider";

export function RamadanAudioPlayer() {
  const t = useTranslations("copy");
  const { choice, selectChoice, resumePlayback } = useRamadanAudio();
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const options: { id: RamadanAudioChoice; title: string }[] = [
    ...RAMADAN_AUDIO_TRACKS.map((track) => ({ id: track.id, title: track.title })),
    { id: NO_RAMADAN_AUDIO_CHOICE, title: t("audio-no-sound") },
  ];

  useEffect(() => {
    if (!isOpen) return;
    const dismissOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) setIsOpen(false);
    };
    const dismissOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setIsOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("pointerdown", dismissOutside);
    document.addEventListener("keydown", dismissOnEscape);
    return () => {
      document.removeEventListener("pointerdown", dismissOutside);
      document.removeEventListener("keydown", dismissOnEscape);
    };
  }, [isOpen]);

  return (
    <div className="ramadan-audio" ref={rootRef}>
      <button
        ref={buttonRef}
        className={`ramadan-audio-toggle${choice === NO_RAMADAN_AUDIO_CHOICE ? " ramadan-audio-muted" : ""}`}
        type="button"
        aria-label={t("audio-picker")}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-controls={panelId}
        onClick={() => {
          resumePlayback();
          setIsOpen((open) => !open);
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M3 9v6h4l5 4V5L7 9H3Z" />
          {choice === NO_RAMADAN_AUDIO_CHOICE ? (
            <path d="m16 9 5 6m0-6-5 6" />
          ) : (
            <path d="M15 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12" />
          )}
        </svg>
      </button>
      <section
        className="ramadan-audio-panel"
        id={panelId}
        role="dialog"
        aria-label={t("audio-panel")}
        hidden={!isOpen}
      >
        <h2>{t("audio-choose-track")}</h2>
        <div className="ramadan-audio-options">
          {options.map((option) => (
            <button
              className="ramadan-audio-option"
              key={option.id}
              type="button"
              aria-pressed={choice === option.id}
              onClick={() => {
                selectChoice(option.id);
                setIsOpen(false);
              }}
            >
              <span>{option.title}</span>
              <span aria-hidden="true" className="ramadan-audio-check">{choice === option.id ? "✓" : ""}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
