// What LibriVox tells of its recordings.
import { expect, it } from "vitest";
import { type Recording, readRecordings } from "./librivox.ts";

const recording = (more: Partial<Recording>): Recording => ({
  title: "The Sea (version 2)",
  language: "English",
  totaltimesecs: 3600,
  authors: [{ first_name: "Ada", last_name: "Lee", dod: "1900" }],
  translators: [],
  genres: [{ name: "Nautical & Marine Fiction" }],
  url_iarchive: "https://www.archive.org/details/sea_1234_librivox",
  ...more,
});

it("reads a recording, and how often its page was asked for", () => {
  expect(readRecordings([recording({})], new Map([["sea_1234_librivox", 9]]))).toEqual([
    {
      id: "sea_1234_librivox",
      language: "en",
      title: "The Sea",
      author: "Ada Lee",
      deaths: [1900],
      much: 60,
      shelves: ["Nautical & Marine Fiction"],
      downloads: 9,
    },
  ]);
});

it("takes no year from words that are none", () => {
  const translators = [{ first_name: "Jo", last_name: "Roe", dod: "fl.1899" }];
  expect(readRecordings([recording({ translators })], new Map())[0]?.deaths).toEqual([
    1900,
    undefined,
  ]);
});

it("leaves out a language without a list, and what has no page at archive.org", () => {
  const told = [recording({ language: "German" }), recording({ url_iarchive: "" })];
  expect(readRecordings(told, new Map())).toEqual([]);
});
