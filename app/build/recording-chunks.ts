// The files that only a listener needs: the player, and what reads the tags of a recording. They get a name of their own in the
// build, so that `keepLater` in app/vite.config.ts can keep all of them apart from the first visit.
import { moduleFolder } from "../../scripts/shared/module-folders.ts";

/** Where the code of a listener stands. The packages are music-metadata and what comes with it. */
const PLACES = [
  ...(["feature.player", "feature.nowbar", "engine.player", "engine.audiofile"] as const).map(
    (id) => `/${moduleFolder(id)}/`,
  ),
  `/${moduleFolder("feature.library")}/close-recording.ts`,
  ..."music-metadata strtok3 token-types @tokenizer/token @borewit/text-codec media-typer obug win-guid ieee754"
    .split(" ")
    .map((name) => `/node_modules/${name}/`),
];

/** What the manifests import, so every reader needs it. A forgotten one ends the build with its name. */
const FOR_EVERYBODY = /\/(module|words|knows-sound|sound-types)\.ts$/;

const isOfListener = (id: string): boolean =>
  PLACES.some((place) => id.includes(place)) && !FOR_EVERYBODY.test(id);

/** What the build tells of a chunk before it has a name. */
interface UnnamedChunk {
  readonly moduleIds: readonly string[];
  /** One that only leads to another chunk holds nothing itself, and says here for what it stands. */
  readonly facadeModuleId: string | null;
}

/** Names a chunk, for `output.chunkFileNames`. One that holds anything for other readers keeps its usual name. */
export function nameChunk({ moduleIds, facadeModuleId }: UnnamedChunk): string {
  const holds = moduleIds.length > 0 ? moduleIds : [facadeModuleId ?? ""];
  return `assets/${holds.every(isOfListener) ? "recording-" : ""}[name]-[hash].js`;
}

/**
 * Leaves the scripts of a listener out of the lists of what is fetched ahead, for `modulePreload.resolveDependencies`. Every
 * reader would load the lists with the first screen, and the service worker fetches the whole part at once anyway. The style
 * files stay: they are loaded by these lists alone.
 */
export function namesToFetchAhead(_script: string, names: string[]): string[] {
  return names.filter((name) => !/^assets\/recording-.*\.js$/.test(name));
}

/** Fits the address of each file that only a listener needs. The style files are named after their screens. */
export const RECORDING_FILES =
  /^\/assets\/(recording-|(player-screen|chapters-sheet|choices|now-bar)-)/;
