// Which modules the registry works with.
import type { ManifestOf } from "@app/core/contracts";

/** A module the app can load. Core rules are imported directly, and the server is another program. */
export type AppModule = ManifestOf<"platform" | "engine" | "shell" | "feature">;
