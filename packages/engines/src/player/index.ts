// The door of engine.player, imported as "@app/engines/player". What others may use is named here, one by one.
export { enginePlayer } from "./module.ts";
export { openSound } from "./open-sound.ts";
export type { OpenSound, SoundState } from "./open-sound.ts";
export { openPlayer } from "./player.ts";
export type { Player, PlayerSource, PlayerState } from "./player-contract.ts";
export { AS_RECORDED, clampLouder, MOST_LOUDER_BY } from "./recording-sound.ts";
export type { RecordingSound } from "./recording-sound.ts";
export { clampSpeed, SPEEDS } from "./speeds.ts";
export { clampSecond, findChapter, timeChapters } from "./timeline.ts";
export type { TimedChapter } from "./timeline.ts";
