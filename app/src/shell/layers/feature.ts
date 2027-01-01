// What a feature may show, with React's types: core keeps them `unknown`, because it does not know React.
import type {
  FeatureManifest,
  LoadPart,
  MenuEntry,
  ModuleContext,
  Picture,
  SettingsEntry,
} from "@app/core/contracts";
import type { ComponentType, ReactNode, RefObject } from "react";
import type { Words } from "../words/index.ts";

/** What the shell gives to every part it draws. */
export interface PartProps {
  /** The context of the module the part belongs to. */
  readonly context: ModuleContext;
}

/** What a step of the first run gets that another module draws: `feature.onboarding` shows the way, the module the step. */
export interface FirstRunStepProps extends PartProps {
  /** Which step this is, for `Step`. It stands above the heading. */
  readonly progress: ReactNode;
  /** Leads on, once the step has kept what it asked for. */
  readonly onDone: () => void;
  readonly onBack: () => void;
}

/** What the first screen of the first run gives to the module that signs the reader in there. */
export interface FirstRunSignInProps extends PartProps {
  /** Leads on, once somebody is signed in. */
  readonly onDone: () => void;
}

/** Loads a component that the shell can draw. */
export type LoadComponent = LoadPart<ComponentType<PartProps>>;

/** The layers of the window, from bottom to top (docs/ARCHITECTURE.md §7). */
export const SCREEN_LAYERS = ["companion", "main", "full", "sheet", "alert"] as const;

/** The layer a screen asks for. It never says which page that is. */
export type ScreenLayer = (typeof SCREEN_LAYERS)[number];

/**
 * Names a screen by its layer and its own name: `main.shelf`. It is the key in `slots` and the text in the address, so
 * the own name has only letters without accents, digits and hyphens.
 *
 * `companion`: the hedgehog's places. `main`: everything else. `full`: a book, over both pages. `sheet`: over the main
 * page. `alert`: a question or a message over everything, drawn with `Alert`.
 */
export type ScreenName = `${ScreenLayer}.${string}`;

// Stricter than the type can be: a "/" in a name would divide the address in the wrong place, and what follows a ":" is
// not read (open-screen.ts).
const SCREEN_NAME = new RegExp(String.raw`^(${SCREEN_LAYERS.join("|")})\.[A-Za-z\d-]+$`);

/** Tells a screen from other texts, such as a part of the address or the slot `app.opening`. */
export function isScreenName(text: string): text is ScreenName {
  return SCREEN_NAME.test(text);
}

/** Tells whether a screen is nothing without a book. That is what the layer `full` is for, so its name is enough. */
export function needsBook(name: ScreenName): boolean {
  return name.startsWith("full.");
}

/**
 * Answers which screen the app opens with, or `undefined` for the usual one. Asked at a start whose address names no
 * screen that can open, before anything is drawn: so it has to be quick.
 *
 * @example
 * export const chooseOpening: ChooseOpening = async ({ bodyOf }) =>
 *   (await isFirstRun(bodyOf(storagePort))) ? "main.first-run" : undefined;
 */
export type ChooseOpening = (context: ModuleContext) => Promise<ScreenName | undefined>;

/**
 * Answers whether a book is on the shelf, so that its screen may open. Asked when the history brings one back: after a
 * reload, after Forward. `openScreen` does not ask, because whoever calls it has the book in hand.
 *
 * At a start nothing is drawn before the answer, so it has to be quick: read the one record and not the whole shelf.
 *
 * A record that cannot be read counts as there. The screen then opens and says what is wrong; "not on your shelf" would
 * be untrue.
 *
 * @example
 * export const hasBook: HasBook = async (bookId, { bodyOf }) => {
 *   const kept = await bodyOf(storagePort).read(BOOK, bookId);
 *   return !kept.ok || kept.value?.isOnShelf === true;
 * };
 */
export type HasBook = (bookId: string, context: ModuleContext) => Promise<boolean>;

/** A screen that the app does not open by itself, because it never came to show its book the last time. */
export interface HeldBackScreen {
  readonly name: ScreenName;
  readonly bookId: string;
  /** What the reader calls the book. It is shown to them and gets nowhere else. Missing when nobody can read it. */
  readonly title?: string | undefined;
}

/**
 * Answers which screen the app must not open by itself, or `undefined` when there is none. Asked at every start, before
 * anything is drawn, so it has to be quick.
 *
 * A book can end the tab in which it opens. The history of the browser would open it again after the reload, and end the
 * next tab too, for ever.
 *
 * @param openingBookId - The book with which the app is about to begin, when there is one. Only this one is asked about then:
 * what happened to another can be told at the next start.
 */
