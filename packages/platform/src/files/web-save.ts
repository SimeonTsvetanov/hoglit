// Saving in a browser: the file goes the way of every download, which each browser allows for a tap and without asking us for more.
import type { FilesPort } from "./port.ts";

/** The `shareText` of the web body, where the browser has a window for it. */
export function shareWithBrowser(): Pick<FilesPort, "shareText"> {
  if (!("share" in navigator)) return {};
  return {
    shareText: async (text) => {
      try {
        await navigator.share({ text });
      } catch (cause: unknown) {
        // The reader has closed the window: that is an answer and no failure.
        if (!(cause instanceof DOMException && cause.name === "AbortError")) throw cause;
      }
    },
  };
}

/** How long the file stays in the memory after the press: a browser may only then begin to read it. */
const STAYS_MS = 60_000;

/** The `save` of the web body. Where the file went, only the browser knows, so it counts as saved. */
export const saveByDownload: FilesPort["save"] = ({ name, content }) => {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(content);
  link.download = name;
  link.click();
  setTimeout(() => {
    URL.revokeObjectURL(link.href);
  }, STAYS_MS);
  return Promise.resolve({ ok: true, value: true });
};
