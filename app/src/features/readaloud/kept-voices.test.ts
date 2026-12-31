// The voice and the speed of each language.
import { defineModule } from "@app/core/contracts";
import { valueOf } from "@app/core/contracts/kit";
import { READING_VOICE } from "@app/core/library";
import { netPort, platformNet } from "@app/platform/net";
import { platformStorage, storagePort } from "@app/platform/storage";
import { createMemoryStorage } from "@app/platform/storage/memory";
import { platformVoice, type Voice, voicePort } from "@app/platform/voice";
import { describe, expect, it } from "vitest";
import { startRegistry } from "../../shell/registry/index.ts";
import { type KeptVoices, loadVoices } from "./kept-voices.ts";
import { featureReadaloud } from "./module.ts";

const VOICES: readonly Voice[] = [
  { id: "emma", name: "Emma", language: "en-GB" },
  { id: "sam", name: "Sam", language: "en-US" },
  { id: "daria", name: "Daria", language: "bg-BG" },
];

/** Starts the app over a storage, as after each opening. */
function openApp(storage = createMemoryStorage()): () => Promise<KeptVoices> {
  const needs = ["platform.net", "platform.storage", "platform.voice"] as const;
  const context = startRegistry({
    modules: [
      platformNet,
      platformStorage,
      platformVoice,
      defineModule({ ...featureReadaloud, needs }),
    ],
    bodies: [
      netPort.bind({
        ask: () => Promise.reject(new Error("Nothing is asked here")),
        look: () => Promise.reject(new Error("Nothing is asked here")),
        bring: () => Promise.reject(new Error("Nothing is asked here")),
        bringsFromAnywhere: false,
      }),
      storagePort.bind(storage),
      voicePort.bind({
        voices: () => Promise.resolve(VOICES),
        begin: () => ({ say: () => undefined, hush: () => undefined, end: () => undefined }),
      }),
    ],
    dormant: new Set(),
    hasPro: false,
    personalOff: new Set(),
    savePersonal: () => Promise.reject(new Error("No switch moves in these tests")),
  }).contextOf(featureReadaloud.id);
  return () => loadVoices(context);
}

describe("the voices of a reader", () => {
  it("are those of the device until one is chosen, at the speed of the voice", async () => {
    const voices = await openApp()();
    expect(voices.voicesFor("en").map(({ id }) => id)).toEqual(["emma", "sam"]);
    expect(voices.voiceFor("bg")?.id).toBe("daria");
    expect(voices.speedFor("bg")).toBe(1);
    expect(voices.voiceFor("fr")).toBeUndefined();
  });

  it("are kept for each language by itself, whatever country the book names", async () => {
    const open = openApp();
    const today = await open();
    today.choose("en-GB", { voiceId: "sam" });
    today.choose("en", { speed: 1.5 });
    expect(today.voiceFor("en-AU")?.id).toBe("sam");
    await expect.poll(async () => (await open()).speedFor("en")).toBe(1.5);
    const tomorrow = await open();
    expect(tomorrow.voiceFor("en-US")?.id).toBe("sam");
    expect(tomorrow.speedFor("bg")).toBe(1);
  });

  it("become ours when they were fetched, unless one of ours was chosen before", async () => {
    const voices = await openApp()();
    const ours = VOICES.filter(({ language }) => language.startsWith("en"));
    voices.choose("en", { voiceId: "daria", speed: 1.5 });
    voices.prefer("en", ours);
    expect(voices.voiceFor("en")?.id).toBe("emma");
    expect(voices.speedFor("en")).toBe(1.5);
    voices.choose("en", { voiceId: "sam" });
    voices.prefer("en", ours);
    expect(voices.voiceFor("en")?.id).toBe("sam");
  });

  it("are the device's own again when the chosen one is gone", async () => {
    const storage = createMemoryStorage();
    valueOf(await storage.change(READING_VOICE, "en", () => ({ voiceId: "gone", speed: 2 })));
    const voices = await openApp(storage)();
    expect(voices.voiceFor("en")).toBeDefined();
    expect(voices.speedFor("en")).toBe(2);
  });
});
