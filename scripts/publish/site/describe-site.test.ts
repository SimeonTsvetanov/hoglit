import { expect, it } from "vitest";
import { describeApp } from "../target.ts";
import { describeSite } from "./describe-site.ts";

it("stands at the domain itself, under a Worker of its own", () => {
  const site = describeSite({ domain: "example.com" });
  expect(site.address).toBe("https://example.com/");
  expect(site.worker).not.toBe(describeApp().worker);
});