export type FindHeldBack = (
  openingBookId: string | undefined,
  context: ModuleContext,
) => Promise<HeldBackScreen | undefined>;

/**
 * Does something for as long as a book is open, such as laying the marks of the reader on its pages. Called once its first page
 * is there; `currentBook` of `shell.reading` has the rest.
 *
 * @returns What ends it, called when the book closes.
 */
export type FollowBook = (bookId: string, context: ModuleContext) => () => void;

/** What a widget on the home screen of a phone shows from one day on, with its words finished: nobody works them out there. */
export interface WidgetDay {
  /** YYYY-MM-DD. It is shown until the day of the next one. */
  readonly from: string;
  /** How much is read, as short as it can be said. */
  readonly amount: string;
  /** The same with the word "today". */
  readonly today: string;
  /** How much of the goal is read, from 0 to 1. */
  readonly share: number;
  /** One of `WidgetView.pictures`. */
  readonly picture: string;
}

/** All that a widget shows. */
export interface WidgetView {
  readonly name: string;
  readonly level: string;
  /** The words of the button that opens the book. */
  readonly goOn: string;
  /** Today, and the days ahead on which something changes when nobody opens the app. */
  readonly days: readonly WidgetDay[];
  /** Draws each picture under its name. The same name is the same picture, and nobody has to draw it twice. */
  readonly pictures: ReadonlyMap<string, () => Promise<Blob>>;
}

/** Tells a widget what to show, now and after each change, until the app ends. */
export type FollowWidget = (widget: {
  readonly context: ModuleContext;
  readonly words: Words;
  readonly show: (view: WidgetView) => void;
}) => void;

/** Keeps the reminders of a phone true, now and after each change, until the app ends. */
export type FollowReminder = (app: {
  readonly context: ModuleContext;
  readonly words: Words;
}) => void;

/** Some recordings under one heading, as a car shows them. */
export interface CarShelf {
  readonly title: string;
  readonly books: readonly {
    readonly id: string;
    readonly title: string;
    readonly author: string;
  }[];
}

/** What somebody in a car can ask for. */
export interface CarWishes {
  readonly play: (bookId: string) => void;
  /** @param said - Words of a title or an author. Without any, the last recording goes on. */
  readonly find: (said: string) => void;
}

/** Tells a car which recordings there are, now and after each change, until the app ends. Returns what plays them. */
export type FollowCar = (car: {
  readonly context: ModuleContext;
  readonly words: Words;
  readonly offer: (shelves: readonly CarShelf[]) => void;
  /** Says there in one sentence why something does not play. */
  readonly sorry: (sentence: string) => void;
}) => CarWishes;

/** Answers which book the reader would go on with, and in which screen. `undefined`: none is begun. */
export type FindToContinue = (
  context: ModuleContext,
) => Promise<{ readonly name: ScreenName; readonly bookId: string } | undefined>;

/** What the hedgehog does while something is looked for. */
export type Seeking = "waiting" | "looking" | "found" | "nothing";

/** What a part of the slot `app.seeker` gets. */
export interface SeekerProps extends PartProps {
  readonly doing: Seeking;
  /** What is looked for. With another word it looks again, also when the answer is there at once. */
  readonly lookedFor: string;
}

/** What is known of the work that a part of the slot `app.work` shows. */
export interface WorkOnBook {
  /** How much is done, from 0 to 1. */
  readonly part: number;
  readonly isDone: boolean;
  /** What is known of the book before all of it is there. */
  readonly book: { readonly title: string; readonly cover: Picture | undefined };
  /** A few words that ask to wait. */
  readonly askToWait: string;
  /** Called once, when the picture has come to its end too: it takes longer than most work. */
  readonly onShown: () => void;
}

/** What is known of the picture into which a part of the slot `app.monocle` leads. */
export interface WayThroughGlass {
  /** What is seen in the glass of the monocle, and fills the window at the end. Nobody sees it before `onBegin`. */
  readonly seen: RefObject<HTMLElement | null>;
  /** Called when all of the scene is there and it begins. When that takes too long, the picture opens without it. */
  readonly onBegin: () => void;
  /** Called once, at the end: the scene is taken away then. */
  readonly onThrough: () => void;
}

/** What a part of the slot `app.monocle` gets. */
export type MonocleProps = PartProps & WayThroughGlass;

/** What a part of the slot `app.work` gets. */
export type WorkSceneProps = PartProps & WorkOnBook;

