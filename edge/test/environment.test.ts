// The list of origins: exact origins or no server.
import { describe, expect, it } from "vitest";
import { allowedOrigins } from "../src/environment.ts";

describe("allowedOrigins", () => {
  it.each([
    { text: "https://app.hoglit.com", origins: ["https://app.hoglit.com"] },
    {
      text: "http://localhost:5173 http://127.0.0.1:4173",
      origins: ["http://localhost:5173", "http://127.0.0.1:4173"],
    },
  ])("reads $text", ({ text, origins }) => {
    expect(allowedOrigins(text)).toEqual(origins);
  });

  it.each([
    "",
    "*",
    "null",
    "app.hoglit.com",
    "https://app.hoglit.com/",
    "https://*.hoglit.com",
    "http://app.hoglit.com",
    "http://localhost.example.com",
    "http://evil-localhost",
    "ftp://localhost",
    "https://app.hoglit.com,https://hoglit.com",
    "https://app.hoglit.com  https://hoglit.com",
  ])("refuses %j and says what to write", (text) => {
    expect(() => allowedOrigins(text)).toThrow("Write exact origins");
  });

  it("refuses a missing list", () => {
    expect(() => allowedOrigins(undefined)).toThrow("ALLOWED_ORIGINS is undefined");
  });
});
