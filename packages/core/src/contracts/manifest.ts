// The manifest: what a module says about itself, as data. The registry, the documents and the switch-off tests are
// produced from it (docs/PLAN.md §3), so a field that is forgotten or misspelt has to fail here, at compile time.
import type { OpensBooks } from "./book-opener.ts";
import type { ListenerOf } from "./context.ts";
import type { EventName } from "./events.ts";
import type { LayerName, ModuleId, NeededModuleId } from "./layers.ts";
import type { MenuPlace, SettingsPlace } from "./places.ts";
import type { WordFiles } from "./words.ts";

/** The build step in which a module is finished (`docs/ARCHITECTURE.md` §11). */
export type Wave = 1 | 2 | 3 | 4 | 5 | 6 | 7;

/** The four ways to turn a module off (`docs/ARCHITECTURE.md` §3). */
export type SwitchName = "build" | "release" | "pro" | "personal";

/**
 * Loads a part of a module when it is first needed, so that a module which is off costs the reader nothing.
 *
 * Without a type argument the part is `unknown`: core does not know React, so the shell checks what a screen part is.
 */
export type LoadPart<Part = unknown> = () => Promise<Part>;

/**
 * The events a module hears, each with the function that loads its listener.
 *
 * The function gives the listener itself, not the file it lives in; that is what the `then` below is for.
 *
 * @example
 * const hears: HeardEvents = {
 *   "book.removed": () => import("./on-book-removed.ts").then((file) => file.onBookRemoved),
 * };
 */
export type HeardEvents = {
  readonly [Name in EventName]?: LoadPart<ListenerOf<Name>>;
};

/** The switches a manifest decides about. */
type ManifestSwitch = Exclude<SwitchName, "pro">;

/** How a module is turned off, and what that means for the reader. */
export interface SwitchedOff {
  /**
   * Every switch that can turn it off, at least one: we can hold the hedgehog back, and the reader can hide it.
   * Pro is refused: what a feature costs is its row in `core.entitlements` and nothing in its manifest.
   */
  readonly by: readonly [ManifestSwitch, ...ManifestSwitch[]];
  /** One English sentence for the documents, such as "No reminder". */
  readonly readerNotices: string;
}

/**
 * What the website, the store and the help say about a module (`docs/PLAN.md` §9.1).
 *
 * Every value is a key in the module's own word files, never the text itself: a new language changes no manifest.
 */
export interface PublicWords {
  readonly sentence: string;
  readonly questions: readonly { readonly question: string; readonly answer: string }[];
}

/** The section of a feature in Settings. */
export interface SettingsEntry {
  /** Where it stands among the others. */
  readonly place: SettingsPlace;
  readonly load: LoadPart;
  /** For the few that a reader changes often: the menu shows them too, below its rows. */
  readonly isInMenu?: true;
}

/** The row of a feature in the menu. It is there as long as the screen behind it is. */
export interface MenuEntry {
  /** Where it stands among the others. */
  readonly place: MenuPlace;
  /** The key of its text, in the word files of the feature. */
  readonly label: string;
  /** The screen that it opens, by its slot, such as `main.notes`. */
  readonly opens: `${string}.${string}`;
}

/** The fields of every manifest. */
interface ManifestBase<Layer extends LayerName> {
  /** Its first word is the layer: from it the compiler knows which other fields are allowed. */
  readonly id: ModuleId<Layer>;
  readonly wave: Wave;
  /** One English sentence for the documents: what the module does. */
  readonly what: string;
  /**
   * The modules it uses today, by id; `docs/architecture/modules.mjs` names those it will use when it is finished.
   * `core.contracts` may be left out: every module uses it for its manifest.
   */
  readonly needs: readonly NeededModuleId<Layer>[];
  /** Its texts, made with `defineWords`, when it has any. */
  readonly words?: WordFiles;
}

/** For the layers in which a module can be turned off. */
interface SwitchFields {
  /** `"never"` is written out, so that nobody forgets to decide. */
  readonly switchedOff: "never" | SwitchedOff;
}

