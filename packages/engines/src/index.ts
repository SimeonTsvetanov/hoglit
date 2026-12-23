// The door of engines: opening files, laying out pages, playing sound. No task of stage 0 fills it.
// The first engine module, which W1-13 builds, replaces this placeholder (docs/WAVE-1.md §3).
import type { LayerName } from "@app/core/contracts";

/** Stands for the engines layer until its first module exists. */
export const ENGINES_LAYER: LayerName = "engine";
