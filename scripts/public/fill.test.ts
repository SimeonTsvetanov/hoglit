import { describe, expect, it } from "vitest";
import { APP } from "../../app.config.ts";
import { fillWith } from "./fill.ts";

const fill = fillWith({ ...APP, name: "Made-up", minimumAge: 7 }, "en");

describe("fillWith", () => {
  it("puts each fact where its name stands, as often as it stands there", () => {
    expect(fill("{name}, {name}: from {minimumAge}. {comics}.")).toBe(
      "Made-up, Made-up: from 7. CBZ, CBR, CB7, CBT.",
    );
  });

  it.each(["{name is here", "name} is here", "{{name}}"])(
    "refuses the lone brace in %s",
    (text) => {
      expect(() => fill(text)).toThrow(`write a fact as {name}. The text: ${text}`);
    },
  );

  it("refuses an empty fact, which would leave a hole in the sentence", () => {
    const fillEmpty = fillWith({ ...APP, owner: { ...APP.owner, mailProvider: " " } }, "en");
    expect(() => fillEmpty("Cloudflare and {mailProvider}")).toThrow(
      "The fact {mailProvider} is empty in app.config.ts: write it there",
    );
  });

  it("refuses a fact it does not know, and says what to do", () => {
    expect(() => fill("From {price}")).toThrow(/asks for \{price\}.*write one of .*\bname, .*From/);
  });
});
