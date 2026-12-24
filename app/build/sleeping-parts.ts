// The parts of a module that sleeps (app/src/dormant.ts): they are built and published, but no reader's device fetches
// them.
import { normalizePath, type Rolldown } from "vite";

/**
 * Finds the built files that only a sleeping module would load.
 *
 * The manifest of such a module is awake: it is in the list of modules, so it comes with the first screen. What it names
 * with `import("…")` is never asked for, and neither is what only these parts use. So the search follows all imports from
 * the page on, and stops at a part that begins with a file of a sleeping module.
 *
 * @param bundle - What Vite has built.
 * @param folders - The folders of the sleeping modules, as full paths.
 * @returns The names of the files, as in the bundle. A part that also something awake uses is not among them.
 */
export function findSleepingFiles(
  bundle: Rolldown.OutputBundle,
  folders: readonly string[],
): ReadonlySet<string> {
  const asleep = folders.map((folder) => `${normalizePath(folder)}/`);
  const beginsAsleep = ({ facadeModuleId }: Rolldown.OutputChunk): boolean =>
    facadeModuleId !== null &&
    asleep.some((folder) => normalizePath(facadeModuleId).startsWith(folder));
  const chunks = Object.values(bundle).filter((file) => file.type === "chunk");
  const entries = chunks.filter(({ isEntry }) => isEntry).map(({ fileName }) => fileName);
  const awake = new Set(entries);
  // A set gives what is added to it while it is walked, so every file is visited, and only once.
  for (const name of awake) {
    const file = bundle[name];
    if (file?.type !== "chunk") continue;
    const later = file.dynamicImports.filter((part) => {
      const chunk = bundle[part];
      return chunk?.type !== "chunk" || !beginsAsleep(chunk);
    });
    for (const used of [...file.imports, ...later, ...assetsOf(file)]) awake.add(used);
  }
  // An asset that no script names, such as the page itself, belongs to nobody and stays awake.
  const named = [...chunks.map(({ fileName }) => fileName), ...chunks.flatMap(assetsOf)];
  return new Set(named.filter((name) => !awake.has(name)));
}

/** Lists the styles, fonts and pictures that a part brings. */
function assetsOf({ viteMetadata }: Rolldown.OutputChunk): readonly string[] {
  return [...(viteMetadata?.importedCss ?? []), ...(viteMetadata?.importedAssets ?? [])];
}
