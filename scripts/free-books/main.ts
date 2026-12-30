// `pnpm lists:write <folder>`: makes the lists of free books in app/src/features/catalogues/lists. What the libraries say is fetched into the
// folder first, about ten minutes with the pauses that LibriVox asks for, and taken from there when it is there already. Do it
// in January: then the works of one more year are free.
import { spawn } from "node:child_process";
import { createWriteStream, existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { setTimeout as pause } from "node:timers/promises";
import { type FreeBookRow, LIST_LANGUAGES } from "@app/app/free-book";
import { chooseRows, lastFreeDeath, type ToldBook } from "./choose.ts";
import { readCatalogue } from "./gutenberg.ts";
import { type Recording, readRecordings } from "./librivox.ts";
import { OUR_WORDS } from "./our-words.ts";

const LISTS = join(import.meta.dirname, "../../app/src/features/catalogues/lists");
const CATALOGUE = "https://www.gutenberg.org/cache/epub/feeds/rdf-files.tar.bz2";
const RECORDINGS = "https://librivox.org/api/feed/audiobooks/";
const COUNTS =
  "https://archive.org/advancedsearch.php?q=collection:librivoxaudio&fl[]=identifier&fl[]=downloads&sort[]=downloads+desc&rows=6000&output=json";
/** So many at once is what LibriVox gives without failing. */
const PAGE = 500;
/** What a reader can still look through. The last of them are books that a hundred people take in a month. */
const MOST = { text: 3000, audio: 2000 } as const;

const [folder] = process.argv.slice(2);
if (folder === undefined) {
  throw new Error("Name a folder for what is fetched: pnpm lists:write <folder>");
}
const last = lastFreeDeath(new Date().getUTCFullYear());

const [texts, recordings] = await Promise.all([readTexts(), readSounds()]);
for (const language of LIST_LANGUAGES) {
  writeList(`reading-${language}`, choose(texts, language, MOST.text));
  writeList(`listening-${language}`, choose(recordings, language, MOST.audio));
}

function choose(told: readonly ToldBook[], language: string, most: number): readonly FreeBookRow[] {
  return chooseRows(
    told
      .filter((book) => book.language === language)
      .map((book) => ({ ...book, ...OUR_WORDS[String(book.id)] })),
    { last, most },
  );
}

/** One line for each book, so that a change can be read. */
function writeList(name: string, rows: readonly FreeBookRow[]): void {
  const lines = rows.map((row) => JSON.stringify(row)).join(",\n");
  writeFileSync(join(LISTS, `${name}.json`), `[\n${lines}\n]\n`);
  process.stdout.write(`${name}: ${String(rows.length)}\n`);
}

async function readTexts(): Promise<readonly ToldBook[]> {
  const path = join(String(folder), "rdf-files.tar.bz2");
  if (!existsSync(path)) {
    const { body } = await ask(CATALOGUE);
    if (!body) throw new Error(`${CATALOGUE} answered with nothing`);
    await pipeline(Readable.fromWeb(body), createWriteStream(path));
  }
  const unpacking = spawn("tar", ["-xjOf", path], { stdio: ["ignore", "pipe", "inherit"] });
  unpacking.stdout.setEncoding("utf8");
  const told: ToldBook[] = [];
  for await (const book of readCatalogue(unpacking.stdout as AsyncIterable<string>)) {
    told.push(book);
  }
  return told;
}

async function readSounds(): Promise<readonly ToldBook[]> {
  const told = await keep("librivox.json", async () => {
    const all: Recording[] = [];
    for (;;) {
      const fields = "{title,language,totaltimesecs,authors,translators,genres,url_iarchive}";
      const answer = await fetch(
        `${RECORDINGS}?format=json&extended=1&limit=${String(PAGE)}&offset=${String(all.length)}&fields=${encodeURIComponent(fields)}`,
      );
      if (answer.status === 404) return all; // so it says that there are no more
      const { books } = (await answer.json()) as { readonly books: readonly Recording[] };
      all.push(...books);
      await pause(1500);
    }
  });
  const counts = await keep("counts.json", async () => {
    const answer = (await (await ask(COUNTS)).json()) as {
      readonly response: { readonly docs: readonly Count[] };
    };
    return answer.response.docs;
  });
  return readRecordings(
    told,
    new Map(counts.map(({ identifier, downloads }) => [identifier, downloads])),
  );
}

interface Count {
  readonly identifier: string;
  readonly downloads: number;
}

/** Takes from the folder what was fetched before, or fetches it and puts it there. */
async function keep<T>(name: string, fetchIt: () => Promise<T>): Promise<T> {
  const path = join(String(folder), name);
  if (!existsSync(path)) writeFileSync(path, JSON.stringify(await fetchIt()));
  return JSON.parse(readFileSync(path, "utf8")) as T;
}

async function ask(address: string): Promise<Response> {
  const answer = await fetch(address);
  if (!answer.ok) throw new Error(`${address} answered ${String(answer.status)}`);
  return answer;
}
