import { describe, expect, it } from "vitest";
import { writeHeadersText } from "@app/app/server-headers";
import { connectToCloudflare, type Fetch } from "./ask-cloudflare.ts";
import { describeFile } from "./built-files.ts";
import { publishVersion, uploadGroup } from "./cloudflare.ts";
import { MADE_UP_SETTINGS } from "./test/fake-api.ts";
import { MADE_UP_TARGET } from "./test/made-up-target.ts";

/** Runs a call and returns the form it sent. */
async function formOf(
  call: (ask: ReturnType<typeof connectToCloudflare>) => Promise<unknown>,
): Promise<FormData> {
  let form: unknown;
  const fetch: Fetch = (_input, init) => {
    form = init?.body;
    return Promise.resolve(Response.json({ success: true, result: {} }));
  };
  await call(connectToCloudflare(MADE_UP_SETTINGS, fetch));
  if (form instanceof FormData) return form;
  throw new Error("No form was sent.");
}

describe("uploadGroup", () => {
  it("sends each file under its hash, as Base64, with the type it will be served as", async () => {
    const page = describeFile("/index.html", Buffer.from("таралеж"));
    const form = await formOf((ask) => uploadGroup(ask, "eyJupload", [page]));
    const part = form.get(page.hash);
    if (!(part instanceof File)) throw new Error("The file is missing.");
    expect(part.type).toBe("text/html; charset=utf-8");
    expect(Buffer.from(await part.text(), "base64").toString()).toBe("таралеж");
  });
});

describe("publishVersion", () => {
  it("sends only metadata: files without any code, and our headers", async () => {
    const form = await formOf((ask) => publishVersion(ask, "eyJcompletion", MADE_UP_TARGET));
    expect([...form.keys()]).toEqual(["metadata"]);
    expect(JSON.parse(form.get("metadata") as string)).toEqual({
      compatibility_date: "2026-12-17",
      assets: {
        jwt: "eyJcompletion",
        config: {
          html_handling: "auto-trailing-slash",
          not_found_handling: "404-page",
          _headers: writeHeadersText(),
        },
      },
    });
  });
});
