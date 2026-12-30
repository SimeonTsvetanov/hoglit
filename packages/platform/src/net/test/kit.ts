// The kit of the net port: what every body promises, whatever carries the question. For tests only.
import type { KitCheck, Result } from "@app/core/contracts";
import type { NetPort, NetQuestion } from "../port.ts";

/** What the made-up server saw of one question. */
export interface SeenQuestion {
  readonly address: string;
  readonly body: unknown;
  /** What stood in `Authorization`. */
  readonly authorization: string | null;
}

/** What the made-up server does with one question: it answers with a number and a text, or nothing comes from it. */
export type MadeUpAnswer = { readonly status: number; readonly text: string } | "silence";

/** One device, and the body that asks from it. */
export interface NetBench {
  readonly body: NetPort;
  /** What the server does with the first question, the second and so on. The last one holds for all behind it. */
  readonly answerWith: (...answers: readonly [MadeUpAnswer, ...MadeUpAnswer[]]) => void;
  /** All questions that have reached the server. */
  readonly seen: () => readonly SeenQuestion[];
  readonly goOffline: () => void;
}

const QUESTION: NetQuestion = { address: "https://api.example.com/v1/things", body: { since: 4 } };
const LIST = "https://api.example.com/v1/list";
const FILE = { address: "https://api.example.com/v1/book.epub", maxSize: 8 };
const YES: MadeUpAnswer = { status: 200, text: '{"name":"Бодли"}' };

function expectSame(what: string, found: unknown, wanted: unknown): void {
  if (JSON.stringify(found) !== JSON.stringify(wanted)) {
    throw new Error(`${what}: ${JSON.stringify(found)} and not ${JSON.stringify(wanted)}.`);
  }
}

/** What came, or why nothing did. */
const cameOf = <T>(answered: Result<T>): T | string | undefined =>
  answered.ok ? answered.value : answered.error.code;

/** Asks once, and says in short what came of it. */
async function outcomeOf({ body }: NetBench): Promise<unknown> {
  return cameOf(await body.ask(QUESTION));
}

/**
 * Everything a net body promises.
 *
 * @example
 * it.each(NET_KIT)("$promise", ({ run }) => run(createBench()));
 */
export const NET_KIT: readonly KitCheck<NetBench>[] = [
  {
    promise: "takes the question to its address and brings the answer back",
    run: async (bench: NetBench): Promise<void> => {
      bench.answerWith(YES);
      expectSame("It brought", await outcomeOf(bench), { status: 200, body: { name: "Бодли" } });
      expectSame("The server saw", bench.seen(), [{ ...QUESTION, authorization: null }]);
    },
  },
  {
    promise: "says who asks only when it was told",
    run: async (bench: NetBench): Promise<void> => {
      bench.answerWith(YES);
      await bench.body.ask({ ...QUESTION, session: "abc" });
      expectSame("The server saw", bench.seen()[0]?.authorization, "Bearer abc");
    },
  },
  {
    promise: "hands on a refusal of the server, which only the one who asked understands",
    run: async (bench: NetBench): Promise<void> => {
      bench.answerWith({ status: 403, text: '{"error":{"code":"NOT_OPEN_YET"}}' });
      const refusal = { status: 403, body: { error: { code: "NOT_OPEN_YET" } } };
      expectSame("It brought", await outcomeOf(bench), refusal);
      expectSame("The server was asked", bench.seen().length, 1);
    },
  },
  {
    promise: "asks again when nothing came back, or when the server failed",
    run: async (bench: NetBench): Promise<void> => {
      bench.answerWith("silence", { status: 503, text: "<h1>" }, YES);
      expectSame("It brought", await outcomeOf(bench), { status: 200, body: { name: "Бодли" } });
      expectSame("The server was asked", bench.seen().length, 3);
    },
  },
  {
    promise: "gives up after three tries, and says why",
    run: async (bench: NetBench): Promise<void> => {
      bench.answerWith("silence");
      expectSame("Without an answer it says", await outcomeOf(bench), "SERVER_NOT_REACHED");
      expectSame("The server was asked", bench.seen().length, 3);
      bench.answerWith({ status: 500, text: "" });
      expectSame("From a broken server it says", await outcomeOf(bench), "SERVER_BUSY");
      expectSame("The server was asked", bench.seen().length, 6);
    },
  },
  {
    promise: "leaves a server alone that has too many questions",
    run: async (bench: NetBench): Promise<void> => {
      bench.answerWith({ status: 429, text: "{}" });
      expectSame("It says", await outcomeOf(bench), "SERVER_BUSY");
      expectSame("The server was asked", bench.seen().length, 1);
    },
  },
  {
    promise: "asks nobody without a connection",
    run: async (bench: NetBench): Promise<void> => {
      bench.goOffline();
      expectSame("It says", await outcomeOf(bench), "SERVER_NOT_REACHED");
      expectSame("The server was asked", bench.seen().length, 0);
    },
  },
  {
    promise: "takes an answer that is no JSON for one that says nothing",
    run: async (bench: NetBench): Promise<void> => {
      bench.answerWith({ status: 200, text: "<html>" });
      expectSame("It brought", await outcomeOf(bench), { status: 200 });
    },
  },
  {
    promise: "looks at a list without saying anything, and tries again as with a question",
    run: async (bench: NetBench): Promise<void> => {
      bench.answerWith("silence", YES);
      const looked = await bench.body.look(LIST);
      expectSame("It brought", cameOf(looked), { status: 200, body: { name: "Бодли" } });
      expectSame("The server saw", bench.seen()[1], { address: LIST, authorization: null });
    },
  },
  {
    promise: "brings a file, and tells how far it is",
    run: async (bench: NetBench): Promise<void> => {
      bench.answerWith({ status: 200, text: "a book" });
      let last = 0;
      const brought = await bench.body.bring({ ...FILE, onProgress: (loaded) => (last = loaded) });
      const text = brought.ok ? await brought.value?.text() : brought.error.code;
      expectSame("It brought", text, "a book");
      expectSame("It told of", last, 6);
    },
  },
  {
    promise: "takes no file that is too long, and none that the server refuses",
    run: async (bench: NetBench): Promise<void> => {
      bench.answerWith({ status: 200, text: "a long book" });
      const tooLong = await bench.body.bring(FILE);
      expectSame("Of a long one it says", cameOf(tooLong), "READER_FILE_TOO_LARGE");
      bench.answerWith({ status: 404, text: "none" });
      const refused = await bench.body.bring(FILE);
      expectSame("Of a refused one it says", cameOf(refused), "SERVER_BUSY");
      expectSame("The server was asked", bench.seen().length, 2);
    },
  },
  {
    promise: "ends when it is stopped, and calls that no failure",
    run: async (bench: NetBench): Promise<void> => {
      bench.answerWith("silence");
      const stopped = await bench.body.bring({ ...FILE, signal: AbortSignal.abort() });
      expectSame("It says", stopped, { ok: true });
    },
  },
];
