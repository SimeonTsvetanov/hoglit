// The manifest of this module. Every reader loads it with the first screen, so it imports only what tells a sound by its first
// bytes; the rest comes when the first recording is opened.
import { defineModule } from "@app/core/contracts";
import { knowsSound } from "./knows-sound.ts";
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
    knows: knowsSound,
    medium: "audio",
    opener: () => import("./opener.ts").then((file) => file.soundOpener),
  },
  words: audiofileWords,
  publicWords: { sentence: "public.sentence", questions: [] },
});
