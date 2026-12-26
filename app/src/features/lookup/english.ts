// The English dictionary that comes with the app. In a browser it lies beside the app and is fetched when the reader asks for it;
// in the Android app it is on the device already. `pnpm dictionary:write` makes it.
import type { Result } from "@app/core/contracts";
import type { Dictionary } from "@app/core/lookup";
import { fileOfBlob } from "@app/platform/storage";
import type { GivenFile } from "@app/platform/files";

const NAME = "english.zip";

/** What it calls itself. */
const ENGLISH_NAME = "English (WordNet 3.1)";

/** Tells it from those that the reader has added from files. */
export const isEnglish = ({ name }: Pick<Dictionary, "name">): boolean => name === ENGLISH_NAME;

/** Its size. `app/test/english-dictionary.test.ts` compares it with the file. */
export const ENGLISH_BYTES = 9_599_408;

/**
 * Fetches it.
 *
 * @param onPart - Gets how much of it is here, from 0 to 1.
 */
export async function fetchEnglish(onPart: (part: number) => void): Promise<Result<GivenFile>> {
  try {
    const answer = await fetch(`/dictionaries/${NAME}`);
    if (!answer.ok || answer.body === null) {
      throw new Error(`${NAME} was answered with ${String(answer.status)}`);
    }
    const parts: Uint8Array<ArrayBuffer>[] = [];
    let bytes = 0;
    const reader = answer.body.getReader();
    for (let next = await reader.read(); !next.done; next = await reader.read()) {
      parts.push(next.value);
      bytes += next.value.length;
      onPart(Math.min(1, bytes / ENGLISH_BYTES));
    }
    return { ok: true, value: { ...fileOfBlob(new Blob(parts)), name: NAME } };
  } catch (cause) {
    return { ok: false, error: { code: "DICTIONARY_NOT_LOADED", cause } };
  }
}
