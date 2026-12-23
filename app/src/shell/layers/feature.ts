// What a feature may show, with React's types: core keeps them `unknown`, because it does not know React.
import type { FeatureManifest, LoadPart, ModuleContext } from "@app/core/contracts";
import type { ComponentType } from "react";

/** What the shell gives to every part it draws. */
export interface PartProps {
  /** The context of the module the part belongs to. */
  readonly context: ModuleContext;
}

/** Loads a component that the shell can draw. */
export type LoadComponent = LoadPart<ComponentType<PartProps>>;

/** The layers of the window, from bottom to top (docs/ARCHITECTURE.md §7). */
export const SCREEN_LAYERS = ["companion", "main", "full", "sheet"] as const;

/** The layer a screen asks for. It never says which page that is. */
export type ScreenLayer = (typeof SCREEN_LAYERS)[number];

/**
 * Names a screen by its layer and its own name: `main.shelf`. It is the key in `slots` and the text in the address, so
 * the own name has only letters without accents, digits and hyphens.
 *
 * `companion`: the hedgehog's places. `main`: everything else. `full`: a book, over both pages. `sheet`: over the main
 * page.
 */
export type ScreenName = `${ScreenLayer}.${string}`;

// Stricter than the type can be: a "/" in a name would divide the address in the wrong place, and a ":" will stand before
// the book of a reader (wave 1).
const SCREEN_NAME = new RegExp(String.raw`^(${SCREEN_LAYERS.join("|")})\.[A-Za-z\d-]+$`);

/** Tells a screen from other texts, such as a part of the address or the slot `app.opening`. */
export function isScreenName(text: string): text is ScreenName {
  return SCREEN_NAME.test(text);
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

/** The slots of the shell: a screen under its name, and the answer to the question what to open first. */
export type ShellSlots = Readonly<Partial<Record<ScreenName, LoadComponent>>> & {
  readonly "app.opening"?: LoadPart<ChooseOpening>;
};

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
export type Feature = Omit<FeatureManifest, "slots" | "settings"> & {
  readonly slots: ShellSlots;
  readonly settings?: LoadComponent;
};
