// The later parts of the features: what each of them needs only when it is opened, or right behind the first screen (later-parts.ts).
// A new feature gets one entry here. A new file of a feature has to fit its pattern.
import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Plugin } from "vite";
import { moduleFolder } from "../../scripts/shared/module-folders.ts";
import { keepLater } from "./later-parts.ts";
import { RECORDING_FILES } from "./name-chunks.ts";

const REPOSITORY = join(import.meta.dirname, "../..");

/** A later part that is there as long as one of its modules is: to name a part without files is an error. */
interface FeaturePart {
  readonly of: readonly Parameters<typeof moduleFolder>[0][];
  readonly part: Parameters<typeof keepLater>[0];
}

const FEATURE_PARTS: readonly FeaturePart[] = [
  // Nobody makes a note before a book is open. The same goes for the dictionary, the search and the voice.
  {
    of: ["feature.notes"],
    part: {
      name: "notes",
      files:
        /^\/assets\/(notes|notes-([a-z]{2}|screen|sheet)|note-sheet|follow-book|selection-bar|bookmark|bookmark-(button|ribbon)|colour-choice)-[\w-]{7}\.(js|css)$/,
      isForEverybody: true,
    },
  },
  {
    of: ["feature.lookup"],
    part: {
      name: "lookup",
      files:
        /^\/assets\/(lookup|lookup-[a-z]{2}|word-action|word-sheet|words-list)-[\w-]{7}\.(js|css)$/,
      isForEverybody: true,
    },
  },
  // To add a dictionary asks for it too, so whoever has one can read in it without a connection. What it reads is no file of the app
  // (offline.ts).
  {
    of: ["feature.lookup"],
    part: { name: "dictionary", files: /^\/assets\/dictionary-reader-/ },
  },
  {
    of: ["feature.search"],
    part: {
      name: "search",
      files: /^\/assets\/(search|open-searches|search-sheet)-[\w-]{7}\.(js|css)$/,
      isForEverybody: true,
    },
  },
  // "web" and "android" are the bodies of the voice, which the composition roots load late.
  {
    of: ["feature.readaloud"],
    part: {
      name: "readaloud",
      files:
        /^\/assets\/(web|android|app-files|joined|kept-files|own-voices|readaloud|readaloud-[a-z]{2}|sound|sound-[a-z]{2}|start-row|voice-bar|voice-sheet)-[\w-]{7}\.(js|css)$/,
      isForEverybody: true,
    },
  },
  // What makes the sound of our own voices. Their files are not among it: the reader asks for them, and they lie in a store of their own.
  {
    of: ["feature.readaloud"],
    part: { name: "narrator", files: /^\/(assets\/narrator-worker-|voices\/hello-)/ },
  },
  // Whoever moves to another phone may have no connection.
  {
    of: ["feature.backup"],
    part: {
      name: "backup",
      files:
        /^\/assets\/(backup|backup-(file|sheet|[a-z]{2})|restore-sheet|carry|join-rules)-[\w-]{7}\.(js|css)$/,
      isForEverybody: true,
    },
  },
  // The first screen offers the profile, so its part is kept as soon as the app stands: a first run without a connection draws
  // the button too. What talks to Google and to our server comes with the first tap on it: who signs in has a connection.
  {
    of: ["feature.profile"],
    part: {
      name: "profile",
      files: /^\/assets\/(profile-(?!section)|google-)/,
      isForEverybody: true,
    },
  },
  {
    of: ["platform.identity", "platform.net"],
    part: { name: "signing-in", files: /^\/assets\/signing-in-/ },
  },
  // The room of the hedgehog, its way through the levels and the months, its finds and its clothes, with the drawings of its later ages.
  // What stands beside the shelf is kept at once, also the page of the hedgehog in a wide window, or a reader who loses the
  // connection right after the first visit would not see it.
  {
    of: ["feature.companion", "feature.stats"],
    part: {
      name: "hedgehog",
      files:
        /^\/assets\/(hedgehog-(grown|old|young-(asleep|hungry|proud))|bodli-(grown|old)-(body|head)|trail|room|hanging|hammer|deck|hatch|suitable-cabin|gift|use-later-texts|finds|find-(grid|icon)|clothes|wardrobe-sheet|card|shared-picture|open-portrait|year-sheet|by-hand-(sheet|bg|en)|draw-portrait|stage-name|widget|follow-widget|android-widget|guests?|tile-grid|stats-screen|tour|tour-screen)-/,
    },
  },
  // What only the app for Android asks for: its widget has a button that goes on with the book.
  {
    of: ["feature.library"],
    part: { name: "to-continue", files: /^\/assets\/to-continue-/ },
  },
  // And it reminds the reader of the book.
  {
    of: ["feature.reminder"],
    part: {
      name: "reminder",
      files: /^\/assets\/(follow-reminder|android-reminder|reminder-lines)-/,
    },
  },
  // The ship around that room: its cabins, their furniture and its words. It comes when a reader goes aboard for the first time.
  {
    of: ["feature.companion"],
    part: { name: "ship", files: /^\/assets\/ship-/ },
  },
  // The scenes in which it brings a book: a book from the device can be added without a connection.
  {
    of: ["feature.companion"],
    part: {
      name: "bringing",
      files:
        /^\/assets\/(bringing|later-words|book-flights|seeker|lens|monocle|feast-scene|parachute|present|sparks|bodli-(young|eyes|face)|faces|things)-/,
      isForEverybody: true,
    },
  },
  // The cabinet with its emblems, from its first opening on.
  {
    of: ["feature.rewards"],
    part: {
      name: "rewards",
      files:
        /^\/assets\/(cabinet|cabinet-[a-z]{2}|emblems-[a-z]{2}|rewards-screen|reward-sheet|emblems|progress-bar)-[\w-]{7}\.(js|css|svg)$/,
    },
  },
  // The lists of the free books and their two screens. Whoever has looked through them can do it again without a connection.
  {
    of: ["feature.catalogues"],
    part: {
      name: "catalogues",
      files: /^\/assets\/(free-|catalogue-|reading-(en|bg)-|listening-(en|bg)-)/,
    },
  },
  // The converter with all that it writes. Few readers need it, and whoever has used it once keeps it.
  {
    of: ["feature.converter"],
    part: { name: "converter", files: /^\/assets\/(converter|convert-|make-sound|sheet-(en|bg)-)/ },
  },
  // The screen About and the steps to install the app: few readers open them.
  {
    of: ["feature.about"],
    part: {
      name: "about",
      files: /^\/assets\/(about|about-screen|versions|install-sheet)-[\w-]{7}\.(js|css)$/,
    },
  },
  // All that only a listener needs. It comes with the first recording.
  { of: ["feature.player"], part: { name: "recordings", files: RECORDING_FILES } },
];

/** Keeps them apart from the first visit, each as long as a module of it is in the repository. */
export function keepFeaturesLater(): Plugin[] {
  return FEATURE_PARTS.filter(({ of }) =>
    of.some((id) => existsSync(join(REPOSITORY, moduleFolder(id)))),
  ).map(({ part }) => keepLater(part));
}
