// Writes third-party-licenses.txt: name, version, licence and full licence text of every outside package in the built app.
// MIT and the licence of the font both ask that notice and text go with each copy, and every reader gets a copy.
//
// Vite has an option for this, `build.license`. It lists scripts only, so the font would be missing, and it says nothing
// when a package brings no text (vite 8.4.5, `licensePlugin`). What it does well is done here the same way: the build itself
// tells what is in the app, and nobody keeps a list. Like that option this leaves out the few lines that Vite and Rolldown
// themselves write into every app, for example to load a part ahead of time: they come from no file of a package.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Plugin } from "vite";
import { COPIED_LIBRARIES, SOURCE_FILE } from "../../scripts/shared/copied-library.ts";
import { isObject } from "../../scripts/shared/json.ts";
import { CAPACITOR_FOLDER, describeAndroidLibraries } from "./android-libraries.ts";
import { describePdfHelpers, hasPdfHelpers } from "./pdf-helpers.ts";
import { collectSourceFiles } from "./source-files.ts";

/** Where the texts stand in the built app. The forge fixes the name for all apps, so it has the American spelling. */
const FILE_NAME = "third-party-licenses.txt";

/** See {@link readForgotten}. */
const FORGOTTEN = join(import.meta.dirname, "licences");

const INTRODUCTION =
  "This app contains the packages below. Each keeps its own licence, and its full text follows.";
const LINE = "=".repeat(72);

/**
 * The folder of a package, in the path of a file in it. The last `node_modules` counts: pnpm puts one inside the other. A
 * copied library is a package too, only that its folder lies in our own tree.
 */
const PACKAGE_FOLDER = new RegExp(
  `^.*/(?:node_modules/(?:@[^/]+/)?|${COPIED_LIBRARIES}/)[^/]+(?=/)`,
);
/** LICENSE, LICENCES, LICENSE-MIT, MIT-LICENSE, UNLICENSE and COPYING, alone or with an ending. Not LICENSEE. */
const LICENCE_FILE = /^(?:(?:un|mit-)?licen[sc]es?|copying)(?:[-_.].*)?$/i;
/** Beside its licence, Apache-2.0 asks for this file too (section 4d). */
const NOTICE_FILE = /^notice(?:[-_.].*)?$/i;
/** With such an ending a file can be about licences, but is no text of one. */
const CODE_OR_DATA = /\.(?:[cm]?[jt]sx?|json)$/i;

/** What a package says about itself, as far as it is needed here. */
interface PackageFacts {
  readonly name: string;
  readonly version: string;
  readonly license?: unknown;
}

/** Adds the file with all licence texts to the build. Fails the build when a package in it brings no licence text. */
export function addLicenceTexts(): Plugin[] {
  const files = new Set<string>();
  let isAndroid = false;
  let publicFolder = "";
  return [
    collectSourceFiles(files),
    {
      name: "licence-texts",
      configResolved({ mode, publicDir }) {
        isAndroid = mode === "android";
        publicFolder = publicDir;
      },
      generateBundle(_, bundle) {
        const more = [
          ...writeDataBlocks(publicFolder),
          ...(hasPdfHelpers(Object.keys(bundle)) ? describePdfHelpers() : []),
          ...(isAndroid ? writeAndroidBlocks() : []),
        ];
        const source = writeLicenceTexts(files, more);
        this.emitFile({ type: "asset", fileName: FILE_NAME, source });
      },
    },
  ];
}

/** Writes the blocks of what is in the Android app beside the pages. */
function writeAndroidBlocks(): readonly string[] {
  const libraries = describeAndroidLibraries().map(
    ({ title, text }) => `${LINE}\n${title}\n${LINE}\n\n${text}`,
  );
  return [writeBlock(CAPACITOR_FOLDER), ...libraries];
}

