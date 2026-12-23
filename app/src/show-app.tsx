// The one place that starts React, and the only file that imports react-dom.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Layers, layersWords, openFirstScreen } from "./shell/layers/index.ts";
import { RegistryContext } from "./shell/registry/index.ts";
import { startWords, WordsContext, wordsWords } from "./shell/words/index.ts";
import type { StartedApp } from "./start-app.ts";

/**
 * Draws a started app into `#app`, once its language is known and its first screen chosen: the reader never sees a wrong
 * language or a wrong screen flash by.
 *
 * @throws An error, as a rejection, when the page has no `#app` or the words of the shell do not load. Nothing is drawn
 * then, and the start note stays in the page (app/build/start-note.ts).
 */
export async function showApp({ registry, failures }: StartedApp): Promise<void> {
  const container = document.getElementById("app");
  if (container === null) {
    throw new Error('The page has no place to draw into: write <div id="app"></div> in its body.');
  }
  const { words, failure } = await startWords(registry.contextOf("shell.words"));
  // Before the first drawing, so that the shell can always say "Close", "Try again" and that texts did not load.
  await Promise.all([words.load(layersWords), words.load(wordsWords), openFirstScreen(registry)]);
  createRoot(container).render(
    <StrictMode>
      <RegistryContext value={registry}>
        <WordsContext value={words}>
          <Layers
            context={registry.contextOf("shell.layers")}
            failures={failure === undefined ? failures : [...failures, failure]}
          />
        </WordsContext>
      </RegistryContext>
    </StrictMode>,
  );
}
