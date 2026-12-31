// A voice that is loaded when somebody asks for it. Most visits read nothing aloud, and the first screen should not wait for it.
import type { VoicePort } from "./port.ts";

/**
 * Creates a body that loads the one that speaks at the first `voices`.
 *
 * @param load - Gives the body that speaks. When it fails, as without a connection, there are no voices, and the next `voices`
 * tries again.
 *
 * @example
 * createLateVoice(async () => (await import("@app/platform/voice/web")).createWebVoice());
 */
export function createLateVoice(load: () => Promise<VoicePort>): VoicePort {
  let body: VoicePort | undefined;
  return {
    voices: async () => {
      try {
        body ??= await load();
      } catch (cause) {
        console.warn("The voice did not load:", cause);
        return [];
      }
      return body.voices();
    },
    begin: (hears) => {
      if (body !== undefined) return body.begin(hears);
      const nothing = (): void => undefined; // no piece can be said yet, because each needs a voice from `voices`
      return {
        say: ({ id }) => {
          hears.failed(id);
        },
        hush: nothing,
        end: nothing,
      };
    },
    get openSettings() {
      return body?.openSettings;
    },
    get more() {
      return body?.more;
    },
  };
}