/** For the layers that the event bus reaches: neither the pure rules nor the server. */
interface BusFields {
  readonly emits: readonly EventName[];
  readonly hears: HeardEvents;
}

/** Describes a pure rule. It has only the fields every manifest has: it hears nothing and has no switch. */
export type CoreManifest = ManifestBase<"core">;

/** Describes a door to the device or to a service. */
export interface PlatformManifest extends ManifestBase<"platform">, SwitchFields, BusFields {}

/** Describes a module that opens files, lays out pages, plays sound or does long work. */
export interface EngineManifest extends ManifestBase<"engine">, SwitchFields, BusFields {
  /** An engine that opens a book format has a public page. `"none"` is written out, so that nobody forgets to decide. */
  readonly publicWords: "none" | PublicWords;
  /**
   * For an engine that opens a book format: which files are its own, and what opens them. No other module names such an
   * engine in its `needs`; the registry finds it by the content of the file.
   */
  readonly opens?: OpensBooks;
}

/** Describes a part of the shell. */
export interface ShellManifest extends ManifestBase<"shell">, SwitchFields, BusFields {}

/** Describes something the reader sees. */
export interface FeatureManifest extends ManifestBase<"feature">, SwitchFields, BusFields {
  /** What the feature shows, by the named place on a screen where it appears, such as `reader.selection`. */
  readonly slots: Readonly<Record<`${string}.${string}`, LoadPart>>;
  /** The feature's section in Settings, when it has one. */
  readonly settings?: SettingsEntry;
  /** The row that leads to the feature from the menu, when it has one, or a list of them: each has a place of its own. */
  readonly menu?: MenuEntry | readonly MenuEntry[];
  /** Never missing: `publicWords` are keys in these files. */
  readonly words: WordFiles;
  /**
   * The texts of shell modules whose pieces the parts of this module draw, such as the sheet of the sleep timer. They are
   * loaded together with its own.
   */
  readonly sharedWords?: readonly WordFiles[];
  readonly publicWords: PublicWords;
}

/** Describes a part of the server. */
export interface EdgeManifest extends ManifestBase<"edge">, SwitchFields {}

/** Which manifest belongs to which layer. */
interface ManifestByLayer {
  core: CoreManifest;
  platform: PlatformManifest;
  engine: EngineManifest;
  shell: ShellManifest;
  feature: FeatureManifest;
  edge: EdgeManifest;
}

/** The manifest of a module in the given layer. */
export type ManifestOf<Layer extends LayerName> = ManifestByLayer[Layer];

/** The manifest of any module. Ask first for a field that only some layers have: `if ("hears" in manifest)`. */
export type ModuleManifest = ManifestOf<LayerName>;

/**
 * Checks a module's manifest while the code compiles, and returns it unchanged.
 *
 * @param manifest - The manifest, written in place: only then does the compiler refuse fields it does not know.
 * @returns The same object, typed as the manifest of its layer.
 *
 * @example
 * export const featureNotes = defineModule({
 *   id: "feature.notes",
 *   wave: 3,
 *   what: "Bookmarks, highlights, notes; export to a file",
 *   needs: ["engine.marks", "platform.storage", "platform.files"],
 *   switchedOff: { by: ["release"], readerNotices: "No highlights or notes; existing ones stay saved" },
 *   emits: ["note.changed"],
 *   hears: {},
 *   slots: { "reader.selection": () => import("./ui/selection-actions.tsx") },
 *   settings: { place: "reading", load: () => import("./ui/settings-section.tsx") },
 *   menu: { place: "notes", label: "menu.notes", opens: "main.notes" },
 *   words: notesWords,
 *   publicWords: { sentence: "public.sentence", questions: [] },
 * });
 */
export function defineModule<Layer extends LayerName>(
  // The first half lets the compiler read the layer from the id; the second half is the check itself.
  manifest: { readonly id: ModuleId<Layer> } & ManifestOf<Layer>,
): ManifestOf<Layer> {
  return manifest;
}
