// The app does not carry app.config.ts, so its one mail address stands a second time: here the two are compared.
import { expect, it } from "vitest";
import { APP } from "../../app.config.ts";
import { REPORT_ADDRESS } from "../src/features/help/index.ts";

it("a letter about a problem goes to an address of the facts file", () => {
  expect(APP.mailboxes.map((mailbox) => `${mailbox}@${APP.domain}`)).toContain(REPORT_ADDRESS);
});
