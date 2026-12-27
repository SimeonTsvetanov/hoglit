// The ways on which words leave the app, each only when the reader asks for it: copied, given to another app, or as a file.
import type { ModuleContext } from "@app/core/contracts";
import { filesPort } from "@app/platform/files";

/** Copies words. Returns whether that worked: a browser may forbid it. */
export async function copyWords(words: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(words);
    return true;
  } catch {
    return false; // the button says so, and there is nothing else to do about it
  }
}

/**
 * Returns the function that shows words in Google Translate, to be read in this language, or nothing where the device cannot open it.
 * Google gets the words then, so only a button that is named "Translate" may call it.
 */
export function translateOf(
  { bodyOf }: ModuleContext,
  into: string,
): ((words: string) => void) | undefined {
  const translate = bodyOf(filesPort).translateText;
  if (translate === undefined) return undefined;
  return (words) => {
    translate(words, into).catch((cause: unknown) => {
      console.warn(
        "Nothing opened for the translation, and the reader sees that. The cause:",
        cause,
      );
    });
  };
}

/** Returns the function that gives words to another app, or nothing where the device has no window for that. */
export function shareOf({ bodyOf }: ModuleContext): ((words: string) => void) | undefined {
  const share = bodyOf(filesPort).shareText;
  if (share === undefined) return undefined;
  return (words) => {
    share(words).catch((cause: unknown) => {
      console.warn(
        "The words did not go to another app, and the reader sees that. The cause:",
        cause,
      );
    });
  };
}
