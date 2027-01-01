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

/** What every reader needs: the manifests, their words, what hears of a book, and what knows the files. A forgotten one ends the build with its name. */
const FOR_EVERYBODY = /\/(module|words|knows-\w+|sound-types|hear-events)\.ts$/;

const isOfListener = (id: string): boolean =>
  PLACES.some((place) => id.includes(place)) && !FOR_EVERYBODY.test(id);

/** What only a reader needs who signs in. */
const OF_PROFILE =
  /\/(features\/profile\/((profile-store|book-list|use-opened-words)\.ts|ui\/(?!shelf-news|profile-section))|platform\/src\/profile\/open-profile\.ts)/;

/** What the ports to Google and to our server load, whichever module asks. */
const OF_PORTS =
  /\/platform\/src\/(identity|net)\/(?!(answer-key|index|module|late|port)\.ts|words\/)/;

/** The engines for the kinds of books after EPUB, each with the packages that only it uses. */
const FORMATS = [
  { id: "engine.chm", packages: [] },
  { id: "engine.djvu", packages: [] },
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

/**
 * So many letters tell two versions of a file apart. The first screen names some 100 later files, and chance does not compress: one
 * letter less than usual takes 400 bytes off it. Seven are the fewest that Rolldown takes for so many files.
 */
const HASH_LETTERS = 7;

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
  const forPorts = holds.every((id) => OF_PORTS.test(id)) ? "signing-in-" : forFormat;
  const forProfile = holds.every((id) => OF_PROFILE.test(id)) ? "profile-" : forPorts;
  const kind = holds.every(isOfListener) ? "recording-" : forProfile;
  return `assets/${kind}[name]-[hash:${String(HASH_LETTERS)}].js`;
}

/** How the files of the build are called: `output` of Rolldown. A worker is named apart ({@link nameWorker}). */
export const FILE_NAMES = {
  chunkFileNames: nameChunk,
  assetFileNames: `assets/[name]-[hash:${String(HASH_LETTERS)}][extname]`,
};

/** Names a worker, for `worker.rolldownOptions.output.entryFileNames`. It brings its own copy of what it shares, so only its first file counts. */
export function nameWorker({ facadeModuleId }: UnnamedChunk): string {
  return nameChunk({ moduleIds: [], facadeModuleId });
}

/** The scripts of what somebody sees who opens the app for the first time, before any worker has kept a file. */
const DRAWN_AT_FIRST = /^assets\/(shelf-screen|hero|first-run-screen|first-hello)-/;

/**
 * Says which files a script brings along at once, for `modulePreload.resolveDependencies`. Only the first screens have their
 * scripts in such a list. Every reader loads the lists with the first script, where they were 2 KB of 145, and a moment later the
 * service worker has all other parts on the device, so that they come one after the other just as fast. The style files stay in
 * every list: nothing else loads them. The script itself, which the build names among them, always goes: whoever asks for its
 * list is about to load it.
 */
export function namesToFetchAhead(script: string, names: string[]): string[] {
  const isAhead = DRAWN_AT_FIRST.test(script);
  return names.filter((name) => name !== script && (isAhead || name.endsWith(".css")));
}

/** Fits the address of each file that only a listener needs. The style files are named after their screens. */
export const RECORDING_FILES =
  /^\/assets\/(recording-|(player-screen|chapters-sheet|sound-sheet|choices|now-bar|recording-flights|headphones)-)/;
