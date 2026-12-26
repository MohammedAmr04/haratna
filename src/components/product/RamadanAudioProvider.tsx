"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useSyncExternalStore, type ReactNode } from "react";
import {
  DEFAULT_RAMADAN_AUDIO_CHOICE,
  getRamadanAudioTrack,
  isRamadanAudioChoice,
  NO_RAMADAN_AUDIO_CHOICE,
  type RamadanAudioChoice,
} from "@/lib/ramadan-audio";

const STORAGE_KEY = "haratna.ramadan-audio-choice";
const CHOICE_EVENT = "haratna:ramadan-audio-choice";
let choiceSnapshot: RamadanAudioChoice = DEFAULT_RAMADAN_AUDIO_CHOICE;

type RamadanAudioContextValue = {
  choice: RamadanAudioChoice;
  selectChoice: (choice: RamadanAudioChoice) => void;
  resumePlayback: () => void;
};

const RamadanAudioContext = createContext<RamadanAudioContextValue | null>(null);

function getSavedChoice(): RamadanAudioChoice {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (isRamadanAudioChoice(stored)) return stored;
  } catch {
    // The default track remains available when storage is unavailable.
  }
  return choiceSnapshot;
}

function subscribeToChoice(onChange: () => void) {
  const onStorage = () => {
    choiceSnapshot = getSavedChoice();
    onChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(CHOICE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CHOICE_EVENT, onChange);
  };
}

export function RamadanAudioProvider({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const choiceRef = useRef<RamadanAudioChoice>(DEFAULT_RAMADAN_AUDIO_CHOICE);
  const choice = useSyncExternalStore<RamadanAudioChoice>(
    subscribeToChoice,
    getSavedChoice,
    () => DEFAULT_RAMADAN_AUDIO_CHOICE,
  );

  const playChoice = useCallback((nextChoice: RamadanAudioChoice) => {
    const audio = audioRef.current;
    const track = getRamadanAudioTrack(nextChoice);
    if (!audio || !track) return;

    const source = `/audio/${encodeURIComponent(track.file)}`;
    if (audio.getAttribute("src") !== source) {
      audio.src = source;
      audio.load();
    }
    audio.loop = true;
    audio.volume = 0.4;
    void audio.play().catch(() => {
      // Browsers may block audible autoplay until the first user interaction.
    });
  }, []);

  const selectChoice = useCallback((nextChoice: RamadanAudioChoice) => {
    choiceRef.current = nextChoice;
    choiceSnapshot = nextChoice;
    try {
      window.localStorage.setItem(STORAGE_KEY, nextChoice);
    } catch {
      // Playback still works if this browser blocks local storage.
    }
    window.dispatchEvent(new Event(CHOICE_EVENT));

    const audio = audioRef.current;
    if (nextChoice === NO_RAMADAN_AUDIO_CHOICE) {
      audio?.pause();
      if (audio) {
        audio.removeAttribute("src");
        audio.load();
      }
      return;
    }

    playChoice(nextChoice);
  }, [playChoice]);

  const resumePlayback = useCallback(() => {
    if (choiceRef.current !== NO_RAMADAN_AUDIO_CHOICE) playChoice(choiceRef.current);
  }, [playChoice]);

  useEffect(() => {
    choiceRef.current = choice;
    if (choice !== NO_RAMADAN_AUDIO_CHOICE) playChoice(choice);
    else audioRef.current?.pause();
  }, [choice, playChoice]);

  useEffect(() => {
    const resumeAfterGesture = () => {
      if (choiceRef.current !== NO_RAMADAN_AUDIO_CHOICE) playChoice(choiceRef.current);
    };
    window.addEventListener("pointerdown", resumeAfterGesture);
    window.addEventListener("keydown", resumeAfterGesture);
    return () => {
      window.removeEventListener("pointerdown", resumeAfterGesture);
      window.removeEventListener("keydown", resumeAfterGesture);
    };
  }, [playChoice]);

  const value = useMemo(() => ({ choice, selectChoice, resumePlayback }), [choice, selectChoice, resumePlayback]);

  return (
    <RamadanAudioContext.Provider value={value}>
      {children}
      <audio ref={audioRef} aria-hidden="true" preload="auto" />
    </RamadanAudioContext.Provider>
  );
}

export function useRamadanAudio() {
  const context = useContext(RamadanAudioContext);
  if (!context) throw new Error("useRamadanAudio must be used inside RamadanAudioProvider");
  return context;
}
