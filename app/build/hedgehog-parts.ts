// What of the hedgehog is fetched after the first visit, or only when it is asked for. A new drawing has to fit one of these patterns.
import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Plugin } from "vite";
import { moduleFolder } from "../../scripts/shared/module-folders.ts";
import { keepLater } from "./later-parts.ts";

const REPOSITORY = join(import.meta.dirname, "../..");

/** The room of the hedgehog, its way through the levels and the months, its finds and its clothes, with the drawings of its later ages. */
const NUMBERS_FILES =
  /^\/assets\/(hedgehog-(grown|old|young-(asleep|hungry|proud))|bodli-(grown|old)-(body|head)|trail|room|gift|use-later-texts|finds|find-(grid|icon)|clothes|wardrobe-sheet|guests?|tile-grid|stats-screen)-/;

/**
 * Keeps them apart from the first visit. What stands beside the shelf is kept at once, also the page of the hedgehog in a wide
 * window, or a reader who loses the connection right after the first visit would not see it. A build without both modules has no such part, and to name one without files is an error.
 */
export function keepHedgehogLater(): Plugin[] {
  const modules = ["feature.companion", "feature.stats"] as const;
  if (!modules.some((id) => existsSync(join(REPOSITORY, moduleFolder(id))))) return [];
  return [keepLater({ name: "hedgehog", files: NUMBERS_FILES })];
}

/**
 * The scenes in which it brings a book, and what the shelf says after them: kept for everybody, because a book from the device can be
 * added without a connection.
 */
export function keepBringingLater(): Plugin[] {
  if (!existsSync(join(REPOSITORY, moduleFolder("feature.companion")))) return [];
  const files =
    /^\/assets\/(bringing|book-flights|hedgehog-curled|import-answers|bodli-(young|eyes|face)|faces|things)-/;
  return [keepLater({ name: "bringing", files, isForEverybody: true })];
}
