// What counts as listening: the clock while the sound plays, whether or not anybody looks at the page.
import { continueSession, endSession, type Seen, startSession } from "@app/core/sessions";
import { describe, expect, it } from "vitest";
import { CHECK, countIds, HIDE, minutesLater, placeAt } from "./test/made-up-sessions.ts";

const play = (speed: number): Seen => ({ kind: "play", speed });
const SILENCE: Seen = { kind: "silence" };

/** Listens from the first minute on, with a look at the clock every half minute, until the end. */
function listen(story: Readonly<Record<number, Seen>>, minutes: number) {
  const evening = (at: number) => minutesLater(at - 300);
  const makeId = countIds();
  let running = startSession(
    { id: "s1", editionId: "e1", from: placeAt(0, 0), appVersion: "0.1.0", mode: "listen" },
    evening(0),
  );
  for (let at = 0; at < minutes; at += 0.5) {
    ({ running } = continueSession(running, {
      seen: story[at] ?? CHECK,
      now: evening(at),
      makeId,
    }));
  }
  const [stored, ...others] = endSession(running, { now: evening(minutes), makeId });
  expect(others).toEqual([]);
  return stored?.fields;
}

describe("listening", () => {
  it("counts the clock and not the recording, also while the page is hidden", () => {
    expect(listen({ 0: play(1.5), 1: HIDE }, 1)).toMatchObject({ activeSeconds: 60 });
    expect(listen({ 0: play(1.5) }, 40)).toMatchObject({
      mode: "listen",
      activeSeconds: 40 * 60,
      idleSeconds: 0,
      audioSeconds: 60 * 60,
      playbackSpeed: 1.5,
      words: 0,
    });
  });

  it("does not count silence", () => {
    expect(listen({ 0: play(1), 10: SILENCE, 14: play(1) }, 20)).toMatchObject({
      activeSeconds: 16 * 60,
      idleSeconds: 4 * 60,
      audioSeconds: 16 * 60,
    });
  });

  it("says the average of the speeds", () => {
    expect(listen({ 0: play(1), 10: play(2) }, 20)).toMatchObject({
      audioSeconds: 30 * 60,
      playbackSpeed: 1.5,
    });
  });

  it("ends after three hours without a touch, because somebody has fallen asleep", () => {
    expect(listen({ 0: play(1) }, 240)).toMatchObject({ activeSeconds: 180 * 60 });
  });

  it("without a sound has no speed", () => {
    expect(listen({}, 2)).toMatchObject({ activeSeconds: 0, audioSeconds: 0, playbackSpeed: null });
  });
});
