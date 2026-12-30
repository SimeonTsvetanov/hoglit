// What goes over to a car, and what comes back from it.
import { expect, it, vi } from "vitest";
import { type CarBridge, followCar } from "./android-car.ts";
import type { CarWishes, FollowCar } from "./shell/layers/index.ts";
import type { Registry } from "./shell/registry/index.ts";
import type { Words } from "./shell/words/index.ts";

it("hands the recordings over, and brings each wish to the module that plays", async () => {
  const wishes = { play: vi.fn<CarWishes["play"]>(), find: vi.fn<CarWishes["find"]>() };
  const shelves = [{ title: "All", books: [{ id: "sea", title: "The Sea", author: "" }] }];
  const follow: FollowCar = ({ offer, sorry }) => {
    offer(shelves);
    sorry("It did not open.");
    return wishes;
  };
  const module = { id: "feature.player", slots: { "app.car": () => Promise.resolve(follow) } };
  // because the car asks nothing else of it
  const registry = { running: () => [module], contextOf: () => ({}) } as unknown as Registry;
  const nativePromise = vi.fn<CarBridge["nativePromise"]>().mockResolvedValue(undefined);
  let answer: Parameters<CarBridge["nativeCallback"]>[3] | undefined;
  const nativeCallback: CarBridge["nativeCallback"] = (...call) => {
    answer = call[3];
  };
  await followCar({ nativePromise, nativeCallback }, registry, {} as unknown as Words);

  expect(nativePromise.mock.calls).toEqual([
    ["Car", "offer", { shelves }],
    ["Car", "sorry", { sentence: "It did not open." }],
  ]);
  answer?.({ bookId: "sea" });
  answer?.({ words: "the sea" });
  answer?.({});
  answer?.(null);
  expect(wishes.play.mock.calls).toEqual([["sea"]]);
  expect(wishes.find.mock.calls).toEqual([["the sea"], [""]]);
});
