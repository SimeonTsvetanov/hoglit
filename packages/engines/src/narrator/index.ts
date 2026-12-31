// The door of engine.narrator, imported as "@app/engines/narrator". What others may use is named here, one by one.
export { guessPace } from "./guess-pace.ts";
export { engineNarrator } from "./module.ts";
export { createNarratorVoice, type NarratorTools } from "./narrator-voice.ts";
export { type Narrator, openNarrator } from "./open-narrator.ts";
export { RUNTIME_VERSION, VOICE_PACK } from "./pack.ts";
export { type ClipHears, type ClipPlayer, createClipPlayer } from "./play-clip.ts";
export { NARRATOR_VOICES } from "./voices.ts";
export type { VoiceFileName, VoiceFiles } from "./worker/messages.ts";
