import { expect, it } from "vitest";
import { describePlan } from "./plan.ts";
import { makeBuild } from "./test/made-up-build.ts";
import { MADE_UP_TARGET } from "./test/made-up-target.ts";

it("the plan names every file with its hash, and the headers", () => {
  const files = makeBuild("1");
  const plan = describePlan(files, MADE_UP_TARGET);
  expect(plan).toContain("Worker hoglit-app (2026-12-17) at https://app.example.com/\n6 files, ");
  for (const { path, hash } of files) expect(plan).toMatch(new RegExp(`^${hash} .*${path} `, "m"));
  expect(plan).toContain("\n/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n");
});
