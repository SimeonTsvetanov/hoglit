// Most of this contract exists only for the compiler. `pnpm typecheck` compiles this file: a line under
// `@ts-expect-error` that starts to compile is reported there as an unused directive, and the build fails.
import {
  type CoreManifest,
  defineModule,
  type EdgeManifest,
  type EngineManifest,
  type FeatureManifest,
  type HeardEvents,
  type LoadPart,
  type ManifestOf,
  type ModuleManifest,
  type PlatformManifest,
  type PublicWords,
  type SettingsEntry,
  type ShellManifest,
  type SwitchedOff,
  type SwitchName,
  type Wave,
} from "@app/core/contracts";
import { describe, expect, expectTypeOf, it, vi } from "vitest";

// One valid manifest per layer, with only the fields it must have. Each refusal below changes one of them in one place.
const text = { id: "core.text", wave: 1, what: "Sentences", needs: [] } as const;
const storage = {
  id: "platform.storage",
  wave: 1,
  what: "Records and files",
  needs: ["core.contracts"],
  switchedOff: "never",
  emits: [],
  hears: {},
} as const;
const jobs = {
  id: "engine.jobs",
  wave: 5,
  what: "Long work",
  needs: ["platform.storage"],
  switchedOff: "never",
  emits: ["job.changed"],
  hears: {},
  publicWords: "none",
} as const;
const recorder = {
  id: "shell.recorder",
  wave: 1,
  what: "Writes every reading fact",
  needs: ["shell.events", "core.sessions"],
  switchedOff: "never",
  emits: [],
  hears: { "session.ended": () => Promise.resolve(() => undefined) },
} as const;
const notes = {
  id: "feature.notes",
  wave: 3,
  what: "Bookmarks, highlights, notes; export to a file",
  needs: ["engine.marks", "platform.storage"],
  switchedOff: { by: ["release"], readerNotices: "No highlights or notes" },
  emits: ["note.changed"],
  hears: {},
  slots: { "reader.selection": () => Promise.resolve("actions") },
  words: { en: () => Promise.resolve({ default: {} }), bg: () => Promise.resolve({ default: {} }) },
  publicWords: { sentence: "public.sentence", questions: [] },
} as const;
const relay = {
  id: "edge.relay",
  wave: 5,
  what: "Fetches from approved catalogues",
  needs: ["core.contracts"],
  switchedOff: { by: ["release"], readerNotices: "Those catalogues open in the browser" },
} as const;

/** The names of the fields that a manifest cannot leave out. */
type RequiredKeys<Manifest> = {
  [Key in keyof Manifest]-?: object extends Pick<Manifest, Key> ? never : Key;
}[keyof Manifest];

describe("defineModule", () => {
  it("returns the manifest it was given, for a module of every layer", () => {
    expect(defineModule(text)).toBe(text);
    expect(defineModule(storage)).toBe(storage);
    expect(defineModule(jobs)).toBe(jobs);
    expect(defineModule(recorder)).toBe(recorder);
    expect(defineModule(notes)).toBe(notes);
    expect(defineModule(relay)).toBe(relay);
  });

  it("reads the layer from the id, so a feature's own fields are reachable at once", () => {
    expectTypeOf(defineModule(notes)).toEqualTypeOf<FeatureManifest>();
    expectTypeOf<ManifestOf<"feature">>().toEqualTypeOf<FeatureManifest>();
  });

  it("accepts the fields that a module may leave out or decide otherwise", () => {
    const load: LoadPart = () => Promise.resolve("section");
    const settings: SettingsEntry = { place: "numbers", load };
    const hears: HeardEvents = { "book.removed": () => Promise.resolve(() => undefined) };
    const switchedOff: SwitchedOff = { by: ["release", "personal"], readerNotices: "No hedgehog" };
    defineModule({ ...notes, id: "feature.companion", settings, hears, switchedOff });
    const publicWords: PublicWords = {
      sentence: "public.sentence",
      questions: [{ question: "public.which.question", answer: "public.which.answer" }],
    };
    const opens = {
      knows: () => Promise.resolve(() => true),
      opener: () => Promise.reject(new Error("not loaded")),
    };
    defineModule({ ...jobs, id: "engine.epub", publicWords, opens });
  });
});

describe("the words a manifest is written with", () => {
  it("are the ones of docs/ARCHITECTURE.md §3, §4 and §11", () => {
    expectTypeOf<SwitchName>().toEqualTypeOf<"build" | "release" | "pro" | "personal">();
    expectTypeOf<Wave>().toEqualTypeOf<1 | 2 | 3 | 4 | 5 | 6 | 7>();
  });
});

describe("the manifest of any module", () => {
  it("lets code ask for a field that only some layers have", () => {
    const heardBy = (manifest: ModuleManifest): string[] =>
      "hears" in manifest ? Object.keys(manifest.hears) : [];
    expect([text, recorder].map(heardBy)).toEqual([[], ["session.ended"]]);
  });
});

