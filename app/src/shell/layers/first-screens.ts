// Which screens the app begins with.
import type { Registry } from "../registry/index.ts";
import type { ChooseOpening } from "./feature.ts";
import type { FindMissingBooks } from "./missing-books.ts";
import { type OpenScreen, readAddress, withoutMissingBooks } from "./open-screen.ts";
import { HOME_SCREENS, tidyScreens } from "./screen-list.ts";

/** What the choice depends on. */
interface Start {
  /** What stands after the page in the address. */
  readonly hash: string;
  readonly registry: Registry;
  readonly findMissingBooks: FindMissingBooks;
}

/** What the app begins with. */
export interface FirstScreens {
  /** From bottom to top, without the home screens below them. */
  readonly first: readonly OpenScreen[];
  /** Whether the reader is told that the address names a book which is not on the shelf. */
  readonly isBookMissing: boolean;
}

/**
 * Chooses what the address names, else the screen a module asks for, else only the home screens. An address whose screens
 * are all gone or off counts as none, and so does one whose book is not on the shelf: a new reader who follows an old link
 * still gets the first run.
 */
export async function chooseFirstScreens({
  hash,
  registry,
  findMissingBooks,
}: Start): Promise<FirstScreens> {
  const asked = readAddress(hash);
  const named = tidyScreens(asked, registry);
  const there = withoutMissingBooks(named, await findMissingBooks(named));
  const namesHome = asked.some(({ name }) => HOME_SCREENS.includes(name));
  const opening = there.length > 0 || namesHome ? [] : await askForOpening(registry);
  return {
    first: [...there, ...opening],
    // Not said over the first run: a new reader has no shelf yet on which a book could be missing.
    isBookMissing: there.length < named.length && opening.length === 0,
  };
}

/** Asks each module in list order; the first answer counts. */
async function askForOpening(registry: Registry): Promise<readonly OpenScreen[]> {
  for (const module of registry.running()) {
    const load = "slots" in module ? module.slots["app.opening"] : undefined;
    if (load === undefined) continue;
    try {
      const chooseOpening = (await load()) as ChooseOpening; // because `Feature` has checked the slot
      const name = await chooseOpening(registry.contextOf(module.id));
      if (name !== undefined) return [{ name }];
    } catch (cause: unknown) {
      // Not told to the reader: the home screens are a good place to start, and nothing of theirs is lost.
      console.error(
        `${module.id} failed to say which screen comes first, so the app opens without its answer. ` +
          'The cause follows; repair the function in its slot "app.opening".',
        cause,
      );
    }
  }
  return [];
}
