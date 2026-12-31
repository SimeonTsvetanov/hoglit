// The files of our own voices where they are part of the app itself, as in the Android app: nothing is fetched and nothing is kept.
import { addressOfFile, type KeptFiles, type VoiceFile } from "./voice-file.ts";

/**
 * Returns what opens these files. The build has put them there, and fails when one is missing (app/build/voice-runtime.ts).
 *
 * @param folder - Where they lie in the app, with a slash at its end.
 */
export function readAppFiles<Name extends string>(
  files: readonly VoiceFile<Name>[],
  folder: string,
): KeptFiles<Name> {
  return {
    bytes: files.reduce((sum, file) => sum + file.bytes, 0),
    areHere: () => Promise.resolve(true),
    bring: () => Promise.resolve({ ok: true, value: true }),
    open: async () => {
      try {
        const opened = await Promise.all(
          files.map(async (file) => [file.name, await readFile(folder + addressOfFile(file))]),
        );
        return Object.fromEntries(opened) as Record<Name, Blob>;
      } catch (cause) {
        console.warn("A file of our own voices cannot be read:", cause);
        return undefined;
      }
    },
  };
}

async function readFile(address: string): Promise<Blob> {
  const answer = await fetch(address);
  if (!answer.ok) throw new Error(`${address} answered ${String(answer.status)}.`);
  return answer.blob();
}
