// The form of the module list. docs/architecture/modules.mjs is written in it, and a manifest is turned into it, so a
// module looks the same in every document whether it is planned or built.
import type { EventName, LayerName, ModuleId, Wave } from "@app/core/contracts";
import type { Tier } from "@app/core/entitlements";
import { NOTHING } from "../shared/markdown.ts";
import type { PlannedListener } from "./planned-listener.ts";

/** How a row says that a module can never be switched off. */
export const NEVER_OFF = "—";

/** What a tier is called in the documents. */
export const TIER_NAMES: Readonly<Record<ModuleRow["tier"], string>> = {
  none: NOTHING,
  free: "Free",
  pro: "Pro",
  mixed: "Free + Pro",
};

/** One module, as the documents show it. */
export interface ModuleRow {
  readonly id: ModuleId;
  /** The first half of the id. */
  readonly layer: LayerName;
  /** The second half of the id. */
  readonly name: string;
  readonly what: string;
  readonly wave: Wave;
  readonly needs: readonly ModuleId[];
  readonly emits: readonly EventName[];
  /** A manifest never marks an event with a wave: it hears it, or does not name it. */
  readonly hears: readonly PlannedListener[];
  /** `none` is what the plan writes for a module the reader never meets; it costs nothing, like `free`. */
  readonly tier: "none" | Tier;
  /** What the reader notices when it is switched off, or {@link NEVER_OFF}. */
  readonly off: string;
  /** Where the reader finds a feature: words in the plan, the names of the slots once it is built. */
  readonly slot: string;
}

/** One module of the whole list, planned or built. */
export interface ListedModule extends ModuleRow {
  /** Its folder, seen from the root. A module without one is planned. */
  readonly folder?: string;
  /** The needs and events of a built module that the plan names and its manifest does not have yet. */
  readonly toCome?: readonly string[];
}

/** One layer, as the documents describe it. Which layers it may import is in structure.config.json. */
export interface LayerRow {
  readonly id: LayerName;
  readonly name: string;
  readonly path: string;
  readonly rule: string;
}

/** One build wave. */
export interface WaveRow {
  readonly n: Wave;
  readonly name: string;
  readonly goal: string;
}
