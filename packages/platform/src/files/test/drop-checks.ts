// What a body promises about dropping, and about whoever receives.
import { assertEqual } from "@app/core/contracts/kit";
import type { Delivery, FileReceiver, GivenFile } from "../port.ts";
import {
  describeFiles,
  type FilesCheck,
  filesCheck,
  type HeldFile,
  type HeldThing,
  listenTo,
  SEA,
  WALDEN,
} from "./bench.ts";

const FOLDER = { kind: "folder", name: "My books" } as const;

/** A delivery in the form in which a test describes it. */
interface Described {
  readonly way: string;
  readonly files: readonly HeldFile[];
  readonly refused: readonly (readonly [name: string, code: string])[];
}

function describeAll(deliveries: readonly Delivery[]): Promise<readonly Described[]> {
  return Promise.all(
    deliveries.map(async ({ way, files, refused }) => ({
      way,
      files: await describeFiles(files),
      refused: refused.map(({ name, error }) => [name, error.code] as const),
    })),
  );
}

const dropOf = (files: readonly HeldFile[], refused: Described["refused"] = []): Described => ({
  way: "drop",
  files,
  refused,
});

/** The promises about dropping. */
export const DROP_CHECKS: readonly FilesCheck[] = [
  filesCheck(
    "delivers what was dropped at once, the files in their order",
    async ({ body, drop }) => {
      const { deliveries } = listenTo(body);
      await drop([SEA, WALDEN]);
      assertEqual(await describeAll(deliveries), [dropOf([SEA, WALDEN])], "The deliveries");
    },
  ),
  filesCheck(
    "refuses a folder by its name, and still delivers the files beside it",
    async ({ body, drop }) => {
      const { deliveries } = listenTo(body);
      await drop([FOLDER, WALDEN]);
      const expected = dropOf([WALDEN], [[FOLDER.name, "FOLDER_NOT_TAKEN"]]);
      assertEqual(await describeAll(deliveries), [expected], "The deliveries");
    },
  ),
  filesCheck("refuses a link, a text and a picture from a page", async ({ body, drop }) => {
    const { deliveries } = listenTo(body);
    for (const kind of ["link", "text", "picture"] as const) {
      await drop([{ kind }]);
      const expected = [dropOf([], [["", "NO_FILE_DROPPED"]])];
      assertEqual(await describeAll(deliveries.splice(0)), expected, `The delivery of a ${kind}`);
    }
  }),
  filesCheck(
    "never lets the window open what is dropped, whether or not anybody receives",
    async ({ body, drop }) => {
      const held: readonly HeldThing[] = [WALDEN, FOLDER, { kind: "link" }, { kind: "picture" }];
      const dropAll = async (when: string): Promise<void> => {
        for (const thing of held) {
          if (!(await drop([thing]))) {
            throw new Error(`The window would open a dropped ${thing.kind} ${when}.`);
          }
        }
      };
      await dropAll("before anybody receives");
      const { stop } = listenTo(body);
      await dropAll("while somebody receives");
      stop();
      await dropAll("after the receiver has ended");
    },
  ),
  filesCheck(
    "says once that something is held over the window, and once that it is not any more",
    async ({ body, hold, takeAway, drop }) => {
      const { hovers } = listenTo(body);
      await hold([WALDEN]);
      assertEqual(hovers, [true], "What was heard while a file was held");
      await takeAway();
      assertEqual(hovers, [true, false], "What was heard after it was taken away");
      await drop([WALDEN]);
      assertEqual(hovers, [true, false, true, false], "What was heard after a drop");
    },
  ),
  filesCheck(
    "gives what one screen hands over to the receiver, and keeps it while there is none",
    async ({ body }) => {
      const bytes = new TextEncoder().encode(WALDEN.text);
      const read: GivenFile["read"] = (from, to) =>
        Promise.resolve({ ok: true, value: bytes.slice(from, to) });
      const handOver = (): void => {
        body.handOver({ files: [{ name: WALDEN.name, size: bytes.length, read }], refused: [] });
      };
      handOver();
      const { deliveries } = listenTo(body);
      handOver();
      const given: Described = { way: "pick", files: [WALDEN], refused: [] };
      assertEqual(await describeAll(deliveries), [given, given], "The deliveries");
    },
  ),
  filesCheck(
    "asks only the newest receiver, and the one before it again when it ends",
    async ({ body, hold, drop }) => {
      const first = listenTo(body);
      await hold([WALDEN]);
      const second = listenTo(body);
      assertEqual(first.hovers, [true, false], "What the first one heard when the second came");
      assertEqual(second.hovers, [true], "What the second one heard at once");
      second.stop();
      assertEqual(first.hovers, [true, false, true], "What the first one heard when it was gone");

      const third = listenTo(body);
      await drop([WALDEN]);
      assertEqual(third.deliveries.length, 1, "The deliveries to the newest");
      assertEqual(first.deliveries.length, 0, "The deliveries to the one before");
      third.stop();
      await drop([WALDEN]);
      assertEqual(third.deliveries.length, 1, "The deliveries to one that had ended");
      assertEqual(second.deliveries.length, 0, "The deliveries to another that had ended");
      assertEqual(first.deliveries.length, 1, "The deliveries to the one that was left");
    },
  ),
  filesCheck(
    "ends one receiver at a time, whichever it is, also one that was added twice or is ended twice",
    async ({ body, hold, drop }) => {
      const older = listenTo(body);
      await hold([WALDEN]);
      const newest = listenTo(body);
      older.stop();
      assertEqual(newest.hovers, [true], "What the newest one heard when an older one ended");

      const asked: string[] = [];
      const twice: FileReceiver = { receive: () => asked.push("twice"), hover: () => undefined };
      const once: FileReceiver = { receive: () => asked.push("once"), hover: () => undefined };
      body.receiveWith(twice);
      body.receiveWith(once);
      const stop = body.receiveWith(twice);
      stop();
      await drop([WALDEN]);
      assertEqual(asked, ["once"], "Who was asked after the last one had ended");
      stop(); // a second time, by mistake
      await drop([WALDEN]);
      assertEqual(asked, ["once", "once"], "Who was asked after it was ended again");
    },
  ),
];
