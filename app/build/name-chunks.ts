// The names of two kinds of files, so that `keepLater` in app/vite.config.ts can keep them apart from the first visit: those that only
// a listener needs, which are the player and what reads the tags of a recording, and the openers of the formats after EPUB.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { moduleFolder } from "../../scripts/shared/module-folders.ts";

const REPOSITORY = join(import.meta.dirname, "../..");

/** Where the code of a listener stands. The packages are music-metadata and what comes with it. */
const PLACES = [
  ...(["feature.player", "feature.nowbar", "engine.player", "engine.audiofile"] as const).map(
    (id) => `/${moduleFolder(id)}/`,
  ),
  `/${moduleFolder("feature.library")}/close-recording.ts`,
  `/${moduleFolder("feature.companion")}/listening/`,
  ..."music-metadata strtok3 token-types @tokenizer/token @borewit/text-codec media-typer obug win-guid ieee754"
    .split(" ")
    .map((name) => `/node_modules/${name}/`),
];

/** What every reader needs: the manifests, their words, and what knows the files. A forgotten one ends the build with its name. */
const FOR_EVERYBODY = /\/(module|words|knows-\w+|sound-types)\.ts$/;

const isOfListener = (id: string): boolean =>
  PLACES.some((place) => id.includes(place)) && !FOR_EVERYBODY.test(id);

/** The engines for the kinds of books after EPUB, each with the packages that only it uses. */
const FORMATS = [
  { id: "engine.comic", packages: [] },
  { id: "engine.fb2", packages: [] },
  { id: "engine.mobi", packages: [] },
  { id: "engine.office", packages: [] },
  { id: "engine.pdf", packages: ["pdfjs-dist"] },
  { id: "engine.plain", packages: ["marked"] },
] as const;

/** What only the readers of one kind of books need: the name of its later part, and what tells its files. */
export interface FormatPart {
  readonly name: string;
  readonly files: RegExp;
  readonly isOfFormat: (id: string) => boolean;
}

/** One for each engine that is there. EPUB is none of them: it is what nearly every reader has. */
export const FORMAT_PARTS: readonly FormatPart[] = FORMATS.flatMap(({ id, packages }) => {
  const folder = `/${moduleFolder(id)}/`;
  if (!existsSync(join(REPOSITORY, folder))) return [];
  const name = `format-${id.replace("engine.", "")}`;
  const isOfFormat = (file: string): boolean =>
    (file.includes(folder) && !FOR_EVERYBODY.test(file) && !file.includes("/words/")) ||
    packages.some((one) => file.includes(`/node_modules/${one}/`));
  return [{ name, files: new RegExp(String.raw`^/assets/${name}-`), isOfFormat }];
});

/** What the build tells of a chunk before it has a name. */
interface UnnamedChunk {
  readonly moduleIds: readonly string[];
  /** One that only leads to another chunk holds nothing itself, and says here for what it stands. */
  readonly facadeModuleId: string | null;
}

/** Names a chunk, for `output.chunkFileNames`. One that holds anything for other readers keeps its usual name. */
export function nameChunk({ moduleIds, facadeModuleId }: UnnamedChunk): string {
  const holds = moduleIds.length > 0 ? moduleIds : [facadeModuleId ?? ""];
  const format = FORMAT_PARTS.find(({ isOfFormat }) => holds.every(isOfFormat));
  const forFormat = format === undefined ? "" : `${format.name}-`;
  const kind = holds.every(isOfListener) ? "recording-" : forFormat;
  return `assets/${kind}[name]-[hash].js`;
}

/** Names a worker, for `worker.rolldownOptions.output.entryFileNames`. It brings its own copy of what it shares, so only its first file counts. */
export function nameWorker({ facadeModuleId }: UnnamedChunk): string {
  return nameChunk({ moduleIds: [], facadeModuleId });
}

/**
 * Leaves the scripts of a listener and of the formats after EPUB out of the lists of what is fetched ahead, for `modulePreload.resolveDependencies`. Every
 * reader would load the lists with the first screen, and the service worker fetches the whole part at once anyway. The style
 * files stay: they are loaded by these lists alone. The script itself, which the build names among them, goes too: whoever asks for
 * its list is about to load it.
 */
export function namesToFetchAhead(script: string, names: string[]): string[] {
  return names.filter(
    (name) => name !== script && !/^assets\/(recording|format)-.*\.js$/.test(name),
  );
}

/** Fits the address of each file that only a listener needs. The style files are named after their screens. */
export const RECORDING_FILES =
  /^\/assets\/(recording-|(player-screen|chapters-sheet|choices|now-bar|recording-flights|headphones)-)/;
