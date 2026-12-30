// Which screens the app begins with.
import type { ModuleContext } from "@app/core/contracts";
import type { Registry } from "../registry/index.ts";
import type {
  ChooseOpening,
  FindHeldBack,
  FindToContinue,
  HeldBackScreen,
  ScreenName,
} from "./feature.ts";
import type { FindMissingBooks } from "./missing-books.ts";
import { type OpenScreen, withoutBooks } from "./open-screen.ts";
import { HOME_SCREENS, tidyScreens } from "./screen-list.ts";

/** What the choice depends on. */
interface Start {
  /** The screens of the history entry with which the page begins. */
  readonly asked: readonly OpenScreen[];
  readonly registry: Registry;
  readonly findMissingBooks: FindMissingBooks;
}

/** What the app begins with. */
export interface FirstScreens {
  /** From bottom to top, without the home screens below them. */
  readonly first: readonly OpenScreen[];
  /** Whether the reader is told that a screen did not open, because its book is not on the shelf. */
  readonly isBookMissing: boolean;
  /** The screen that is not opened by itself, and that the reader is told of. */
  readonly heldBack: HeldBackScreen | undefined;
}

/**
 * Chooses what the address names, else the screen a module asks for, else only the home screens. An address whose screens
 * are all gone or off counts as none, and so does one whose book is not on the shelf: a new reader who follows an old link
 * still gets the first run.
 */
export async function chooseFirstScreens({
  asked,
  registry,
  findMissingBooks,
}: Start): Promise<FirstScreens> {
  const named = tidyScreens(asked, registry);
  const [missing, heldBack] = await Promise.all([
    findMissingBooks(named),
    askForHeldBack(registry, named.find(({ bookId }) => bookId !== undefined)?.bookId),
  ]);
  const there = withoutBooks(named, missing);
  const opens = heldBack === undefined ? there : withoutBooks(there, new Set([heldBack.bookId]));
  const namesHome = asked.some(({ name }) => HOME_SCREENS.includes(name));
  const opening = there.length > 0 || namesHome ? [] : await askForOpening(registry);
  // Neither is said over the first run: a new reader has no shelf yet on which a book could be missing.
  const isFirstRun = opening.length > 0;
  return {
    first: [...opens, ...opening],
    isBookMissing: there.length < named.length && !isFirstRun,
    heldBack: isFirstRun ? undefined : heldBack,
  };
}

async function askForOpening(registry: Registry): Promise<readonly OpenScreen[]> {
  const name = await askModules<ChooseOpening, ScreenName>(registry, {
    slot: "app.opening",
    ask: (chooseOpening, context) => chooseOpening(context),
    // Not told to the reader: the home screens are a good place to start, and nothing of theirs is lost.
    whenItFails: "failed to say which screen comes first, so the app opens without its answer",
  });
  return name === undefined ? [] : [{ name }];
}

function askForHeldBack(
  registry: Registry,
  openingBookId: string | undefined,
): Promise<HeldBackScreen | undefined> {
  return askModules<FindHeldBack, HeldBackScreen>(registry, {
    slot: "app.held-back",
    ask: (findHeldBack, context) => findHeldBack(openingBookId, context),
    whenItFails:
      "failed to say whether a book has to stay closed, so the app opens it like any other",
  });
}

/** Finds the book that the reader would go on with, and its screen. */
export function findToContinue(registry: Registry): ReturnType<FindToContinue> {
  return askModules<FindToContinue, OpenScreen & { readonly bookId: string }>(registry, {
    slot: "app.to-continue",
    ask: (find, context) => find(context),
    whenItFails: "failed to say which book comes next, so the app opens without one",
  });
}

/** A question that the shell asks through a slot. */
interface Question<Answerer, Answer> {
  readonly slot: "app.opening" | "app.held-back" | "app.to-continue";
  /** Asks one module. `undefined` leaves the answer to the next one. */
  readonly ask: (answerer: Answerer, context: ModuleContext) => Promise<Answer | undefined>;
  /** What the console says after the name of a module that fails: what it did not do, and how the app goes on. */
  readonly whenItFails: string;
}

/** Asks each module that has the slot, in list order; the first answer counts. */
async function askModules<Answerer, Answer>(
  registry: Registry,
  { slot, ask, whenItFails }: Question<Answerer, Answer>,
): Promise<Answer | undefined> {
  for (const module of registry.running()) {
    const load = "slots" in module ? module.slots[slot] : undefined;
    if (load === undefined) continue;
    try {
      const answerer = (await load()) as Answerer; // because `Feature` has checked the slot
      const answer = await ask(answerer, registry.contextOf(module.id));
      if (answer !== undefined) return answer;
    } catch (cause: unknown) {
      console.error(
        `${module.id} ${whenItFails}. The cause follows; repair the function in its slot "${slot}".`,
        cause,
      );
    }
  }
  return undefined;
}
