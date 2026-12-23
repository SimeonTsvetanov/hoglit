// GET /v1/profile/records/:kind/:id — one record of the reader who asks.
import * as z from "zod/mini";
import { findRecord } from "../profile/index.ts";
import { defineRoute } from "../route.ts";

const KIND_FORM =
  "kind is a name in camel case such as personalSwitch, with at most 64 letters and digits";
const ID_FORM = "id has 1 to 200 characters";

const parameters = z.object({
  kind: z.string().check(z.regex(/^[a-z][A-Za-z0-9]{0,63}$/, KIND_FORM)),
  id: z.string().check(z.minLength(1, ID_FORM), z.maxLength(200, ID_FORM)),
});

/**
 * Answers with the record as it was stored, byte for byte: the app may know fields the server does not.
 *
 * @remarks
 * A record of another reader and a record that does not exist get the same refusal, from the same query.
 */
export const profileRecordRoute = defineRoute({
  path: "/v1/profile/records/:kind/:id",
  parameters,
  answer: async ({ reader, parameters: key, database }) => {
    const record = await findRecord(database, reader, key);
    return record === undefined
      ? { ok: false, code: "RECORD_NOT_FOUND" }
      : { ok: true, json: record };
  },
});
