// Both ways to publish the server, on a Cloudflare of our own, with the real server behind the live address.
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { MADE_UP_SETTINGS } from "../test/fake-api.ts";
import { carryOutServer } from "./carry-out.ts";
import { readConfiguration } from "./configuration.ts";
import { readMigrations } from "./database.ts";
import { createServerAccount, type FakeServerAccount } from "./test/fake-server-account.ts";

const EDGE = fileURLToPath(new URL("../../../edge/", import.meta.url));
const MIGRATIONS = readMigrations(`${EDGE}migrations`);

/** Runs the command and returns what a person would see. */
async function run(
  options: string,
  { fetch, clock }: Pick<FakeServerAccount, "fetch" | "clock">,
  migrations = MIGRATIONS,
): Promise<string> {
  let seen = "";
  try {
    await carryOutServer(options, {
      environment: {
        CLOUDFLARE_API_TOKEN: MADE_UP_SETTINGS.apiToken,
        CLOUDFLARE_ACCOUNT_ID: MADE_UP_SETTINGS.accountId,
      },
      bundle: () => Promise.resolve("export default {};"),
      configuration: readConfiguration(EDGE),
      migrations,
      fetch,
      clock,
      print: (text) => {
        seen += text;
      },
    });
  } catch (error) {
    seen += error instanceof Error ? error.message : String(error);
  }
  return seen;
}

describe("--set-up", () => {
  it("creates the database in the European Union, applies every migration and opens the address", async () => {
    const cloudflare = await createServerAccount();
    expect(await run("--set-up", cloudflare)).toContain("https://api.hoglit.com leads to it");
    const { database, migrations, bindings, domain } = cloudflare.account;
    expect(database).toMatchObject({ name: "app-profile", jurisdiction: "eu" });
    expect(migrations).toEqual(MIGRATIONS.map(({ name }) => name));
    expect(bindings).toContainEqual({
      type: "d1",
      name: "DATABASE",
      database_id: "made-up-database",
    });
    expect(domain).toEqual({ hostname: "api.hoglit.com", service: "hoglit-server" });
  });

  it("changes nothing that is there already, and applies only what is new", async () => {
    const cloudflare = await createServerAccount();
    await run("--set-up", cloudflare, MIGRATIONS.slice(0, -1));
    const seen = await run("--set-up", cloudflare);
    expect(seen).toContain(`applied ${MIGRATIONS.at(-1)?.name ?? ""}\n`);
    expect(await run("--set-up", cloudflare)).toContain("the database has every migration");
    expect(cloudflare.changes.filter((step) => step === "POST /d1/database")).toHaveLength(1);
  });

  it("refuses a database that is not bound to the European Union", async () => {
    const cloudflare = await createServerAccount();
    cloudflare.account.database = { uuid: "old", name: "app-profile", jurisdiction: null };
    expect(await run("--set-up", cloudflare)).toContain("not bound to the European Union");
    expect(cloudflare.changes).toEqual([]);
  });
});

describe("a publication", () => {
  it("is refused before the server is set up, and when the database lacks a migration", async () => {
    const cloudflare = await createServerAccount();
    expect(await run("", cloudflare)).toContain("There is no server yet");
    await run("--set-up", cloudflare, MIGRATIONS.slice(0, -1));
    const before = cloudflare.changes.length;
    expect(await run("", cloudflare)).toContain("The database lacks a migration");
    expect(cloudflare.changes).toHaveLength(before);
  });

  it("keeps the database and proves the server, and says that the secret is missing until it is there", async () => {
    const cloudflare = await createServerAccount();
    await run("--set-up", cloudflare);
    const seen = await run("", cloudflare);
    expect(seen).toContain("https://api.hoglit.com answers as it should");
    expect(seen).toContain("the secret ACCOUNT_KEY is missing");
    expect(cloudflare.account.bindings).toContainEqual(
      expect.objectContaining({ type: "d1", database_id: "made-up-database" }),
    );
    cloudflare.account.secrets = ["ACCOUNT_KEY"];
    expect(await run("", cloudflare)).not.toContain("ACCOUNT_KEY");
  });

  it("puts the version from before back when the new one does not answer", async () => {
    const cloudflare = await createServerAccount();
    await run("--set-up", cloudflare);
    cloudflare.account.isNextBroken = true;
    const seen = await run("", cloudflare);
    expect(seen).toContain("GET https://api.hoglit.com/ answered HTTP 500");
    expect(seen).toContain("The version from before was put back");
    expect(await run("--check", cloudflare)).toContain("answers as it should");
  });
});

describe("the other options", () => {
  it("ask nobody on a dry run", async () => {
    const cloudflare = await createServerAccount();
    const seen = await run("--dry-run", {
      ...cloudflare,
      fetch: () => Promise.reject(new Error("asked")),
    });
    expect(seen).toContain("Worker hoglit-server at https://api.hoglit.com");
    expect(seen).not.toContain("asked");
  });

  it("end with a sentence when the option is not known", async () => {
    expect(await run("--chek", await createServerAccount())).toContain('does not know "--chek"');
  });
});
