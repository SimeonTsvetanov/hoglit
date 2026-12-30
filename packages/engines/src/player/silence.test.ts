// What an ear takes for a pause.
import { expect, it } from "vitest";
import { createSilenceEar } from "./silence.ts";

const MOMENT = 20;

/** Lets it hear the same level for so long, and returns what it says at the end. */
function hear(ear: ReturnType<typeof createSilenceEar>, level: number, milliseconds: number) {
  let isPause = false;
  for (let passed = 0; passed < milliseconds; passed += MOMENT) {
    isPause = ear.isPause(level, MOMENT);
  }
  return isPause;
}

it("lets a breath between two words be, and calls what is longer a pause", () => {
  const ear = createSilenceEar();
  hear(ear, 0.2, 1_000);
  expect(hear(ear, 0.002, 280)).toBe(false);
  expect(hear(ear, 0.002, 20)).toBe(true);
  expect(hear(ear, 0.2, 20)).toBe(false);
});

it("measures the pause by the voice: a whisper is no pause, the hiss of a room is one", () => {
  const ear = createSilenceEar();
  hear(ear, 0.2, 1_000);
  expect(hear(ear, 0.02, 1_000)).toBe(false);
  expect(hear(ear, 0.005, 1_000)).toBe(true);
});

it("gets used to a voice that is quieter than the one before", () => {
  const ear = createSilenceEar();
  hear(ear, 0.5, 1_000);
  expect(hear(ear, 0.015, 1_000)).toBe(true);
  expect(hear(ear, 0.015, 15_000)).toBe(false);
});

it("begins to count again when the sound goes on elsewhere", () => {
  const ear = createSilenceEar();
  hear(ear, 0.2, 1_000);
  hear(ear, 0, 280);
  ear.startAnew();
  expect(hear(ear, 0, 280)).toBe(false);
});
