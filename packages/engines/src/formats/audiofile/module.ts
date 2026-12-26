// The manifest of this module. Every reader loads it with the first screen, so the rest comes when it is needed: what knows its files
// with the first book that is added, and the opener with the first of its own.
import { defineModule } from "@app/core/contracts";
import { audiofileWords } from "./words.ts";

/** Describes `engine.audiofile`. */
export const engineAudiofile = defineModule({
  id: "engine.audiofile",
  wave: 2,
  what: "MP3, M4B/M4A, Opus, Vorbis, FLAC, WAV: chapters, cover, tags; several files as one book",
  needs: ["core.contracts"],
  switchedOff: { by: ["release"], readerNotices: "Audio files do not open" },
  emits: [],
  hears: {},
  opens: {
    knows: () => import("./knows-sound.ts").then((file) => file.knowsSound),
    medium: "audio",
    opener: () => import("./opener.ts").then((file) => file.soundOpener),
  },
  words: audiofileWords,
  publicWords: { sentence: "public.sentence", questions: [] },
});
