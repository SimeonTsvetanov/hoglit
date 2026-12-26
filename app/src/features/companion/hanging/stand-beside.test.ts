// Tries where the hedgehog stands to hang a thing: on the side with more room, inside of it, and with its hammer at the nail.
import * as fc from "fast-check";
import { expect, test } from "vitest";
import { standBeside } from "./stand-beside.ts";

const picture = (x: number, y: number) => ({ x, y, width: 40, height: 40 });

test("a thing on the left is hung from the right, and one on the right from the left", () => {
  const room = { hangs: true, roomWidth: 390, floor: 560 };
  const left = standBeside({ thing: picture(20, 200), ...room });
  expect(left.isMirrored).toBe(true);
  expect(left.figure.x + left.figure.width / 2).toBeGreaterThan(40);
  const right = standBeside({ thing: picture(320, 200), ...room });
  expect(right.isMirrored).toBe(false);
  expect(right.figure.x + right.figure.width / 2).toBeLessThan(340);
});

test("the ladder reaches from its feet to the floor, and on the floor there is none", () => {
  const { figure, ladder } = standBeside({
    thing: picture(200, 200),
    hangs: true,
    roomWidth: 390,
    floor: 560,
  });
  expect(ladder && ladder.y + ladder.height).toBe(560);
  expect(ladder?.y).toBeCloseTo(figure.y + figure.height - 4);
  const low = standBeside({ thing: picture(200, 520), hangs: false, roomWidth: 390, floor: 560 });
  expect(low.ladder).toBeUndefined();
});

test("it always stands inside the room", async () => {
  await fc.assert(
    fc.property(
      fc.integer({ min: 300, max: 2000 }),
      fc.double({ min: 0, max: 1, noNaN: true }),
      fc.integer({ min: 20, max: 200 }),
      fc.boolean(),
      (roomWidth, part, size, hangs) => {
        const thing = { x: part * (roomWidth - size), y: 200, width: size, height: size };
        const { figure } = standBeside({ thing, hangs, roomWidth, floor: 700 });
        expect(figure.x).toBeGreaterThanOrEqual(0);
        expect(figure.x + figure.width).toBeLessThanOrEqual(roomWidth + 0.001);
      },
    ),
  );
});
