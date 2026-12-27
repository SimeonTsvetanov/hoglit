// Saving in a browser: the file goes the way of every download, which each browser allows for a tap and without asking us for more.
import type { BookFile } from "@app/core/contracts";
import type { FilesPort } from "./port.ts";
import { translateAddress } from "./translate-address.ts";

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

/**
 * The `translateText` of the web body: the page of Google Translate in a new tab, which knows nothing of the one it came from.
 * A browser allows that for a tap.
 */
export const translateInBrowser: NonNullable<FilesPort["translateText"]> = (text, into) => {
  window.open(translateAddress(text, into), "_blank", "noopener,noreferrer");
  return Promise.resolve();
};

/** How long the file stays in the memory after the press: a browser may only then begin to read it. */
const STAYS_MS = 60_000;

/** The `save` of the web body. Where the file went, only the browser knows, so it counts as saved. */
export const saveByDownload: FilesPort["save"] = async ({ name, content: given }) => {
  const content = given instanceof Blob ? given : await gather(given);
  if (content === undefined) return NOT_READ;
  const link = document.createElement("a");
  link.href = URL.createObjectURL(content);
  link.download = name;
  link.click();
  setTimeout(() => {
    URL.revokeObjectURL(link.href);
  }, STAYS_MS);
  return { ok: true, value: true };
};

const NOT_READ = {
  ok: false,
  error: { code: "FILE_NOT_SAVED", cause: "A part of the file cannot be read." },
} as const;

/** Reads all of it, because a browser downloads only a `Blob`. It gives us one of every file, so this is for the exception. */
async function gather(file: BookFile & { readonly type: string }): Promise<Blob | undefined> {
  const all = await file.read(0, file.size);
  return all.ok ? new Blob([all.value], { type: file.type }) : undefined;
}