describe("a manifest does not compile", () => {
  it("without a field its layer must have", () => {
    // `toExtend` and not `toEqualTypeOf`: a new field in manifest.ts needs no edit here.
    type OfEvery = "id" | "wave" | "what" | "needs";
    type OnTheBus = OfEvery | "switchedOff" | "emits" | "hears";
    expectTypeOf<OfEvery>().toExtend<RequiredKeys<CoreManifest>>();
    expectTypeOf<OnTheBus>().toExtend<RequiredKeys<PlatformManifest>>();
    expectTypeOf<OnTheBus | "publicWords">().toExtend<RequiredKeys<EngineManifest>>();
    expectTypeOf<OnTheBus>().toExtend<RequiredKeys<ShellManifest>>();
    expectTypeOf<OnTheBus | "slots" | "publicWords">().toExtend<RequiredKeys<FeatureManifest>>();
    expectTypeOf<OfEvery | "switchedOff">().toExtend<RequiredKeys<EdgeManifest>>();
  });

  it("with a field that no manifest has, or that belongs to another layer", () => {
    // @ts-expect-error -- no such field
    defineModule({ ...text, noSuchField: 1 });
    // @ts-expect-error -- a pure rule sends no events
    defineModule({ ...text, emits: [] });
    // @ts-expect-error -- the server is not on the bus of the app
    defineModule({ ...relay, emits: [] });
    const opens = {
      knows: () => Promise.resolve(() => true),
      opener: () => Promise.reject(new Error("not loaded")),
    };
    // @ts-expect-error -- only an engine opens files
    defineModule({ ...notes, opens });
    // @ts-expect-error -- what a feature costs is its row in core.entitlements
    defineModule({ ...notes, tier: "free" });
  });

  it("with an id that begins with no layer", () => {
    // @ts-expect-error -- the layer is "feature"
    defineModule({ ...notes, id: "features.notes" });
  });

  it("with a need that points to a higher layer, or from one feature to another", () => {
    // Which layer may need which is compared pair by pair in layers.test.ts.
    // @ts-expect-error -- a pure rule needs no storage
    defineModule({ ...text, needs: ["platform.storage"] });
    // @ts-expect-error -- two features talk through events
    defineModule({ ...notes, needs: ["feature.library"] });
  });

  it("with an event that is not in the map, or a listener for the payload of another event", () => {
    // @ts-expect-error -- no such event to send
    defineModule({ ...recorder, emits: ["no.such"] });
    // @ts-expect-error -- no such event to hear
    defineModule({ ...recorder, hears: { "no.such": () => Promise.resolve(() => undefined) } });
    const onNote = vi.fn<(note: { noteId: string }) => void>();
    // @ts-expect-error -- a removed book is named by bookId
    defineModule({ ...recorder, hears: { "book.removed": () => Promise.resolve(onNote) } });
  });

  it("with a word that is not in its list", () => {
    // @ts-expect-error -- there are seven waves
    defineModule({ ...text, wave: 8 });
    // @ts-expect-error -- no such switch
    defineModule({ ...relay, switchedOff: { by: ["user"], readerNotices: "Nothing" } });
    // @ts-expect-error -- Pro is a row in core.entitlements
    defineModule({ ...notes, switchedOff: { by: ["pro"], readerNotices: "Nothing" } });
  });

  it("with a switch that is not named, or no word on what the reader notices", () => {
    // @ts-expect-error -- no switch in the list
    defineModule({ ...relay, switchedOff: { by: [], readerNotices: "Nothing" } });
    // @ts-expect-error -- `readerNotices` is missing
    defineModule({ ...relay, switchedOff: { by: ["release"] } });
  });

  it("with a slot that names no screen, or that loads nothing", () => {
    // @ts-expect-error -- a slot is written "<screen>.<place>"
    defineModule({ ...notes, slots: { home: () => Promise.resolve("actions") } });
    // @ts-expect-error -- the part itself instead of the function that loads it
    defineModule({ ...notes, slots: { "reader.selection": "actions" } });
    // @ts-expect-error -- a function that has the part at once, so it was loaded before it was needed
    defineModule({ ...notes, slots: { "reader.selection": () => "actions" } });
  });

  it("with public words that lack the sentence, the questions or an answer", () => {
    const sentence = "public.sentence";
    // @ts-expect-error -- `sentence` is missing
    defineModule({ ...notes, publicWords: { questions: [] } });
    // @ts-expect-error -- `questions` is missing
    defineModule({ ...notes, publicWords: { sentence } });
    const questions = [{ question: "public.which.question" }];
    // @ts-expect-error -- the question has no answer
    defineModule({ ...notes, publicWords: { sentence, questions } });
  });
});
