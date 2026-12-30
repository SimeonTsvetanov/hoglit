// What leaves the app in a browser: a text or a picture for another app, a text to be translated, and a file.
import type { FilesPort } from "./port.ts";
import { translateAddress } from "./translate-address.ts";

/** The `shareText` and the `sharePicture` of the web body, each where the browser has a window for it. */
export function shareWithBrowser(): Pick<FilesPort, "shareText" | "sharePicture"> {
  if (!("share" in navigator)) return {};
  const shareText: FilesPort["shareText"] = (text) => share({ text });
  const isTaken = "canShare" in navigator && navigator.canShare({ files: [asFile("a.jpg")] });
  if (!isTaken) return { shareText };
  return {
    shareText,
    sharePicture: ({ name, content }) => share({ files: [asFile(name, content)] }),
  };
}

const asFile = (name: string, content?: Blob): File =>
  new File(content ? [content] : [], name, { type: "image/jpeg" });

async function share(what: ShareData): Promise<void> {
  try {
    await navigator.share(what);
  } catch (cause: unknown) {
    // The reader has closed the window: that is an answer and no failure.
    if (!(cause instanceof DOMException && cause.name === "AbortError")) throw cause;
  }
}

/**
 * The `translateText` of the web body: the page of Google Translate in a new tab, which knows nothing of the one it came from.
 * A browser allows that for a tap.
 */
export const translateInBrowser: NonNullable<FilesPort["translateText"]> = (text, into) => {
  window.open(translateAddress(text, into), "_blank", "noopener,noreferrer");
  return Promise.resolve();
};

/** The `save` of the web body. */
export const saveInBrowser: FilesPort["save"] = async (file) => {
  const { saveByDownload } = await import("./web-download.ts");
  return saveByDownload(file);
};
