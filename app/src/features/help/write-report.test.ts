import { expect, it } from "vitest";
import { letterTo, writeReport } from "./write-report.ts";

it("leaves room for what happened, and keeps every sign of the text in the address", () => {
  const text = writeReport({ happened: "Какво?", facts: ["Version: a&b", "Browser: x #1 100%"] });
  expect(text).toBe("Какво?\n\n\nVersion: a&b\nBrowser: x #1 100%");
  const address = new URL(letterTo("A & B", text));
  expect(address.protocol + address.pathname).toBe("mailto:hello@hoglit.com");
  expect(address.searchParams.get("subject")).toBe("A & B");
  expect(address.searchParams.get("body")).toBe(text.replaceAll("\n", "\r\n"));
});
