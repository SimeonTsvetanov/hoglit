// Made-up modules for the tests of the generator.
import { defineModule } from "@app/core/contracts";
import type { BuiltModule, ExportedKind } from "../built-modules.ts";
import { rowOf } from "../manifest-row.ts";
import type { ModuleRow } from "../module-row.ts";

/** A feature that uses every field a manifest can have. */
export const lending = defineModule({
  id: "feature.lending",
  wave: 3,
  what: "Lends a book to a friend",
  needs: ["platform.storage", "core.library"],
  switchedOff: { by: ["personal"], readerNotices: "No Lend button" },
  emits: ["book.removed"],
  hears: {
    "book.finished": () => Promise.resolve(() => undefined),
    "book.added": () => Promise.resolve(() => undefined),
  },
  slots: { "shelf.menu": () => Promise.resolve() },
  settings: { place: "reading", load: () => Promise.resolve() },
  words: { en: () => Promise.resolve({ default: {} }), bg: () => Promise.resolve({ default: {} }) },
  publicWords: { sentence: "public.sentence", questions: [] },
});

/** {@link lending} as a built module, with the given kinds. */
export function buildLending(kinds: readonly ExportedKind[] = []): BuiltModule {
  return { folder: "app/src/features/lending", manifest: lending, kinds };
}

/** `core.text` as a built module, with the given kinds. */
export function buildText(kinds: readonly ExportedKind[] = []): BuiltModule {
  const manifest = defineModule({ id: "core.text", wave: 1, what: "Finds sentences", needs: [] });
  return { folder: "packages/core/src/text", manifest, kinds };
}

/** The line of the plan that says the same as the manifest of {@link lending}, but for the given fields. */
export function planLending(changes: Partial<ModuleRow> = {}): ModuleRow {
  return { ...rowOf(lending), ...changes };
}

/** A module of the plan that says nothing special, but for the given fields. */
export function planModule(id: ModuleRow["id"], changes: Partial<ModuleRow> = {}): ModuleRow {
  const [layer = "", name = ""] = id.split(".");
  return {
    ...rowOf(defineModule({ id: "core.made-up", wave: 1, what: "Made up", needs: [] })),
    id,
    layer: layer as ModuleRow["layer"], // because an id begins with its layer
    name,
    ...changes,
  };
}
