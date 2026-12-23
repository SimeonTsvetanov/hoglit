import { expect, it, vi } from "vitest";
import { createSubscribers } from "./subscribers.ts";

/** Fails the test that did not expect a subscriber to throw. */
const report = (cause: unknown): never => {
  throw cause;
};

it("calls a subscriber until it is ended, also when the same function was given twice", () => {
  const { add, callAll } = createSubscribers(report);
  const onChange = vi.fn();
  const endFirst = add(onChange);
  const endSecond = add(onChange);
  callAll();
  expect(onChange).toHaveBeenCalledTimes(2);
  endFirst();
  endFirst();
  callAll();
  expect(onChange).toHaveBeenCalledTimes(3);
  endSecond();
  callAll();
  expect(onChange).toHaveBeenCalledTimes(3);
});

it("does not call one that another has ended during the same change", () => {
  const { add, callAll } = createSubscribers(report);
  const ended = vi.fn();
  add(() => {
    end();
  });
  const end = add(ended);
  callAll();
  expect(ended).not.toHaveBeenCalled();
});

it("calls one that was added during a change from the next change on", () => {
  const { add, callAll } = createSubscribers(report);
  const added = vi.fn();
  const end = add(() => {
    end();
    add(added);
  });
  callAll();
  expect(added).not.toHaveBeenCalled();
  callAll();
  expect(added).toHaveBeenCalledOnce();
});

it("reports what one has thrown and calls the others", () => {
  const reports = vi.fn();
  const { add, callAll } = createSubscribers(reports);
  const cause = new Error("no screen");
  const other = vi.fn();
  add(() => {
    throw cause;
  });
  add(other);
  callAll();
  expect(reports).toHaveBeenCalledExactlyOnceWith(cause);
  expect(other).toHaveBeenCalledOnce();
});
