import { describe, expect, it } from "vitest";
import type { LiveTarget } from "./ask-live.ts";
import { findChanges, takeFingerprints } from "./fingerprints.ts";
import type { Difference } from "./live-check.ts";
import { makeBuild } from "./test/made-up-build.ts";
import { MADE_UP_TARGET } from "./test/made-up-target.ts";

const FILES = makeBuild("2");
type Answer = (request: Request) => Response;

/** Takes the fingerprints from one answer and compares them with another. */
async function compare(before: Answer, after: Answer): Promise<readonly Difference[]> {
  const live = (answer: Answer): LiveTarget => ({
    target: MADE_UP_TARGET,
    fetch: (input, init) => Promise.resolve(answer(new Request(input, init))),
  });
  return findChanges(live(after), await takeFingerprints(live(before), FILES));
}

const plain: Answer = () => new Response("a", { headers: { "Referrer-Policy": "no-referrer" } });
const isBrowser = (request: Request): boolean => request.headers.has("Sec-Fetch-Dest");

describe("findChanges", () => {
  it("finds none when every address answers as before, also with a new date", async () => {
    const dated: Answer = (request) => {
      const answer = plain(request);
      answer.headers.set("Date", "today");
      return answer;
    };
    expect(await compare(plain, dated)).toEqual([]);
  });

  it.each<{ name: string; after: Answer }>([
    { name: "status", after: () => new Response("a", { status: 500 }) },
    { name: "content", after: () => new Response("b") },
    { name: "type", after: () => new Response("a", { headers: { "Content-Type": "text/css" } }) },
    {
      name: "header",
      after: () => new Response("a", { headers: { "Referrer-Policy": "origin" } }),
    },
  ])("notices another $name", async ({ after }) => {
    const before: Answer = () => new Response("a");
    // Each address, and the page a second time as a browser asks for it.
    expect(await compare(before, after)).toHaveLength(FILES.length + 1);
  });

  it("notices a page that changed only for a browser", async () => {
    const after: Answer = (request) => (isBrowser(request) ? new Response("b") : plain(request));
    expect(await compare(plain, after)).toEqual([
      { address: "/", problem: "answers a browser otherwise than before the publication" },
    ]);
  });
});
