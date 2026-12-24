// Broken on purpose: a door to the device needs something from an engine.
import type { engineEpub } from "@app/engines/epub";

export type Broken = typeof engineEpub;
