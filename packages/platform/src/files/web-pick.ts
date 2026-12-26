// Picking in a browser, through a plain `<input type="file">`: it is in every browser and needs no permission.
import { giveFile } from "./given-file.ts";
import type { FilesPort, GivenFile } from "./port.ts";

/**
 * What the file window of a browser offers on Android. Without it Chrome and Firefox there ask for the camera and the microphone before a
 * book can be chosen, and Chrome asks for the microphone with every type of a sound. The first type is the way around: with it
 * Chrome lets every file be chosen, sounds too, and asks for nothing. Firefox offers what the list says, so an audiobook is
 * grey there unless it lies in a ZIP. Elsewhere nothing is said, because an iPhone and a computer hide or grey out what does
 * not fit. Read at the source: `docs/STACK.md`, "Gotchas", 11.
 */
export const ANDROID_BROWSER_ACCEPT = "application/octet-stream,application/*,text/*,font/*";

/**
 * Creates the one input. It stands in the page as a precaution, because nobody has tried on an iPhone whether one outside of
 * it reports a choice. The source of WebKit asks for no page (`FileInputType.cpp`, read on 2026-12-23).
 */
function createInput(accept: string): HTMLInputElement {
  const input = document.createElement("input");
  input.type = "file";
  input.hidden = true;
  input.accept = accept;
  document.body.append(input);
  return input;
}

/**
 * Creates the `pick` of a body whose app is a page.
 *
 * @param accept - The kinds of files that the window offers. Empty: all of them.
 */
export function createWebPick(accept: string): FilesPort["pick"] {
  const input = createInput(accept);
  /** Whether the system may still show its window. */
  let isOpen = false;
  /** Answers the last call. Calling it again does nothing: a promise settles once. */
  let answer: (files: readonly GivenFile[]) => void = () => undefined;

  const finish = (): void => {
    isOpen = false;
    answer([...(input.files ?? [])].map(giveFile));
  };
  input.addEventListener("change", finish);
  // The window was closed. The HTML standard lets a browser also call that a `change` to no file.
  input.addEventListener("cancel", finish);
  // All supported browsers have `cancel`. Should one keep it back, its window has gone all the same when ours has the
  // focus again. So the next tap opens a new one, and ends the call that never had an answer.
  window.addEventListener("focus", () => {
    isOpen = false;
  });

  return async ({ several }) => {
    // Chromium would open a second window after the first one, and forget what was chosen in that.
    if (isOpen) return [];
    if (!navigator.userActivation.isActive) {
      throw new Error(
        "A browser opens its file window only for a tap, and this call came without one, or too long after it. " +
          "Call pick directly in the handler of the tap, before anything is awaited.",
      );
    }
    answer([]);
    const { promise, resolve } = Promise.withResolvers<readonly GivenFile[]>();
    answer = resolve;
    isOpen = true;
    input.multiple = several;
    input.value = ""; // or choosing the same file again would be no change
    input.click();
    return promise;
  };
}
