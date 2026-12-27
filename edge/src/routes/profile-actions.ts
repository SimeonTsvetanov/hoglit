// What a signed-in reader's app asks about the profile: to catch up, to have everything, and to have it gone.
import { RECORDS_IN_REQUEST } from "@app/core/sync";
import * as z from "zod/mini";
import { defineReaderAction, type ServerAction } from "../action.ts";
import { deleteProfile, exchange, readPart } from "../profile/index.ts";

const COUNT = "is a whole number from 0";
const count = z.int(COUNT).check(z.gte(0, COUNT));

const sentRecord = z.object({
  kind: z.string().check(z.maxLength(64, "kind has at most 64 letters")),
  id: z.string().check(z.minLength(1, "id is not empty"), z.maxLength(200, "id has at most 200")),
  record: z.unknown(),
});

const MOST = `records has at most ${String(RECORDS_IN_REQUEST)}`;
const sentRecords = z
  .array(sentRecord, "records is a list")
  .check(z.maxLength(RECORDS_IN_REQUEST, MOST));

/** Makes `POST /v1/profile/exchange`. `now` gives the time in milliseconds. */
export function createExchangeAction(now: () => number): ServerAction {
  return defineReaderAction({
    path: "/v1/profile/exchange",
    body: z.object({ since: count, records: sentRecords }),
    answer: async ({ reader, body, environment: { DATABASE: database } }) => {
      const exchanged = await exchange(body, { reader, database, now: now() });
      return typeof exchanged === "string"
        ? { ok: false, code: exchanged }
        : { ok: true, json: JSON.stringify(exchanged) };
    },
  });
}

/** `POST /v1/profile/read`: everything we hold about the reader, part by part, for "My data". */
export const readProfileAction = defineReaderAction({
  path: "/v1/profile/read",
  body: z.object({ from: count }),
  answer: async ({ reader, body: { from }, environment: { DATABASE: database } }) => ({
    ok: true,
    json: JSON.stringify(await readPart(database, reader, from)),
  }),
});

/** Makes `POST /v1/profile/delete`: deletes all of it and signs every phone out. The word keeps a slip from doing it. */
export function createDeleteAction(now: () => number): ServerAction {
  return defineReaderAction({
    path: "/v1/profile/delete",
    body: z.object({ confirm: z.literal("delete my profile", 'confirm is "delete my profile"') }),
    answer: async ({ reader, environment: { DATABASE: database } }) => {
      await deleteProfile(database, reader, now());
      return { ok: true, json: "{}" };
    },
  });
}
