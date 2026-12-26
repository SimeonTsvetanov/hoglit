// What wrangler.jsonc and .dev.vars.example promise.
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { describe, expect, it } from "vitest";
import { allowedOrigins } from "../src/environment.ts";
import { RATE_PERIOD_SECONDS } from "../src/limits.ts";
import worker from "../src/worker.ts";
import { WRANGLER_CONFIG } from "./support/wrangler-config.ts";

describe("wrangler.jsonc", () => {
  it("starts the shipped Worker", async () => {
    const main = new URL(`../${WRANGLER_CONFIG.main}`, import.meta.url);
    expect(await import(main.href)).toMatchObject({ default: worker });
  });

  it("lets only the pages of the app read answers", () => {
    expect(allowedOrigins(WRANGLER_CONFIG.vars.ALLOWED_ORIGINS)).toEqual([
      "https://app.hoglit.com",
      "https://localhost", // the pages of the Android app
    ]);
  });

  it("names the bindings that the server reads", () => {
    expect(WRANGLER_CONFIG.d1_databases[0].binding).toBe("DATABASE");
    expect(WRANGLER_CONFIG.ratelimits[0].name).toBe("RATE_LIMITER");
  });

  it("counts requests over the period that Retry-After names", () => {
    expect(WRANGLER_CONFIG.ratelimits[0].simple.period).toBe(RATE_PERIOD_SECONDS);
  });

  it("creates the database in the European Union", () => {
    expect(WRANGLER_CONFIG.d1_databases[0].jurisdiction).toBe("eu");
  });

  it("is closed to the internet and keeps no log", () => {
    expect(WRANGLER_CONFIG).toMatchObject({
      workers_dev: false,
      preview_urls: false,
      observability: { enabled: false },
    });
  });

  it("names no account, no database that exists and not the brand", () => {
    expect(WRANGLER_CONFIG).not.toHaveProperty("account_id");
    expect(WRANGLER_CONFIG.d1_databases[0]).not.toHaveProperty("database_id");
    expect(WRANGLER_CONFIG.name).not.toMatch(/hoglit/i);
  });
});

describe(".dev.vars.example", () => {
  it("lets only pages of this computer read answers", () => {
    const text = readFileSync(new URL("../.dev.vars.example", import.meta.url), "utf8");
    const origins = allowedOrigins(parseEnv(text)["ALLOWED_ORIGINS"]);
    expect(origins.map((origin) => new URL(origin).hostname)).toEqual(["localhost", "localhost"]);
  });
});
