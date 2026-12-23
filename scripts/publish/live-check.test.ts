import { describe, expect, it, vi } from "vitest";
import { headersOf } from "@app/app/server-headers";
import { describeFile } from "./built-files.ts";
import type { LiveAnswer, LiveApp } from "./ask-live.ts";
import { findDifferences, findProblem, findWrongHeader, refuseDifferences } from "./live-check.ts";

const PAGE = describeFile("/index.html", Buffer.from("<title>1</title>"));
const STYLES = describeFile("/assets/index-B1.css", Buffer.from(".app { order: 1; }"));

/** Returns the answer that a reader should get for the style file, with something else in its place. */
function answer({
  headers = {},
  ...changed
}: Partial<Omit<LiveAnswer, "headers">> & { headers?: Record<string, string> } = {}): LiveAnswer {
  return {
    status: 200,
    content: STYLES.content,
    ...changed,
    headers: new Headers({
      ...headersOf(STYLES.address),
      "Content-Type": STYLES.contentType,
      ...headers,
    }),
  };
}

describe("findProblem", () => {
  it("finds nothing wrong with the file as built", () => {
    expect(findProblem(STYLES, answer())).toBeUndefined();
  });

  it.each([
    [{ status: 500, content: new Uint8Array() }, "answered HTTP 500 with 0 bytes, not 200"],
    [{ status: 307 }, "answered HTTP 307 with 18 bytes, not 200"],
    // As long as the right one, so only the comparison byte by byte finds it.
    [{ content: Buffer.from(".app { order: 2; }") }, "18 bytes that are not the 18 we built"],
    [{ headers: { "Content-Type": "text/plain" } }, "came as text/plain, not as text/css"],
  ])("says what is wrong: %o", (changed, problem) => {
    expect(findProblem(STYLES, answer(changed))).toContain(problem);
  });

  it.each(Object.entries(headersOf(STYLES.address)))("misses the header %s", (name, value) => {
    const lost = answer();
    lost.headers.delete(name);
    expect(findProblem(STYLES, lost)).toBe(`came with ${name}: nothing, not ${value}`);
    expect(findProblem(STYLES, answer({ headers: { [name]: "other" } }))).toBe(
      `came with ${name}: other, not ${value}`,
    );
  });
});

// With names of its own, so that it holds after the launch as well.
describe("findWrongHeader", () => {
  const listed = new Headers({ "Referrer-Policy": "no-referrer" });
  const unlisted = new Headers({ "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex" });

  it("notices that the app is still kept out of search engines, though the build no longer asks for it", () => {
    const expected = { "Referrer-Policy": "no-referrer" };
    expect(findWrongHeader(expected, listed)).toBeUndefined();
    expect(findWrongHeader(expected, unlisted)).toBe(
      "came with X-Robots-Tag: noindex, which this build does not send",
    );
  });

  it("is content with it while the build asks for it", () => {
    expect(findWrongHeader({ "X-Robots-Tag": "noindex" }, unlisted)).toBeUndefined();
  });
});

describe("findDifferences", () => {
  it("notices an app that answers for every address, also for one that does not exist", async () => {
    const fetch = (): Promise<Response> => {
      const { headers, content } = answer();
      return Promise.resolve(new Response(Buffer.from(content), { headers }));
    };
    expect(
      await findDifferences({ appAddress: "https://app.example.com/", fetch }, [STYLES]),
    ).toEqual([
      {
        address: "http://app.example.com/",
        problem: expect.stringContaining("Switch on Always Use HTTPS") as string,
        isSetting: true,
      },
      {
        address: "/there-is-no-such-file",
        problem: "does not exist, but answered HTTP 200, not 404",
      },
    ]);
  });

  it("takes silence for a difference and repeats why", async () => {
    const fetch = (): Promise<Response> =>
      Promise.reject(new TypeError("fetch failed", { cause: new Error("ECONNREFUSED") }));
    const live = { appAddress: "https://app.example.com/", fetch };
    const problem = "did not answer: fetch failed, ECONNREFUSED";
    expect(await findDifferences(live, [STYLES])).toEqual([
      { address: STYLES.address, problem },
      { address: "/there-is-no-such-file", problem },
      { address: "http://app.example.com/", problem },
    ]);
  });
});

/** Answers as the live app does with one page, and with whatever the test puts in its place. */
const liveWith = (own: (request: Request) => Response | undefined): LiveApp => ({
  appAddress: "https://app.example.com/",
  fetch: (input, init) => {
    const request = new Request(input, init);
    return Promise.resolve(own(request) ?? answerAsUsual(request.url));
  },
});

