// The body for browsers keeps the promises of the kit, over a Google that is made up.
import { describe, expect, it, vi } from "vitest";
import { ANSWER_KEY } from "./answer-key.ts";
import { keepAnswer } from "./keep-answer.ts";
import { createLateIdentity } from "./late.ts";
import type { IdentityPort } from "./port.ts";
import { IDENTITY_KIT, type IdentityBench, MADE_UP_PROOF, type MadeUpReader } from "./test/kit.ts";
import { createWebIdentity } from "./web.ts";

const APP = {
  clientId: "123.apps.example.com",
  returnAddress: "https://app.example.com/signed-in",
};
const HOME = "/#sheet.profile";

function createStore() {
  const cells = new Map<string, string>();
  return {
    cells,
    getItem: (key: string) => cells.get(key) ?? null,
    setItem: (key: string, text: string) => void cells.set(key, text),
    removeItem: (key: string) => void cells.delete(key),
  };
}

function createBench() {
  const kept = createStore();
  const asked: URL[] = [];
  let showAgain: (() => void) | undefined;
  let leave: (() => void) | undefined;
  const body = createWebIdentity(APP, {
    kept,
    goTo: (address) => {
      asked.push(new URL(address));
      leave?.();
    },
    onceShownAgain: (call) => {
      showAgain = call;
    },
  });
  const signIn = async (reader: MadeUpReader): ReturnType<IdentityPort["ask"]> => {
    const hasLeft = new Promise<void>((resolve) => {
      leave = resolve;
    });
    const waiting = body.ask();
    await hasLeft;
    if (reader === "thinks better of it") {
      await Promise.resolve();
      showAgain?.();
      return waiting;
    }
    const state = asked.at(-1)?.searchParams.get("state") ?? "";
    const answer = reader === "chooses" ? `id_token=${MADE_UP_PROOF}` : "error=server_error";
    comeBack(`#state=${state}&${answer}&authuser=0`);
    return (await body.takeAnswer()) ?? { ok: true, value: undefined };
  };
  const comeBack = (hash: string): string[] => {
    const opened: string[] = [];
    const location = {
      hash,
      replace: (address: string | URL) => void opened.push(String(address)),
    };
    keepAnswer({ location, sessionStorage: kept }, HOME);
    return opened;
  };
  const bench: IdentityBench = {
    body,
    signIn,
    nonces: () => asked.map(({ searchParams }) => searchParams.get("nonce") ?? ""),
  };
  return { ...bench, kept, asked, comeBack };
}

describe("the body for browsers", () => {
  it.each(IDENTITY_KIT)("$promise", ({ run }) => run(createBench()));

  it("asks Google for the number of the account and for nothing else", async () => {
    const { signIn, asked } = createBench();
    await signIn("chooses");
    const { origin, pathname, searchParams } = asked[0] ?? new URL("about:blank");
    expect(origin + pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
    expect(Object.fromEntries(searchParams)).toEqual({
      client_id: APP.clientId,
      redirect_uri: APP.returnAddress,
      response_type: "id_token",
      scope: "openid",
      prompt: "select_account",
      state: expect.any(String) as string,
      nonce: expect.any(String) as string,
    });
  });

  it("ends without a word when the reader comes back with Back", async () => {
    const { signIn } = createBench();
    expect(await signIn("thinks better of it")).toEqual({ ok: true, value: undefined });
  });

  it("refuses an answer that this window has not asked for, and keeps none of it", async () => {
    const { body, comeBack, kept } = createBench();
    comeBack(`#state=foreign&id_token=${MADE_UP_PROOF}`);
    expect(await body.takeAnswer()).toMatchObject({ error: { code: "SIGN_IN_FAILED" } });
    expect(kept.cells.size).toBe(0);
  });

  it("ends without a word when the reader says no at Google", async () => {
    const { body, asked, comeBack } = createBench();
    void body.ask();
    await vi.waitUntil(() => asked.length === 1);
    comeBack(`#state=${asked[0]?.searchParams.get("state") ?? ""}&error=access_denied`);
    expect(await body.takeAnswer()).toBeUndefined();
  });

  it("gives an answer once", async () => {
    const { signIn, body } = createBench();
    await signIn("chooses");
    expect(await body.takeAnswer()).toBeUndefined();
  });

  it("says so when the browser keeps nothing for the window", async () => {
    const { kept } = createBench();
    const full = {
      ...kept,
      setItem: () => {
        throw new DOMException("full", "QuotaExceededError");
      },
    };
    const stay = { kept: full, goTo: () => undefined, onceShownAgain: () => undefined };
    expect(await createWebIdentity(APP, stay).ask()).toMatchObject({
      error: { code: "SIGN_IN_FAILED" },
    });
  });
});

describe("the page that Google sends the reader back to", () => {
  it("puts the answer away and opens the app in its place", () => {
    const { comeBack, kept } = createBench();
    expect(comeBack("#state=1&id_token=2")).toEqual([HOME]);
    expect(kept.cells.get(ANSWER_KEY)).toBe("state=1&id_token=2");
  });

  it("only opens the app when somebody has typed its address", () => {
    const { comeBack, kept } = createBench();
    expect(comeBack("")).toEqual([HOME]);
    expect(kept.cells.size).toBe(0);
  });
});

describe("a body that is loaded late", () => {
  it("answers as the one that it loads, and fails as a sign-in when that does not come", async () => {
    const { body } = createBench();
    let isOffline = true;
    const late = createLateIdentity(
      () => (isOffline ? Promise.reject(new Error("offline")) : Promise.resolve(body)),
      () => true,
    );
    expect(await late.ask()).toMatchObject({ error: { code: "SIGN_IN_FAILED" } });
    isOffline = false;
    expect(await late.takeAnswer()).toBeUndefined();
  });

  it("is not loaded to look for an answer when none waits", async () => {
    const load = vi.fn(() => Promise.reject<IdentityPort>(new Error("offline")));
    expect(await createLateIdentity(load, () => false).takeAnswer()).toBeUndefined();
    expect(load).not.toHaveBeenCalled();
  });
});
