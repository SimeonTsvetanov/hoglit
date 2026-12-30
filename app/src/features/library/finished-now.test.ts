import { beforeEach, expect, it } from "vitest";
import { takeFinished, tellAsked, tellFinished } from "./finished-now.ts";

beforeEach(() => {
  takeFinished(); // what a test before has left
});

it("asks about a finished book once", () => {
  tellFinished("a");
  expect(takeFinished()).toBe("a");
  expect(takeFinished()).toBeUndefined();
});

it("does not ask again when the reader has answered in the sheet of the book, whoever was first", () => {
  tellFinished("a");
  tellAsked("a");
  expect(takeFinished()).toBeUndefined();
  tellAsked("b");
  tellFinished("b");
  expect(takeFinished()).toBeUndefined();
});

it("asks about another book than the one that was answered", () => {
  tellAsked("a");
  tellFinished("b");
  expect(takeFinished()).toBe("b");
});
