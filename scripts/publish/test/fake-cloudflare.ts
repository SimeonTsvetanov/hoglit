// A Cloudflare for tests: its API and the live address behind one `fetch`, and a clock that only counts.
import type { Fetch } from "../ask-cloudflare.ts";
import type { Clock } from "../look-again.ts";
import { type Account, createAccount, type Faults } from "./fake-account.ts";
import { answerApi, stepOf } from "./fake-api.ts";
import { answerLive } from "./fake-edge.ts";

/** The fake, and what a test may look at or change. */
export interface FakeCloudflare {
  readonly fetch: Fetch;
  readonly clock: Clock;
  readonly account: Account;
  /** Every request to the API, in order: `PUT /scripts/<name>`. */
  readonly steps: readonly string[];
}

/** Returns a Cloudflare on which nothing was ever published. */
export function createFakeCloudflare(faults: Faults = {}): FakeCloudflare {
  const account = createAccount(faults);
  const steps: string[] = [];
  return {
    account,
    steps,
    clock: {
      now: () => account.clock,
      wait: (milliseconds) => {
        account.clock += milliseconds;
        return Promise.resolve();
      },
    },
    fetch: async (input, init) => {
      const request = new Request(input, init);
      if (new URL(request.url).hostname !== "api.cloudflare.com") {
        return answerLive(request, account);
      }
      steps.push(stepOf(request));
      return answerApi(
        { request, form: init?.body instanceof FormData ? init.body : undefined },
        account,
      );
    },
  };
}

/** One request to which a test gives an answer of its own. */
export interface OwnAnswer {
  /** Method and address: a step of the API, or `GET https://app.example.com/icon.svg`. */
  readonly step: string;
  /** Which of the requests of this kind; the first by default. */
  readonly turn?: number;
  /** Takes the function that asks the fake after all, for an answer that is lost or late. */
  readonly answer: (askFake: () => Promise<Response>) => Promise<Response>;
}

/** Returns the same Cloudflare, but for one answer. */
export function withOwnAnswer(
  cloudflare: FakeCloudflare,
  { step, turn = 1, answer }: OwnAnswer,
): FakeCloudflare {
  let asked = 0;
  return {
    ...cloudflare,
    fetch: (input, init) => {
      const askFake = (): Promise<Response> => cloudflare.fetch(input, init);
      if (stepOf(new Request(input, init)) !== step) return askFake();
      asked += 1;
      return asked === turn ? answer(askFake) : askFake();
    },
  };
}