/** Data that ships as it is, such as a dictionary, has its licence beside it: the first line of the file is the title. */
function writeDataBlocks(folder: string): readonly string[] {
  return readdirSync(folder, { recursive: true, encoding: "utf8" })
    .filter((path) => path.endsWith(".licence.txt"))
    .map((path) => {
      const [title = "", ...text] = readFileSync(join(folder, path), "utf8").trim().split("\n");
      return `${LINE}\n${title}\n${LINE}\n\n${text.join("\n").trim()}`;
    });
}

/** Writes one block per package, in alphabetical order. Our own files belong to no package. */
function writeLicenceTexts(files: ReadonlySet<string>, more: readonly string[]): string {
  const folders = new Set([...files].flatMap((file) => PACKAGE_FOLDER.exec(file) ?? []));
  // pnpm keeps a version twice when its neighbours differ: the same block then comes twice, and the set drops one.
  const blocks = new Set([...[...folders].map(writeBlock), ...more]);
  return `${[INTRODUCTION, ...[...blocks].sort()].join("\n\n")}\n`;
}

function writeBlock(folder: string): string {
  const facts = readFacts(folder);
  const { name, version, license } = facts;
  if (typeof license !== "string" || license.trim() === "") {
    throw refuse(facts, "does not name its licence as a text under `license` in its package.json");
  }
  const licence = readTexts(folder, LICENCE_FILE) || readForgotten(name);
  if (licence === "") {
    throw refuse(facts, "has no licence text in a file named like LICENSE or COPYING");
  }
  const notice = readTexts(folder, NOTICE_FILE);
  const title = `${LINE}\n${name} ${version}: ${license}\n${LINE}`;
  return [title, licence, notice].filter((part) => part !== "").join("\n\n");
}

/** Reads the text for a package that names its licence and forgot to bring it. We took it from the same version, where its makers have it. */
function readForgotten(name: string): string {
  const path = join(FORGOTTEN, `${name.replace("/", "-")}.txt`);
  return existsSync(path) ? readFileSync(path, "utf8").trim() : "";
}

/**
 * Reads what a package says about itself, or what we wrote about a copied library in the same words. A copy that another
 * package brings along may say nothing at all.
 */
function readFacts(folder: string): PackageFacts {
  const manifest = ["package.json", SOURCE_FILE]
    .map((name) => join(folder, name))
    .find((path) => existsSync(path));
  const facts: unknown = manifest === undefined ? {} : JSON.parse(readFileSync(manifest, "utf8"));
  if (!isPackageFacts(facts)) throw refuseUnknown(folder);
  return facts;
}

/** A copied library is ours to describe. Of a package we can only take another version, or another package. */
function refuseUnknown(folder: string): Error {
  if (folder.includes(`/${COPIED_LIBRARIES}/`)) {
    return new Error(
      `${folder} is in the built app, but this copied library has no ${SOURCE_FILE} with a name and a version, so nobody can ` +
        "tell its licence. Write one like that of foliate-js.",
    );
  }
  return new Error(
    `${folder} is in the built app, but it has no package.json with a name and a version, so nobody can tell its licence. ` +
      "The package around it brought this copy: take a version of that package without the copy, or another package. " +
      "If there is none, ask Moni.",
  );
}

function isPackageFacts(value: unknown): value is PackageFacts {
  return (
    isObject(value) && typeof value["name"] === "string" && typeof value["version"] === "string"
  );
}

/** Joins the texts of a package whose file names fit: one with a choice of licences has a file for each. */
function readTexts(folder: string, fileName: RegExp): string {
  return readdirSync(folder, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map(({ name }) => name)
    .filter((name) => fileName.test(name) && !CODE_OR_DATA.test(name))
    .sort() // because Node promises no order, and the same build has to give the same file
    .map((name) => readFileSync(join(folder, name), "utf8").trim())
    .join("\n\n");
}

function refuse({ name, version }: PackageFacts, lack: string): Error {
  return new Error(
    `${name} ${version} is in the built app, but it ${lack}, so the app may not be given to readers. Take a version of it ` +
      "that has both a licence and its text, or another package. If there is none, ask Moni.",
  );
}
