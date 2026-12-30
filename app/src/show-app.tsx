// The one place that starts React. Only this file and the opener of the hedgehog import react-dom.
import type { Failure } from "@app/core/contracts";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { addNewFromFolder, finishLeftImports } from "./shell/import/index.ts";
import {
  Layers,
  layersWords,
  type NewVersion,
  NO_NEW_VERSION,
  openFirstScreen,
} from "./shell/layers/index.ts";
import { startLook } from "./shell/look/index.ts";
import { endStartInTime } from "./shell/motion/index.ts";
import { readSides } from "./shell/panes/index.ts";
import { startRecorder } from "./shell/recorder/index.ts";
import { RegistryContext } from "./shell/registry/index.ts";
import { startWords, type Words, WordsContext, wordsWords } from "./shell/words/index.ts";
import type { StartedApp } from "./start-app.ts";

/**
 * The version of the app, written into each session: the address of the script that runs. Its name holds a fingerprint of
 * all code of the app, so it changes with every change, and by itself.
 */
const APP_VERSION = new URL(import.meta.url).pathname;

/**
 * Draws a started app into `#app`, once its language is known and its first screen chosen: the reader never sees a wrong
 * language or a wrong screen flash by. It also starts the recorder, and clears up behind the first screen what an interrupted
 * import has left. What the reader has to know of both joins the failures of the start.
 *
 * @param newVersion - Says when a newer version of the app waits. An app from a store has none that could.
 * @returns The words of the app, for what is said outside of its page.
 * @throws An error, as a rejection, when the page has no `#app` or the words of the shell do not load. Nothing is drawn
 * then, and the start note stays in the page (app/build/start-note.ts).
 */
export async function showApp(
  { registry, failures }: StartedApp,
  newVersion: NewVersion = NO_NEW_VERSION,
): Promise<Words> {
  const container = document.getElementById("app");
  if (container === null) {
    throw new Error('The page has no place to draw into: write <div id="app"></div> in its body.');
  }
  const { words, failure } = await startWords(registry.contextOf("shell.words"));
  // Before the first drawing, so that the shell can always say "Close", "Try again" and that texts did not load.
  const [lookFailure] = await Promise.all([
    startLook(registry.contextOf("shell.look")),
    words.load(layersWords),
    words.load(wordsWords),
    readSides(registry.contextOf("shell.panes")),
    openFirstScreen(registry),
  ]);
  const root = createRoot(container);
  const draw = (known: readonly Failure[]): void => {
    root.render(
      <StrictMode>
        <RegistryContext value={registry}>
          <WordsContext value={words}>
            <Layers
              context={registry.contextOf("shell.layers")}
              failures={known}
              newVersion={newVersion}
            />
          </WordsContext>
        </RegistryContext>
      </StrictMode>,
    );
  };
  let known = [...failures, ...[failure, lookFailure].filter((one) => one !== undefined)];
  const tellReader = (later: Failure): void => {
    known = [...known, later];
    draw(known);
  };
  // Before the first drawing, because a screen may open a book at once. What a killed app left open is closed later.
  void startRecorder(registry.contextOf("shell.recorder"), { appVersion: APP_VERSION, tellReader });
  draw(known);
  endStartInTime();
  // After the first drawing, because nobody has to wait for it: it reads the storage, and a whole book if one was left.
  const context = registry.contextOf("shell.import");
  // One after the other: both write onto the shelf.
  void finishLeftImports(context, tellReader).then(() => addNewFromFolder(context));
  return words;
}
