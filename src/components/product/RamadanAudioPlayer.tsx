"use client";

import { useId, useState } from "react";

const tracks = [
  {
    title: "أهو جيه يا ولاد",
    file: "اهو جيه ياولاد - الفيديو الاصلى -  احلى اغانى رمضان(MP3_70K).mp3",
  },
  {
    title: "رمضان أهلا — النقشبندي",
    file: "رمضان أهلا - النقشبندي (جودة عالية)(MP3_70K).mp3",
  },
  {
    title: "مرحب شهر الصوم",
    file: "مرحب شهر الصوم(MP3_70K).mp3",
  },
].map((track) => ({ ...track, src: `/audio/${encodeURIComponent(track.file)}` }));

export function RamadanAudioPlayer() {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedTrack, setSelectedTrack] = useState(tracks[2]);
  const id = useId();
  const selectId = `${id}-track`;
  const panelId = `${id}-panel`;

  return (
    <div className="ramadan-audio">
      <button
        className="ramadan-audio-toggle"
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => setIsOpen((open) => !open)}
      >
        <span aria-hidden="true">♫</span>
        <span>أصوات رمضان</span>
      </button>
      <section className="ramadan-audio-panel" id={panelId} aria-label="مشغل أصوات رمضان" hidden={!isOpen}>
          <label htmlFor={selectId}>اختيار الصوت</label>
          <select
            id={selectId}
            value={selectedTrack.src}
            onChange={(event) => {
              const nextTrack = tracks.find((track) => track.src === event.target.value);
              if (nextTrack) setSelectedTrack(nextTrack);
            }}
          >
            {tracks.map((track) => (
              <option key={track.src} value={track.src}>{track.title}</option>
            ))}
          </select>
          <audio key={selectedTrack.src} controls preload="none" src={selectedTrack.src}>
            المتصفح لا يدعم تشغيل الصوت.
          </audio>
      </section>
    </div>
  );
}
