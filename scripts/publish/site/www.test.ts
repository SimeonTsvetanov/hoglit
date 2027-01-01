// The address with `www`: its program is run here for real, and Cloudflare is made up.
import { describe, expect, it } from "vitest";
import { connectToCloudflare, type Fetch } from "../ask-cloudflare.ts";
import { MADE_UP_SETTINGS } from "../test/fake-api.ts";
import { settleWww, writeWwwModule, type WwwPublication } from "./www.ts";

const SITE = "https://example.com/";

/** What the program answers to an address. */
async function runModule(address: string): Promise<Response> {
  const source = Buffer.from(writeWwwModule(SITE)).toString("base64");
  const module = (await import(`data:text/javascript;base64,${source}`)) as {
    default: { fetch: (request: Request) => Response };
  }; // because the program is a text until now
  return module.default.fetch(new Request(address));
}

/** A Cloudflare on which the address answers as soon as it is attached, unless it stays dead. */
function createWorld({ attached = false, staysDead = false, owner = "" } = {}): WwwPublication & {
  readonly steps: string[];
  readonly lines: string[];
} {
  const steps: string[] = [];
  const lines: string[] = [];
  let [isAttached, now] = [attached, 0];
  const fetch: Fetch = async (input, init) => {
    const request = new Request(input, init);
    const { hostname, pathname } = new URL(request.url);
    if (hostname !== "api.cloudflare.com") {
      if (!isAttached || staysDead) throw new TypeError("fetch failed");
      return runModule(request.url);
    }
    steps.push(`${request.method} ${pathname.replace(/^.*\/workers/, "")}`);
    if (request.method === "PUT" && pathname.endsWith("/domains")) isAttached = true;
    const isQuestion = request.method === "GET";
    const domains = owner === "" ? [] : [{ hostname: "www.example.com", service: owner }];
    return Response.json({ success: true, errors: [], result: isQuestion ? domains : {} });
  };
  return {
    ask: connectToCloudflare(MADE_UP_SETTINGS, fetch),
    fetch,
    clock: {
      now: () => now,
      wait: (milliseconds) => {
        now += milliseconds;
        return Promise.resolve();
      },
    },
    siteAddress: SITE,
    say: (line) => {
      lines.push(line);
    },
    steps,
    lines,
  };
}

describe("the program", () => {
  it("leads every address to the same one without www, for good", async () => {
    const answer = await runModule("http://www.example.com/bg/help/?a=1&b=%D0%B1");
    expect(answer.status).toBe(301);
    expect(answer.headers.get("Location")).toBe("https://example.com/bg/help/?a=1&b=%D0%B1");
  });

  it("never leads to another host, whatever the path looks like", async () => {
    const answer = await runModule("https://www.example.com//evil.example/");
    expect(new URL(answer.headers.get("Location") ?? "").hostname).toBe("example.com");
  });
});

describe("settleWww", () => {
  it("publishes the program, closes its other address and attaches it", async () => {
    const world = createWorld();
    await settleWww(world);
    expect(world.steps).toEqual([
      "PUT /scripts/hoglit-www",
      "POST /scripts/hoglit-www/subdomain",
      "GET /domains",
      "PUT /domains",
    ]);
    expect(world.lines).toEqual(["https://www.example.com leads to https://example.com/"]);
  });

  it("sends nothing when the address leads there already", async () => {
    const world = createWorld({ attached: true });
    await settleWww(world);
    expect(world.steps).toEqual([]);
  });

  it("does not take the address away from another Worker", async () => {
    await expect(settleWww(createWorld({ owner: "shop" }))).rejects.toThrow(
      "www.example.com leads to the Worker shop, not to hoglit-www",
    );
  });

  it("says that the website is live when only this address does not answer", async () => {
    await expect(settleWww(createWorld({ staysDead: true }))).rejects.toThrow(
      "did not answer: fetch failed. The website itself is live.",
    );
  });
});
