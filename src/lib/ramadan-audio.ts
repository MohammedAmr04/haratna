export const RAMADAN_AUDIO_TRACKS = [
  {
    id: "aho-geeh",
    title: "أهو جيه يا ولاد",
    file: "اهو جيه ياولاد - الفيديو الاصلى -  احلى اغانى رمضان(MP3_70K).mp3",
  },
  {
    id: "ramadan-ahla",
    title: "رمضان أهلا — النقشبندي",
    file: "رمضان أهلا - النقشبندي (جودة عالية)(MP3_70K).mp3",
  },
  {
    id: "marhab",
    title: "مرحب شهر الصوم",
    file: "مرحب شهر الصوم(MP3_70K).mp3",
  },
] as const;

export const DEFAULT_RAMADAN_AUDIO_CHOICE = "marhab";
export const NO_RAMADAN_AUDIO_CHOICE = "headache";

export type RamadanAudioTrackId = (typeof RAMADAN_AUDIO_TRACKS)[number]["id"];
export type RamadanAudioChoice = RamadanAudioTrackId | typeof NO_RAMADAN_AUDIO_CHOICE;

export function isRamadanAudioChoice(value: string | null): value is RamadanAudioChoice {
  return value === NO_RAMADAN_AUDIO_CHOICE || RAMADAN_AUDIO_TRACKS.some((track) => track.id === value);
}

export function getRamadanAudioTrack(choice: RamadanAudioChoice) {
  return RAMADAN_AUDIO_TRACKS.find((track) => track.id === choice);
}
