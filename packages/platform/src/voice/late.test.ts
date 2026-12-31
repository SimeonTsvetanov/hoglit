// The late voice passes everything on to the body that it loads, once somebody has asked for the voices.
import { describe, expect, it, vi } from "vitest";
import { createLateVoice } from "./late.ts";
import type { SpokenPiece, Voice, VoiceHears, VoicePort } from "./port.ts";

const EMMA: Voice = { id: "emma", name: "Emma", language: "en-GB" };
const PIECE: SpokenPiece = { id: "1", text: "One", voice: EMMA, speed: 1 };

function createHears() {
  return { began: vi.fn(), ended: vi.fn(), failed: vi.fn(), interrupted: vi.fn() };
}

function createBody() {
  const said: string[] = [];
  const body: VoicePort = {
    voices: () => Promise.resolve([EMMA]),
    begin: (hears: VoiceHears) => ({
      say: ({ id }) => {
        said.push(id);
        hears.began(id);
      },
      hush: () => said.push("hush"),
      end: () => said.push("end"),
    }),
  };
  return { body, said };
}

describe("a voice that is loaded late", () => {
  it("loads nothing before somebody asks for the voices, and then only once", async () => {
    const { body } = createBody();
    const load = vi.fn(() => Promise.resolve(body));
    const late = createLateVoice(load);
    expect(load).not.toHaveBeenCalled();
    expect(await late.voices()).toEqual([EMMA]);
    await late.voices();
    expect(load).toHaveBeenCalledOnce();
  });

  it("speaks with the body that was loaded", async () => {
    const { body, said } = createBody();
    const late = createLateVoice(() => Promise.resolve(body));
    await late.voices();
    const hears = createHears();
    const speaker = late.begin(hears);
    speaker.say(PIECE);
    speaker.hush();
    speaker.end();
    expect(said).toEqual(["1", "hush", "end"]);
    expect(hears.began).toHaveBeenCalledWith("1");
  });

  it("fails a piece that comes before the voices", () => {
    const hears = createHears();
    const speaker = createLateVoice(() => Promise.resolve(createBody().body)).begin(hears);
    speaker.say(PIECE);
    speaker.hush();
    speaker.end();
    expect(hears.failed).toHaveBeenCalledWith("1");
  });

  it("leads to the settings of the device once it knows whether there is a way", async () => {
    const openSettings = vi.fn(() => Promise.resolve());
    const late = createLateVoice(() => Promise.resolve({ ...createBody().body, openSettings }));
    expect(late.openSettings).toBeUndefined();
    await late.voices();
    await late.openSettings?.();
    expect(openSettings).toHaveBeenCalledOnce();
  });

  it("has no voices when it does not load, and tries again the next time", async () => {
    const warn = vi.spyOn(console, "warn").mockReturnValue(undefined);
    const { body } = createBody();
    const load = vi.fn(() => Promise.resolve(body)).mockRejectedValueOnce(new Error("offline"));
    const late = createLateVoice(load);
    expect(await late.voices()).toEqual([]);
    expect(warn).toHaveBeenCalledOnce();
    expect(await late.voices()).toEqual([EMMA]);
    warn.mockRestore();
  });
});
