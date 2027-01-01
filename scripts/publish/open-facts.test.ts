import { expect, it } from "vitest";
import { describeFile } from "./built-files.ts";
import { refuseOpenFacts } from "./open-facts.ts";
import { NEW } from "./test/publications.ts";

const page = (path: string, text: string) => describeFile(path, Buffer.from(`<p>${text}</p>`));

it("names every page that shows an open fact, each fact once, and what to do", () => {
  const files = [
    ...NEW,
    page("/privacy/index.html", "[NAME], [MAIL PROVIDER], [NAME]"),
    page("/privacy/bg/index.html", "[NAME]"),
  ];
  expect(() => {
    refuseOpenFacts(files);
  }).toThrow(
    "/privacy/index.html still shows [NAME] and [MAIL PROVIDER]; /privacy/bg/index.html still shows [NAME]. " +
      "Write the real facts into app.config.ts",
  );
});

it.each(["[ИМЕ]", "[Name]", "[E-MAIL]", "[MAIL PROVIDER, EU]"])(
  "takes anything in square brackets for one: %s",
  (fact) => {
    expect(() => {
      refuseOpenFacts([...NEW, page("/a/index.html", fact)]);
    }).toThrow(`/a/index.html still shows ${fact}. `);
  },
);

it("lets through a build without one, also when a script has such signs", () => {
  const script = describeFile("/assets/a.js", Buffer.from("/[A-Z]/.test(name[KEY])"));
  expect(() => {
    refuseOpenFacts([...NEW, script, page("/a/index.html", "Read (1), [1] and Note.")]);
  }).not.toThrow();
});

it("lets through a page that tells a list to programs, and still reads its words", () => {
  const data = '<script type="application/ld+json">{"a":[1]}</script>';
  expect(() => {
    refuseOpenFacts([page("/a/index.html", data)]);
  }).not.toThrow();
  expect(() => {
    refuseOpenFacts([page("/a/index.html", `${data}[NAME]${data}`)]);
  }).toThrow("/a/index.html still shows [NAME]. ");
});
