// A window made up for a test: the test plays the reader, and nothing is drawn. It stands for a real body where there is
// no browser.
import type { Failure } from "@app/core/contracts";
import type { FilesPort, GivenFile, RefusedItem } from "../port.ts";
import { createReceivers } from "../receivers.ts";
import type { FilesBench, HeldFile, HeldThing } from "./bench.ts";

/** What a body is made of: its three calls, and what it does when the reader moves something over its window. */
export interface BodyParts extends FilesPort {
  /** Something came over the window, or to another place of it. */
  readonly onOver: () => void;
  readonly onLeave: () => void;
  /** Something was let go. Returns whether the window was kept from opening it. */
  readonly onDrop: (things: readonly HeldThing[]) => boolean;
}

/** Returns the parts that are wrong, over the ones that are right. For `broken-bodies.ts` only. */
export type BreakBody = (right: BodyParts) => Partial<BodyParts>;

/** The device of one bench. */
interface Device {
  /** Answers the call that opened the file window. `undefined` while none is open. */
  answer: ((files: readonly GivenFile[]) => void) | undefined;
  hasLostFiles: boolean;
}

/** Makes a file as this device gives it. */
function giveMadeUpFile({ name, text }: HeldFile, device: Device): GivenFile {
  const bytes = new TextEncoder().encode(text);
  const error: Failure = { code: "FILE_NOT_READ" };
  return {
    name,
    size: bytes.length,
    read: (from, to) =>
      Promise.resolve(
        device.hasLostFiles ? { ok: false, error } : { ok: true, value: bytes.slice(from, to) },
      ),
  };
}

function createParts(device: Device): BodyParts {
  const receivers = createReceivers();
  const refusedOf = (thing: HeldThing): readonly RefusedItem[] => {
    if (thing.kind === "file") return [];
    return thing.kind === "folder"
      ? [{ name: thing.name, error: { code: "FOLDER_NOT_TAKEN" } }]
      : [{ name: "", error: { code: "NO_FILE_DROPPED" } }];
  };
  return {
    pick: () => {
      if (device.answer !== undefined) return Promise.resolve([]);
      return new Promise((resolve) => {
        device.answer = resolve;
      });
    },
    receiveWith: receivers.add,
    save: () => Promise.resolve({ ok: true, value: true }),
    handOver: ({ files }) => {
      receivers.deliver({ way: "pick", files, refused: [] });
    },
    onOver: () => {
      receivers.setHover(true);
    },
    onLeave: () => {
      receivers.setHover(false);
    },
    onDrop: (things) => {
      receivers.setHover(false);
      receivers.deliver({
        way: "drop",
        files: things
          .filter((thing) => thing.kind === "file")
          .map((file) => giveMadeUpFile(file, device)),
        refused: things.flatMap(refusedOf),
      });
      return true;
    },
  };
}

/** Creates a bench whose body keeps every promise of the kit, but for what `breakIt` replaces. */
export function createMadeUpFiles(breakIt: BreakBody = () => ({})): FilesBench {
  const device: Device = { answer: undefined, hasLostFiles: false };
  const right = createParts(device);
  const { pick, receiveWith, handOver, save, onOver, onLeave, onDrop } = {
    ...right,
    ...breakIt(right),
  };
  const act = <Value>(happen: () => Value): Promise<Value> => Promise.resolve(happen());
  const holdTwice = (): void => {
    onOver();
    onOver();
  };
  return {
    body: { pick, receiveWith, handOver, save },
    tap: act,
    choose: (files) =>
      act(() => {
        const { answer } = device;
        device.answer = undefined;
        answer?.(files.map((file) => giveMadeUpFile(file, device)));
      }),
    hold: () => act(holdTwice),
    takeAway: () => act(onLeave),
    drop: (things) =>
      act(() => {
        holdTwice();
        return onDrop(things);
      }),
    loseFiles: () =>
      act(() => {
        device.hasLostFiles = true;
      }),
  };
}
