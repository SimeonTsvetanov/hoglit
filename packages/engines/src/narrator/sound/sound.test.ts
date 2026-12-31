// The arithmetic around the networks: how the signs lie over the moments, and the file that comes out.
import { describe, expect, it } from "vitest";
import { layOut, makeNoise, numberSounds } from "./lay-out.ts";
import { RATE, writeWave } from "./write-wave.ts";

const POINTS_FROM = 44;
const pointsOf = (file: ArrayBuffer): Int16Array => new Int16Array(file, POINTS_FROM);

describe("the signs of a sentence", () => {
  it("get their numbers behind a 0, and what no voice knows is left out", () => {
    expect(numberSounds("$a漢;")).toEqual([0, 0, 43, 1]);
  });

  it("lie over as many moments as the first network says, and over fewer when it goes faster", () => {
    const answer = [0, 1, Math.log1p(10), 1, Math.log1p(4), -1];
    expect(layOut(answer, 1).signs).toEqual(
      BigInt64Array.from([0n, ...Array<bigint>(10).fill(1n)]),
    );
    expect(layOut(answer, 2).signs).toHaveLength(6);
  });

  it("tell each moment how far its sign has come", () => {
    const { places } = layOut([Math.log1p(2), 1], 1);
    expect([...places.subarray(4, 7)]).toEqual([0.5, 0.5, 1]);
  });
});

it("rolls the same noise each time, and as much of it on both sides of 0", () => {
  const noise = makeNoise(20_001);
  expect(makeNoise(20_001)).toEqual(noise);
  const mean = noise.reduce((sum, point) => sum + point, 0) / noise.length;
  const size = Math.sqrt(noise.reduce((sum, point) => sum + point * point, 0) / noise.length);
  expect(mean).toBeCloseTo(0, 1);
  expect(size).toBeCloseTo(1, 1);
});

describe("the file of a sentence", () => {
  const sound = Float32Array.from({ length: RATE }, (_, at) =>
    at > RATE / 3 && at < (2 * RATE) / 3 ? 2 * Math.sin(at / 10) : 0,
  );

  it("has a header that names its size and its speed", () => {
    const view = new DataView(writeWave(sound, 0));
    expect(view.getUint32(24, true)).toBe(RATE);
    expect(view.getUint32(40, true)).toBe(view.byteLength - POINTS_FROM);
  });

  it("loses the silence at both ends, gets its pause, and is never too loud", () => {
    const points = pointsOf(writeWave(sound, 0.5));
    expect(points.length / RATE).toBeCloseTo(1 / 3 + 0.12 + 0.5, 1);
    expect(points.reduce((most, point) => Math.max(most, Math.abs(point)), 0)).toBeLessThan(32_000);
    expect(points.at(-1)).toBe(0);
  });

  it("can be all silence", () => {
    expect(pointsOf(writeWave(new Float32Array(100), 0))).toHaveLength(100);
  });
});