function answerAsUsual(url: string): Response {
  if (url.startsWith("http:")) {
    return new Response(null, {
      status: 301,
      headers: { Location: url.replace("http:", "https:") },
    });
  }
  if (new URL(url).pathname !== "/") return new Response(null, { status: 404 });
  const headers = { ...headersOf("/"), "Content-Type": PAGE.contentType };
  return new Response(Buffer.from(PAGE.content), { headers });
}

describe("the questions of the live check", () => {
  const changed = {
    address: "/",
    problem: expect.stringContaining("bytes that are not") as string,
  };

  it.each([
    { whom: "only a browser gets another page", isWrong: (asBrowser: boolean) => asBrowser },
    { whom: "only a plain request gets another page", isWrong: (asBrowser: boolean) => !asBrowser },
  ])("notice that $whom", async ({ isWrong }) => {
    const live = liveWith((request) => {
      const isPage = request.url === "https://app.example.com/";
      return isPage && isWrong(request.headers.get("Sec-Fetch-Dest") === "document")
        ? new Response("another page")
        : undefined;
    });
    expect(
      await findDifferences(
        liveWith(() => undefined),
        [PAGE],
      ),
    ).toEqual([]);
    expect(await findDifferences(live, [PAGE])).toEqual([changed]);
  });

  it("notice an app that answers with a fault for what does not exist", async () => {
    const live = liveWith((request) =>
      request.url.endsWith("/there-is-no-such-file")
        ? new Response(null, { status: 500 })
        : undefined,
    );
    expect(await findDifferences(live, [PAGE])).toEqual([
      {
        address: "/there-is-no-such-file",
        problem: "does not exist, but answered HTTP 500, not 404",
      },
    ]);
  });

  it.each(["/", "/there-is-no-such-file", "http://app.example.com/"])(
    "notice a browser that is told to report, already in the answer of %s alone",
    async (address) => {
      const live = liveWith(({ url }) => {
        if (url !== new URL(address, "https://app.example.com/").href) return undefined;
        const answer = answerAsUsual(url);
        answer.headers.set("NEL", "{}");
        return answer;
      });
      const found = await findDifferences(live, [PAGE]);
      expect(new Set(found.map((difference) => difference.address))).toEqual(new Set([address]));
      expect(found[0]?.problem).toContain("Switch off Network Error Logging");
    },
  );

  it("tell about a setting before another version, which would hide it: only the first problem is told", async () => {
    const live = liveWith(({ url }) => {
      if (url.startsWith("http:")) return new Response("the app itself");
      const headers = { NEL: "{}" };
      return url.endsWith("/")
        ? new Response("another page", { headers })
        : new Response(null, { status: 404 });
    });
    expect(await findDifferences(live, [STYLES, PAGE])).toMatchObject([
      { address: "/", problem: expect.stringContaining("came with NEL") as string },
      { address: "/", problem: expect.stringContaining("came with NEL") as string },
      { address: "http://app.example.com/", problem: expect.stringContaining("HTTPS") as string },
      { address: STYLES.address, problem: "answered HTTP 404 with 0 bytes, not 200" },
    ]);
  });

  it("follow no redirect and wait 10 seconds at most, on which the limit of the job counts", async () => {
    const limit = vi.spyOn(AbortSignal, "timeout");
    const asked: (RequestInit | undefined)[] = [];
    const { appAddress, fetch } = liveWith(() => undefined);
    const watched: LiveApp["fetch"] = (input, init) => {
      asked.push(init);
      return fetch(input, init);
    };
    await findDifferences({ appAddress, fetch: watched }, [PAGE]);
    expect(asked).toHaveLength(4);
    for (const init of asked) {
      expect(init).toMatchObject({
        redirect: "manual",
        signal: expect.any(AbortSignal) as AbortSignal,
      });
    }
    expect(limit.mock.calls).toEqual([[10_000], [10_000], [10_000], [10_000]]);
  });
});

describe("refuseDifferences", () => {
  const [a, b] = [
    { address: "/a.css", problem: "answered HTTP 500 with 0 bytes, not 200" },
    { address: "/b.css", problem: "came as nothing" },
  ];

  it("names the first one, counts the others and says what to do", () => {
    expect(() => {
      refuseDifferences([a, b], "Publish again.");
    }).toThrow(
      "The live app is not as it should be: /a.css answered HTTP 500 with 0 bytes, not 200.\n" +
        "Other answers that are wrong too: 1.\nPublish again.",
    );
  });

  it("leaves the next step to a problem that a setting causes", () => {
    expect(() => {
      refuseDifferences([{ ...a, isSetting: true }], "Publish again.");
    }).toThrow(
      /^The live app is not as it should be: \/a\.css answered HTTP 500 with 0 bytes, not 200\.$/,
    );
  });

  it("is content without one", () => {
    expect(() => {
      refuseDifferences([]);
    }).not.toThrow();
  });
});
