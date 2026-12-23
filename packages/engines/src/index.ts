// The door of engines: opening files, laying out pages, playing sound. No task of stage 0 fills it.
// The first engine module of wave 1 replaces this placeholder; wave 1 has no task numbers yet (docs/PLAN.md §12).
import type { LayerName } from "@app/core/contracts";

/** Stands for the engines layer until its first module exists. */
export const ENGINES_LAYER: LayerName = "engine";
