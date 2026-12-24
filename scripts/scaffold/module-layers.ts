// What differs between the drafts of modules of different layers, as a table. The rest of a draft is the same
// everywhere, which is what makes the modules read alike.
import type { LayerName, ModuleId } from "@app/core/contracts";
import { isBookFormat, splitModuleId } from "../shared/module-folders.ts";

/** The groups of fields that only some modules have in their manifest (`packages/core/src/contracts/manifest.ts`). */
export type FieldGroup =
  "switchedOff" | "events" | "slots" | "opens" | "noPublicWords" | "publicWords" | "words";

/** The rules by which a new module of one layer is written. */
export interface LayerRules {
  readonly fieldGroups: readonly FieldGroup[];
  /** Only where a module that can be switched off does not begin with the release switch. */
  readonly firstSwitch?: "build";
  /**
   * Its package, when modules of this layer have a door under `exports`. In `app/` and `edge/` a path leads to them.
   */
  readonly package?: { readonly name: string; readonly folder: string };
  /** Says whether the app loads it from `MODULES`. Core rules are imported directly; the server is another program. */
  readonly isInModuleList: boolean;
  /**
   * The type that a manifest of this layer has to satisfy beyond `defineModule`, the module that offers it, and the
   * address a new module imports it from. Core does not know what the shell can draw, so the shell says it.
   */
  readonly form?: { readonly type: string; readonly from: ModuleId; readonly address: string };
  /** The folder of its tests, when they do not lie beside the code. */
  readonly testFolder?: string;
  /**
   * Whether the author has to write what imports the door of a new module, because neither `MODULES` nor its package
   * does. Until then the structure check would call the door a dead file, so the draft writes it down as awaited.
   */
  readonly isDoorAwaited?: true;
  /** What the command cannot do for this layer, in a sentence or two for the author. */
  readonly note?: string;
}

/** Every layer with its rules, from the bottom up: `MODULES` is in the same order. */
export const LAYER_RULES: Readonly<Record<LayerName, LayerRules>> = {
  core: {
    fieldGroups: [],
    package: { name: "@app/core", folder: "packages/core" },
    isInModuleList: false,
  },
  platform: {
    fieldGroups: ["switchedOff", "events"],
    package: { name: "@app/platform", folder: "packages/platform" },
    isInModuleList: true,
    note: "Before another module can need it, its port needs a body in AppBodies (app/src/start-app.ts).",
  },
  engine: {
    fieldGroups: ["switchedOff", "events", "noPublicWords"],
    package: { name: "@app/engines", folder: "packages/engines" },
    isInModuleList: true,
    note:
      "An engine that opens a book format is drafted otherwise: take this draft back, name the format in BOOK_FORMATS " +
      '(scripts/shared/module-folders.ts) and begin again (docs/EXTENDING.md, "A book format").',
  },
  shell: {
    fieldGroups: ["switchedOff", "events"],
    isInModuleList: true,
  },
  feature: {
    fieldGroups: ["switchedOff", "events", "slots", "words", "publicWords"],
    isInModuleList: true,
    form: { type: "Feature", from: "shell.layers", address: "../../shell/layers/index.ts" },
  },
  edge: {
    fieldGroups: ["switchedOff"],
    // The server has no other: a route without its line in edge/src/routes/list.ts does not exist.
    firstSwitch: "build",
    isInModuleList: false,
    // edge/src is compiled without test code (docs/DECISIONS.md, T-21).
    testFolder: "edge/test",
    isDoorAwaited: true,
    note:
      "Nothing reaches it before a route imports its door: `pnpm new:piece server-route <name>`. Then remove its line " +
      'from "awaited" in structure.config.json.',
  },
};

/** What a book format has beyond the rules of its layer: readers know it by name, so it speaks to them. */
const FORMAT_RULES: Pick<LayerRules, "fieldGroups" | "note"> = {
  fieldGroups: ["switchedOff", "events", "opens", "words", "publicWords"],
  note: 'Go on with step 5 of the recipe "A book format" (docs/EXTENDING.md).',
};

/** Returns the rules by which a new module is written. */
export function rulesOf(id: ModuleId): LayerRules {
  const rules = LAYER_RULES[splitModuleId(id).layer];
  return isBookFormat(id) ? { ...rules, ...FORMAT_RULES } : rules;
}

/** Returns the switch with which a new module of a layer begins, when it can be switched off at all. */
export function firstSwitchOf({ firstSwitch }: LayerRules): "release" | "build" {
  return firstSwitch ?? "release";
}
