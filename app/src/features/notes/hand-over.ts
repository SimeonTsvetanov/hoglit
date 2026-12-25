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
