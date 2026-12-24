// Bodies that are wrong in one place. For the test of the kit only: a promise that no broken body fails would prove
// nothing.
import type { FileReceiver, GivenFile } from "../port.ts";
import type { BreakBody } from "./made-up-files.ts";

/** One body that is wrong on purpose. */
interface BrokenBody {
  /** What it does wrong, read after "a body that". */
  readonly fault: string;
  readonly breakIt: BreakBody;
  /** Every promise of the kit that it breaks, and no other. */
  readonly breaks: readonly string[];
}

const GIVES = "gives the file that was picked, or all of several, with name and bytes";
const READS = "reads any part of a file, and fewer bytes where the file ends";
const GONE = "answers FILE_NOT_READ when a file has gone, and never rejects for that";
const CLOSED = "answers with no file when the file window is closed without a choice";
const SECOND =
  "answers a second call with no file while the file window is open, and the first with the choice";
const DELIVERS = "delivers what was dropped at once, the files in their order";
const FOLDER = "refuses a folder by its name, and still delivers the files beside it";
const NO_FILE = "refuses a link, a text and a picture from a page";
const KEEPS = "never lets the window open what is dropped, whether or not anybody receives";
const HOVERS = "says once that something is held over the window, and once that it is not any more";
const NEWEST = "asks only the newest receiver, and the one before it again when it ends";
const HANDED = "gives what one screen hands over to the receiver, and keeps it while there is none";
const ENDS =
  "ends one receiver at a time, whichever it is, also one that was added twice or is ended twice";

/** Replaces what a picked file does. */
const withFile =
  (change: (file: GivenFile) => Partial<GivenFile>): BreakBody =>
  ({ pick }) => ({
    pick: async (options) => (await pick(options)).map((file) => ({ ...file, ...change(file) })),
  });

const WRONG_ABOUT_PICKING: readonly BrokenBody[] = [
  {
    fault: "gives only one of several files",
    breakIt: ({ pick }) => ({ pick: async (options) => (await pick(options)).slice(0, 1) }),
    breaks: [GIVES],
  },
  {
    fault: "reads to the end, whatever part was asked for",
    breakIt: withFile(({ size, read }) => ({ read: (from) => read(from, size) })),
    breaks: [READS],
  },
  {
    fault: "rejects when a file has gone",
    breakIt: withFile(({ read }) => ({
      read: async (from, to) => {
        const part = await read(from, to);
        if (!part.ok) throw new Error("The file has gone.");
        return part;
      },
    })),
    breaks: [GONE],
  },
  {
    fault: "never answers when the file window is closed",
    breakIt: ({ pick }) => ({
      pick: async (options) => {
        const files = await pick(options);
        return files.length > 0 ? files : new Promise(() => undefined);
      },
    }),
    breaks: [CLOSED, SECOND],
  },
  {
    fault: "gives the choice to the second of two calls",
    breakIt: ({ pick }) => {
      let endLast = (): void => undefined;
      let choice: Promise<readonly GivenFile[]> | undefined;
      return {
        pick: (options) => {
          endLast();
          const ended = new Promise<readonly GivenFile[]>((resolve) => {
            endLast = () => {
              resolve([]);
            };
          });
          choice ??= pick(options).finally(() => {
            choice = undefined;
          });
          return Promise.race([ended, choice]);
        },
      };
    },
    breaks: [SECOND],
  },
];

const WRONG_ABOUT_DROPPING: readonly BrokenBody[] = [
  {
    fault: "delivers each file alone",
    breakIt: ({ onDrop }) => ({
      onDrop: (things) => things.map((thing) => onDrop([thing])).every(Boolean),
    }),
    breaks: [DELIVERS, FOLDER],
  },
  {
    fault: "takes a folder for a file",
    breakIt: ({ onDrop }) => ({
      onDrop: (things) =>
        onDrop(
          things.map((thing) =>
            thing.kind === "folder" ? { kind: "file", name: thing.name, text: "" } : thing,
          ),
        ),
    }),
    breaks: [FOLDER],
  },
  {
    fault: "says nothing when no file was dropped",
    breakIt: ({ onDrop, onLeave }) => ({
      onDrop: (things) => {
        const hasFile = things.some(({ kind }) => kind === "file" || kind === "folder");
        if (hasFile) return onDrop(things);
        onLeave();
        return true;
      },
    }),
    breaks: [NO_FILE],
  },
  {
    fault: "leaves a drop to the window while nobody receives",
    breakIt: ({ onDrop, receiveWith }) => {
      let count = 0;
      return {
        receiveWith: (receiver) => {
          const stop = receiveWith(receiver);
          count += 1;
          return () => {
            stop();
            count -= 1;
          };
        },
        onDrop: (things) => onDrop(things) && count > 0,
      };
    },
    breaks: [KEEPS],
  },
  {
    fault: "forgets to say that a file which was let go is not held any more",
    breakIt: ({ onDrop, receiveWith }) => {
      let isDropping = false;
      return {
        receiveWith: ({ receive, hover }) =>
          receiveWith({
            receive,
            hover: (isOver) => {
              if (!isDropping) hover(isOver);
            },
          }),
        onDrop: (things) => {
          isDropping = true;
          const isKept = onDrop(things);
          isDropping = false;
          return isKept;
        },
      };
    },
    breaks: [HOVERS],
  },
  {
    fault: "asks every receiver",
    breakIt: ({ receiveWith }) => {
      const all = new Set<FileReceiver>();
      receiveWith({
        receive: (delivery) => {
          for (const { receive } of all) receive(delivery);
        },
        hover: (isOver) => {
          for (const { hover } of all) hover(isOver);
        },
      });
      return {
        receiveWith: (receiver) => {
          all.add(receiver);
          return () => {
            all.delete(receiver);
          };
        },
      };
    },
    breaks: [HANDED, NEWEST, ENDS],
  },
  {
    fault: "forgets what is handed over while nobody receives",
    breakIt: ({ handOver, receiveWith }) => {
      let isAnyone = false;
      return {
        receiveWith: (receiver) => {
          isAnyone = true;
          return receiveWith(receiver);
        },
        handOver: (files) => {
          if (isAnyone) handOver(files);
        },
      };
    },
    breaks: [HANDED],
  },
  {
    fault: "ends another receiver when one is ended twice",
    breakIt: ({ receiveWith }) => {
      const stops: (() => void)[] = [];
      return {
        receiveWith: (receiver) => {
          stops.push(receiveWith(receiver));
          return () => stops.pop()?.();
        },
      };
    },
    breaks: [ENDS],
  },
  {
    fault: "tells the newest receiver again that something is held when an older one ends",
    breakIt: ({ receiveWith }) => {
      const added: FileReceiver[] = [];
      return {
        receiveWith: (receiver) => {
          added.push(receiver);
          const stop = receiveWith(receiver);
          return () => {
            stop();
            const newest = added.at(-1);
            if (newest !== receiver) newest?.hover(true);
          };
        },
      };
    },
    breaks: [ENDS],
  },
  {
    fault: "ends the first entry of a receiver that was added twice",
    breakIt: ({ receiveWith }) => {
      const stops = new Map<FileReceiver, (() => void)[]>();
      return {
        receiveWith: (receiver) => {
          const own = stops.get(receiver) ?? [];
          stops.set(receiver, own);
          own.push(receiveWith(receiver));
          return () => own.shift()?.();
        },
      };
    },
    breaks: [ENDS],
  },
];

/** Together they break every promise of the kit. */
export const BROKEN_BODIES: readonly BrokenBody[] = [
  ...WRONG_ABOUT_PICKING,
  ...WRONG_ABOUT_DROPPING,
];
