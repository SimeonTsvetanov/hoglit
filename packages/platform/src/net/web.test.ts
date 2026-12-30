// The body for browsers keeps the promises of the kit, over a server that is made up.
import { describe, expect, it, vi } from "vitest";
import { createLateNet } from "./late.ts";
import { type MadeUpAnswer, NET_KIT, type NetBench, type SeenQuestion } from "./test/kit.ts";
import type { NetTools } from "./net-tools.ts";
import { createWebNet } from "./web.ts";

const QUESTION = { address: "https://api.example.com/v1/things", body: {} };

function createBench() {
  const seen: SeenQuestion[] = [];
  const requests: RequestInit[] = [];
  const pauses: number[] = [];
  let answers: readonly MadeUpAnswer[] = [];
  let isOffline = false;
  const tools: NetTools = {
    fetch: (address, request) => {
      const authorization = new Headers(request.headers).get("Authorization");
      const body: unknown = typeof request.body === "string" ? JSON.parse(request.body) : undefined;
      seen.push({ address, body, authorization });
      requests.push(request);
      const answer = answers[0] ?? "silence";
      if (answers.length > 1) answers = answers.slice(1);
      return answer === "silence"
        ? Promise.reject(new TypeError("Failed to fetch"))
        : Promise.resolve(new Response(answer.text, { status: answer.status }));
    },
    isOffline: () => isOffline,
    wait: (milliseconds) => {
      pauses.push(milliseconds);
      return Promise.resolve();
    },
  };
  const bench: NetBench = {
    body: createWebNet(tools),
    answerWith: (...next) => {
      answers = next;
    },
    seen: () => seen,
    goOffline: () => {
      isOffline = true;
    },
  };
  return { ...bench, tools, requests, pauses };
}

describe("the body for browsers", () => {
  it.each(NET_KIT)("$promise", ({ run }) => run(createBench()));

  it("sends no cookie and no address of the page, follows nobody elsewhere and keeps no answer", async () => {
    const { body, requests } = createBench();
    await body.ask(QUESTION);
    expect(requests[0]).toMatchObject({
      method: "POST",
      credentials: "omit",
      referrerPolicy: "no-referrer",
      redirect: "error",
      cache: "no-store",
    });
  });

  it("leaves the server more time before each new try", async () => {
    const { body, pauses } = createBench();
    await body.ask(QUESTION);
    expect(pauses).toEqual([1_000, 4_000]);
  });

  it("stops reading an answer that has no end", async () => {
    const { tools } = createBench();
    const cancel = vi.fn();
    const piece = new Uint8Array(8 * 1024 * 1024).fill(32);
    const endless = (): Response =>
      new Response(
        new ReadableStream({
          pull: (controller) => {
            controller.enqueue(piece);
          },
          cancel,
        }),
      );
    const body = createWebNet({ ...tools, fetch: () => Promise.resolve(endless()) });
    expect(await body.ask(QUESTION)).toMatchObject({ error: { code: "SERVER_NOT_REACHED" } });
    expect(cancel).toHaveBeenCalled();
  });
});

describe("a body that is loaded late", () => {
  it("keeps the promises of the kit", async () => {
    for (const { run } of NET_KIT) {
      const bench = createBench();
      await run({ ...bench, body: createLateNet(() => Promise.resolve(bench.body)) });
    }
  });

  it("is loaded with the first question, once, and again when that failed", async () => {
    const { body } = createBench();
    const load = vi.fn(() => Promise.resolve(body)).mockRejectedValueOnce(new Error("offline"));
    const late = createLateNet(load);
    expect(load).not.toHaveBeenCalled();
    expect(await late.ask(QUESTION)).toMatchObject({ error: { code: "SERVER_NOT_REACHED" } });
    await late.ask(QUESTION);
    await late.ask(QUESTION);
    expect(load).toHaveBeenCalledTimes(2);
  });
});
