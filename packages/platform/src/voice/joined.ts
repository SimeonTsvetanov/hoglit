// Two bodies as one: the voices of the device, and voices of our own beside them. Each piece goes to the body that has its voice.
import type { OwnVoices, Speaker, SpokenPiece, VoiceHears, VoicePort } from "./port.ts";

/** Speaks through both, one after the other: a book can have a chapter in another language. */
function beginOn(device: VoicePort, { more, body }: OwnVoices, hears: VoiceHears): Speaker {
  const ownIds = new Set(more.voices.map(({ id }) => id));
  const speakers = new Map<VoicePort, Speaker>();
  /** The pieces that a body has, and that body. */
  const given = new Set<string>();
  let speaking: VoicePort | undefined;
  /** What waits until the other body has said everything. */
  let waiting: SpokenPiece[] = [];
  let isEnded = false;

  const forget = (): void => {
    given.clear();
    waiting = [];
  };
  const heard: VoiceHears = {
    began: hears.began,
    ended: (id) => {
      given.delete(id);
      hears.ended(id);
      handOver();
    },
    failed: (id) => {
      forget();
      hears.failed(id);
    },
    interrupted: () => {
      forget();
      hears.interrupted();
    },
  };
  const speakerOf = (port: VoicePort): Speaker => {
    const speaker = speakers.get(port) ?? port.begin(heard);
    speakers.set(port, speaker);
    return speaker;
  };

  function handOver(): void {
    for (let piece = waiting[0]; piece !== undefined; piece = waiting[0]) {
      const port = ownIds.has(piece.voice.id) ? body : device;
      if (given.size > 0 && port !== speaking) return;
      waiting.shift();
      speaking = port;
      given.add(piece.id);
      speakerOf(port).say(piece);
    }
  }

  return {
    say: (piece) => {
      if (isEnded) return;
      waiting.push(piece);
      handOver();
    },
    hush: () => {
      forget();
      for (const speaker of speakers.values()) speaker.hush();
    },
    end: () => {
      isEnded = true;
      forget();
      for (const speaker of speakers.values()) speaker.end();
    },
  };
}

/**
 * Joins them. Ours are named as soon as they are on the device, before those of the device: whoever has chosen none hears the first of
 * ours, and in a language that ours do not speak the voice that the phone brings.
 *
 * @param device - The body for the voices of the device.
 */
export function joinVoices(device: VoicePort, own: OwnVoices): VoicePort {
  let last: Speaker | undefined;
  return {
    voices: async () => {
      const [ofDevice, areHere] = await Promise.all([device.voices(), own.more.areHere()]);
      return areHere ? [...own.more.voices, ...ofDevice] : ofDevice;
    },
    begin: (hears) => {
      last?.end();
      last = beginOn(device, own, hears);
      return last;
    },
    get openSettings() {
      return device.openSettings;
    },
    more: own.more,
  };
}
