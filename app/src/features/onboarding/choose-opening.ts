// Which screen the app opens with. The shell asks through the slot `app.opening`, before it draws anything.
import { storagePort } from "@app/platform/storage";
import type { ChooseOpening } from "../../shell/layers/index.ts";
import { FIRST_RUN } from "./first-run.ts";

/**
 * Asks for the first run until the reader has finished it.
 *
 * What cannot be read counts as finished. A blocked storage would otherwise greet the same reader at every start, and a
 * damaged or newer record shows that someone has been here before. Nobody is told here: nothing is lost, and
 * `shell.words`, which reads the same storage at the start, tells the reader when it is blocked.
 */
export const chooseOpening: ChooseOpening = async ({ bodyOf }) => {
  const kept = await bodyOf(storagePort).read(FIRST_RUN, "app");
  const isFirstRun = kept.ok && kept.value?.isDone !== true;
  return isFirstRun ? "main.first-run" : undefined;
};
