// Our own voices for both composition roots: the engine that speaks, and the store that keeps its files. Loaded with the voices of the
// device, when somebody asks for them.
import {
  createClipPlayer,
  createNarratorVoice,
  guessPace,
  NARRATOR_VOICES,
  openNarrator,
  VOICE_PACK,
  type VoiceFileName,
} from "@app/engines/narrator";
import type { KeptFiles, OwnVoices, Voice, VoiceFile } from "@app/platform/voice";

/**
 * Creates them.
 *
 * @param keep - Returns what keeps their files: `keepFiles` of the platform with a store and a folder.
 */
export function createOwnVoices(
  keep: (files: readonly VoiceFile<VoiceFileName>[]) => KeptFiles<VoiceFileName>,
): OwnVoices {
  const { bytes, areHere, bring, open, remove } = keep(VOICE_PACK);
  return {
    more: {
      voices: NARRATOR_VOICES,
      bytes,
      areHere,
      bring,
      remove,
      sampleOf: ({ name }: Voice) => `/voices/hello-${name}.mp3`,
      guessPace: () => Promise.resolve(guessPace()),
    },
    body: createNarratorVoice({
      open: async () => {
        const files = await open();
        return files && openNarrator(files);
      },
      createPlayer: createClipPlayer,
    }),
  };
}
