import type { ChapterText, Result } from "@app/core/contracts";
import { writeLocator } from "@app/core/locator";
import { describe, expect, it, vi } from "vitest";
import { ReadingAloud } from "./reading-aloud.ts";
import { makeUpVoice, settle } from "./test/made-up-voice.ts";

const BOOK = ["One. Two. Three. Four.", "", "* * *", "Five. Six."];
const VOICE = { id: "emma", name: "Emma", language: "en-GB" };

const read = (text: string): Result<ChapterText> => ({
  ok: true,
  value: { text, lines: [], language: "en" },
});

function openBook({ texts = BOOK, wayFor = () => ({ voice: VOICE, speed: 1 }) } = {}) {
  const device = makeUpVoice();
  const readText = vi.fn((chapter: number) => Promise.resolve(read(texts[chapter] ?? "")));
  const aloud = new ReadingAloud({
    chapterCount: texts.length,
    readText,
    port: device.port,
    wayFor,
  });
  const waiting = (): readonly string[] => device.waiting().map(({ text }) => text);
  return { ...device, aloud, readText, waiting };
}

const placeOf = (chapter: number, words: string) => {
  const text = BOOK[chapter] ?? "";
  return writeLocator(text, { chapter, offset: text.indexOf(words) });
};

describe("a book that is read aloud", () => {
  it("gives the device three sentences, and one more for each that was said", async () => {
    const { aloud, waiting, sayNext } = openBook();
    aloud.play();
    await settle();
    expect(waiting()).toEqual(["One.", "Two.", "Three."]);
    await sayNext();
    expect(waiting()).toEqual(["Two.", "Three.", "Four."]);
    expect(aloud.current().sentence?.words).toBe("One.");
  });

  it("goes on into the next chapter that has words, and stops behind the last one", async () => {
    const { aloud, waiting, sayNext } = openBook();
    await aloud.goTo(placeOf(0, "Four"));
    aloud.play();
    await settle();
    expect(waiting()).toEqual(["Four.", "Five.", "Six."]);
    for (let said = 0; said < 3; said += 1) await sayNext();
    expect(aloud.current()).toMatchObject({ isSpeaking: false, isAtEnd: true });
  });

  it("begins with the sentence around a place", async () => {
    const { aloud } = openBook();
    await aloud.goTo(placeOf(0, "wo."));
    expect(aloud.current().sentence?.words).toBe("Two.");
    await aloud.goTo(placeOf(1, ""));
    expect(aloud.current().sentence?.words).toBe("Five.");
  });

  it("stands at the last sentence for a place behind it", async () => {
    const { aloud } = openBook({ texts: ["One. Two.", ""] });
    await aloud.goTo(writeLocator("", { chapter: 1, offset: 0 }));
    expect(aloud.current().sentence?.words).toBe("Two.");
  });

  it("says a sentence again after a pause, from its beginning", async () => {
    const { aloud, waiting, sayNext } = openBook();
    aloud.play();
    await settle();
    await sayNext();
    await sayNext();
    aloud.pause();
    expect(waiting()).toEqual([]);
    aloud.play();
    await settle();
    expect(waiting()[0]).toBe("Two.");
  });

  it("goes back and on by sentences, over empty chapters, and stays at both ends", async () => {
    const { aloud } = openBook();
    await aloud.goTo(placeOf(3, "Five"));
    await aloud.goBy(-1);
    expect(aloud.current().sentence?.words).toBe("Four.");
    await aloud.goBy(1);
    expect(aloud.current().sentence?.words).toBe("Five.");
    await aloud.goBy(1);
    await aloud.goBy(1);
    expect(aloud.current().sentence?.words).toBe("Six.");
    await aloud.goTo(placeOf(0, "One"));
    await aloud.goBy(-1);
    expect(aloud.current().sentence?.words).toBe("One.");
  });

  it("speaks on from the new place, and forgets the old one", async () => {
    const { aloud, waiting } = openBook();
    aloud.play();
    await settle();
    await aloud.goTo(placeOf(3, "Five"));
    await settle();
    expect(waiting()).toEqual(["Five.", "Six."]);
    expect(aloud.current().isSpeaking).toBe(true);
  });

  it("begins with the next sentence when the page begins in the middle of one", async () => {
    const { aloud } = openBook();
    const inside = placeOf(3, "ive.");
    await aloud.goTo(inside);
    expect(aloud.current().sentence?.words).toBe("Five.");
    await aloud.goTo(inside, "from");
    expect(aloud.current().sentence?.words).toBe("Six.");
  });

  it("lands at the last of two places that were asked for quickly", async () => {
    const { aloud, waiting } = openBook();
    aloud.play();
    void aloud.goTo(placeOf(3, "Five"));
    await aloud.goTo(placeOf(0, "Three"));
    await settle();
    expect(waiting()[0]).toBe("Three.");
  });

  it("says the sentence again with another voice", async () => {
    let speed = 1;
    const { aloud, waiting, sayNext } = openBook({
      wayFor: () => ({ voice: VOICE, speed }),
    });
    aloud.play();
    await settle();
    await sayNext();
    speed = 2;
    aloud.changeWay();
    await settle();
    expect(waiting()[0]).toBe("One.");
  });

  it("stops with a reason when no voice speaks the language, once all before it was said", async () => {
    let knows = true;
    const { aloud, sayNext } = openBook({
      texts: ["One.", "Deux."],
      wayFor: () => (knows ? { voice: VOICE, speed: 1 } : (undefined as never)),
    });
    aloud.play();
    knows = true;
    await settle();
    knows = false;
    await sayNext();
    expect(aloud.current().isSpeaking).toBe(true);
    aloud.pause();
    aloud.play();
    await settle();
    expect(aloud.current()).toMatchObject({ isSpeaking: false, failure: { code: "NO_VOICE" } });
  });

  it("stops with a reason when the voice or a chapter fails, and can try again", async () => {
    const { aloud, tell, readText, waiting } = openBook();
    aloud.play();
    await settle();
    tell("failed");
    expect(aloud.current()).toMatchObject({ isSpeaking: false, failure: { code: "VOICE_FAILED" } });
    const refusal: Result<never> = { ok: false, error: { code: "PART_NOT_SHOWN" } };
    readText.mockResolvedValueOnce(refusal);
    await aloud.goTo(placeOf(3, "Five"));
    expect(aloud.current().failure?.code).toBe("PART_NOT_SHOWN");
    await aloud.goTo(placeOf(3, "Five"));
    aloud.play();
    await settle();
    expect(waiting()[0]).toBe("Five.");
    expect(aloud.current().failure).toBeUndefined();
  });

  it("stops without a reason when a call comes in", async () => {
    const { aloud, tell } = openBook();
    aloud.play();
    await settle();
    tell("interrupted");
    expect(aloud.current()).toMatchObject({ isSpeaking: false, failure: undefined });
  });

  it("is silent for good once it has ended", async () => {
    const { aloud, waiting } = openBook();
    aloud.play();
    aloud.end();
    await settle();
    expect(waiting()).toEqual([]);
    expect(aloud.current().isSpeaking).toBe(false);
  });
});
