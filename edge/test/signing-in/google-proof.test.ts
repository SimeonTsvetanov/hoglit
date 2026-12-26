// Whose proof is believed. Each row changes one thing about a good proof, and that alone must be enough to refuse it.
import { sign } from "hono/jwt";
import { beforeAll, describe, expect, it } from "vitest";
import { googleAccountOf } from "../../src/signing-in/google-proof.ts";
import { CLIENT_ID, openTestGoogle, SECRET, type TestGoogle } from "../support/google.ts";

let google: TestGoogle;
beforeAll(async () => {
  google = await openTestGoogle();
});

const accountOf = (proof: string, secret = SECRET): Promise<string | undefined> =>
  googleAccountOf(
    { proof, secret },
    { clientId: CLIENT_ID, keysOfGoogle: () => Promise.resolve(google.keys) },
  );

describe("a proof that Google made for this app", () => {
  it("names the account", async () => {
    expect(await accountOf(await google.prove())).toBe("42");
  });

  it.each([
    { what: "Google's name without https", changes: { iss: "accounts.google.com" } },
    { what: "a time a little ahead of our clock", changes: { iat: Date.now() / 1000 + 5 } },
    { what: "a name and an email, which are not read", changes: { name: "Ana", email: "a@b.c" } },
  ])("may have $what", async ({ changes }) => {
    expect(await accountOf(await google.prove(changes))).toBe("42");
  });
});

describe("a proof that is not believed", () => {
  const past = Math.floor(Date.now() / 1000) - 1;

  it.each([
    { what: "from somebody else", changes: { iss: "https://accounts.example.com" } },
    {
      what: "from a name that only ends right",
      changes: { iss: "https://evil-accounts.google.com" },
    },
    { what: "from nobody", changes: { iss: undefined } },
    { what: "for another app", changes: { aud: "2-other.apps.googleusercontent.com" } },
    { what: "for no app", changes: { aud: undefined } },
    { what: "too old", changes: { exp: past } },
    { what: "without an end", changes: { exp: undefined } },
    { what: "for nobody", changes: { sub: undefined } },
    { what: "for an empty number", changes: { sub: "" } },
    { what: "that no app asked for", changes: { nonce: undefined } },
    { what: "that another app asked for", changes: { nonce: "another" } },
    { what: "with the secret itself in it", changes: { nonce: SECRET } },
  ])("is one $what", async ({ changes }) => {
    expect(await accountOf(await google.prove(changes))).toBeUndefined();
  });

  it("is one sent without its secret, as somebody has who only found it", async () => {
    expect(await accountOf(await google.prove(), "t".repeat(43))).toBeUndefined();
  });

  it("is one signed with another key, also when it names ours", async () => {
    const other = await openTestGoogle("key-1");
    expect(await accountOf(await other.prove())).toBeUndefined();
  });

  it("is one signed with a key Google does not give out", async () => {
    const other = await openTestGoogle("key-2");
    expect(await accountOf(await other.prove())).toBeUndefined();
  });

  it("is one that was changed after it was signed", async () => {
    const [header, , signature] = (await google.prove()).split(".");
    const [, payload] = (await google.prove({ sub: "43" })).split(".");
    expect(await accountOf([header, payload, signature].join("."))).toBeUndefined();
  });

  it("is one signed with a word that everybody knows, the known trick with public keys", async () => {
    const claims = { iss: "https://accounts.google.com", aud: CLIENT_ID, sub: "42" };
    expect(await accountOf(await sign(claims, "public", "HS256"))).toBeUndefined();
  });

  it("is one without a signature", async () => {
    const [, payload] = (await google.prove()).split(".");
    const header = btoa('{"alg":"none","typ":"JWT","kid":"key-1"}').replaceAll("=", "");
    expect(await accountOf(`${header}.${payload ?? ""}.`)).toBeUndefined();
  });

  it.each(["", "a", "a.b.c", "....", "{}"])("is the text %j", async (text) => {
    expect(await accountOf(text)).toBeUndefined();
  });
});

it("neither believes nor refuses while Google's keys cannot be had", async () => {
  const keysOfGoogle = (): Promise<never> => Promise.reject(new Error("no keys"));
  await expect(
    googleAccountOf(
      { proof: await google.prove(), secret: SECRET },
      { clientId: CLIENT_ID, keysOfGoogle },
    ),
  ).rejects.toThrow("no keys");
});
