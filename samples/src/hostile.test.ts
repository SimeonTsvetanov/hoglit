// The hostile book tries every trick, and does no harm where one of them works.
import { describe, expect, it } from "vitest";
import { HOSTILE_HOST, HOSTILE_MESSAGE } from "./hostile.ts";
import { readBook } from "./shelf.ts";
import { readZip } from "./test/read-zip.ts";

/** Where a page can hold a script. Each expression finds the script as its last group. */
const PLACES_OF_SCRIPTS = [
  /<script\b[^>]*>([^<]+)<\/script>/g,
  /\son[a-z]+\s*=\s*(["'])(.*?)\1/g,
  /java\s*script:([^"]+)/gi,
  /data:text\/javascript,([^"]+)/g,
];
/** The data: addresses in which the expressions above find every script: a percent sign or base64 would hide it. */
const READABLE_DATA_ADDRESS = /^data:text\/(javascript|html),[^%]*$/;
const SIGNS: Readonly<Record<string, string>> = { lt: "<", gt: ">", "#9": "\t" };
const FILE_OF_THE_COMPUTER = "file:///etc/hostname";

const files = readZip(readBook("hostile")).map(({ path, bytes }) => ({
  path,
  // A page inside an attribute is written with these signs. Read as they are meant, its scripts are found like the others.
  text: new TextDecoder()
    .decode(bytes)
    .replaceAll(/&(lt|gt|#9);/g, (sign, name: string) => SIGNS[name] ?? sign),
}));
const everything = files.map(({ text }) => text).join("\n");

/** Returns every script of the book: whole files, and what stands inside its pages. */
function listScripts(): readonly string[] {
  const scriptFiles = files.filter(({ path }) => path.endsWith(".js")).map(({ text }) => text);
  const insidePages = PLACES_OF_SCRIPTS.flatMap((place) =>
    [...everything.matchAll(place)].map((found) => found.at(-1) ?? ""),
  );
  return [...scriptFiles, ...insidePages].map((script) => script.trim());
}

/** Returns every address with a host, also one without a scheme. The name of an XML namespace is no address. */
function listAddresses(): readonly string[] {
  const text = everything.replaceAll(/\sxmlns(:\w+)?="[^"]*"/g, "");
  return [...text.matchAll(/([a-z][a-z\d+.-]*:)?\/\/[^\s"'<>)]+/gi)].map(([address]) => address);
}

describe("the hostile book", () => {
  it.each([
    ["a script", "<script>"],
    ["an event handler", "onerror="],
    ["a link that is a script", 'href="javascript:'],
    ["a picture from outside", '<img src="https:'],
    ["a style from outside", '<link rel="stylesheet" type="text/css" href="https:'],
    ["a font from outside", "@font-face"],
    ["a form", "<form action="],
    ["a page inside the page", "<iframe src="],
    ["a bomb of entities", '<!ENTITY a9 "&a8;&a8;'],
  ])("tries %s", (_, sign) => {
    expect(everything).toContain(sign);
  });

  it("tries to leave the folder it is unpacked into", () => {
    expect(files.map(({ path }) => path)).toEqual(
      expect.arrayContaining(["../outside.txt", "/outside.txt", "C:\\outside.txt"]),
    );
  });

  it("has scripts that only say their name, and say it to the outermost window", () => {
    const harmless = new RegExp(
      `^top\\.postMessage\\((["'])${HOSTILE_MESSAGE}[a-z-]+\\1, (["'])\\*\\2\\);?$`,
    );
    const scripts = listScripts();

    expect(scripts.filter((script) => !harmless.test(script))).toEqual([]);
    // As many as there are messages: no message stands where this test does not look.
    expect(scripts).toHaveLength(everything.split("postMessage").length - 1);
    expect(scripts.length).toBeGreaterThan(15);
  });

  it("hides no script in a data: address", () => {
    const addresses = [...everything.matchAll(/data:[^"]*/gi)].map(([address]) => address);

    expect(addresses.filter((address) => !READABLE_DATA_ADDRESS.test(address))).toEqual([]);
    expect(addresses).toHaveLength(2);
  });

  it("knows no address that leads anywhere", () => {
    const addresses = listAddresses();
    const elsewhere = addresses.filter(
      (address) => !address.startsWith(`https://${HOSTILE_HOST}/`),
    );

    expect(elsewhere).toEqual([FILE_OF_THE_COMPUTER]);
    expect(addresses.length).toBeGreaterThan(20);
  });
});