/**
 * The slots of the shell: a screen under its name, the answers to the questions that the shell asks, what the hedgehog shows
 * on the shelf, beside the title, on top of the menu, on the water below the months and in the first run, the bar at the
 * lower edge, and what others add to the page of an open book.
 */
export type ShellSlots = Readonly<Partial<Record<ScreenName, LoadComponent>>> & {
  readonly "app.opening"?: LoadPart<ChooseOpening>;
  readonly "app.has-book"?: LoadPart<HasBook>;
  readonly "app.held-back"?: LoadPart<FindHeldBack>;
  readonly "app.to-continue"?: LoadPart<FindToContinue>;
  readonly "app.widget"?: LoadPart<FollowWidget>;
  readonly "app.car"?: LoadPart<FollowCar>;
  readonly "app.reminder"?: LoadPart<FollowReminder>;
  readonly "shelf.companion"?: LoadComponent;
  readonly "menu.companion"?: LoadComponent;
  readonly "stats.companion"?: LoadComponent;
  /** A picture above the water of the first run. */
  readonly "first-run.picture"?: LoadComponent;
  /** The step of the first run in which the hedgehog gets its name. */
  readonly "first-run.name"?: LoadPart<ComponentType<FirstRunStepProps>>;
  /** The way into a profile on the first screen of the first run, in the place of its main button. */
  readonly "first-run.sign-in"?: LoadPart<ComponentType<FirstRunSignInProps>>;
  /** The small print of that way in, below all buttons of the first screen. */
  readonly "first-run.small-print"?: LoadComponent;
  /** What stands below the screens while `showBar` asks for it. It loads then, and not before. */
  readonly "app.bar"?: LoadComponent;
  /** A quiet note above the buttons of the shelf. */
  readonly "shelf.news"?: LoadComponent;
  /** Leads back to the hedgehog that brings the books, from the line that says that they are coming. */
  readonly "shelf.bringing"?: LoadComponent;
  /** The picture beside every answer of a search, drawn with `Seeker`. */
  readonly "app.seeker"?: LoadPart<ComponentType<SeekerProps>>;
  /** The picture of a longer work on one book, drawn with `WorkScene`. */
  readonly "app.work"?: LoadPart<ComponentType<WorkSceneProps>>;
  /** The hedgehog that looks at a picture through its monocle, and takes the reader through it. Drawn with `Monocle`. */
  readonly "app.monocle"?: LoadPart<ComponentType<MonocleProps>>;
  readonly "reader.opened"?: LoadPart<FollowBook>;
  /** What can be done with the text or the mark that the reader has in hand. It is drawn while there is one. */
  readonly "reader.selection"?: LoadComponent;
  /** One more action beside those of `reader.selection`, for the words that are selected (`OpenBook.touched`). */
  readonly "reader.word"?: LoadComponent;
  /** The words that the reader has looked up: the second tab of the page of all notes. */
  readonly "notes.words"?: LoadComponent;
  /** A round button in the bar above the page. */
  readonly "reader.button"?: LoadComponent;
  /** A row in the sheet with everything else that can be done with the open book. */
  readonly "reader.row"?: LoadComponent;
  /** The buttons of the voice. They stand below the page while the book is read aloud (`OpenBook.isReadAloud`). */
  readonly "reader.voice"?: LoadComponent;
  /** A round button beside the X of the listening screen. */
  readonly "player.button"?: LoadComponent;
  /** A small sign in the corner of the page, such as a ribbon. A tap goes through it. */
  readonly "reader.sign"?: LoadComponent;
};

/** Names a slot whose parts need nothing but their context: `SlotParts` draws them. */
export type PlainSlot = {
  [Name in keyof ShellSlots]-?: LoadComponent extends NonNullable<ShellSlots[Name]> ? Name : never;
}[Exclude<keyof ShellSlots, ScreenName>];

/** A row of the menu that opens a screen of the shell. */
type ScreenRow = Omit<MenuEntry, "opens"> & { readonly opens: ScreenName };

/**
 * A feature whose parts the shell can draw. Lint asks for it in every manifest of a feature.
 *
 * @example
 * export const featureNotes = defineModule({
 *   id: "feature.notes",
 *   // …
 *   slots: { "main.notes": () => import("./ui/notes-screen.tsx").then((file) => file.NotesScreen) },
 * } satisfies Feature);
 */
export type Feature = Omit<FeatureManifest, "slots" | "settings" | "menu"> & {
  readonly slots: ShellSlots;
  readonly settings?: Omit<SettingsEntry, "load"> & { readonly load: LoadComponent };
  readonly menu?: ScreenRow | readonly ScreenRow[];
};
