import { describe, expect, it } from "vitest";
import { findLock } from "./find-lock.ts";
import { readMarkup } from "./markup/read-markup.ts";

/** Writes `encryption.xml` with one encrypted file for each way that is named. */
const encryptedWith = (...ways: readonly string[]): string =>
  `<encryption>${ways
    .map(
      (way) =>
        `<enc:EncryptedData><enc:EncryptionMethod Algorithm="${way}"/>
         <enc:CipherData><enc:CipherReference URI="a.xhtml"/></enc:CipherData></enc:EncryptedData>`,
    )
    .join("")}</encryption>`;

const FONTS = ["http://www.idpf.org/2008/embedding", "http://ns.adobe.com/pdf/enc#RC"];
const AES = "http://www.w3.org/2001/04/xmlenc#aes128-cbc";

describe("findLock", () => {
  it("finds no lock where only fonts are scrambled, or nothing is", () => {
    expect(findLock(readMarkup(encryptedWith(...FONTS)))).toBeUndefined();
    expect(findLock(readMarkup(encryptedWith()))).toBeUndefined();
  });

  it("finds a lock behind the scrambled fonts, and names the file", () => {
    const lock = findLock(readMarkup(encryptedWith(...FONTS, AES)));
    expect(lock).toBe(`a.xhtml is encrypted with ${AES}.`);
  });

  it("asks for the way of the file itself, and not for that of a key inside it", () => {
    const key = `<KeyInfo><EncryptedKey><EncryptionMethod Algorithm="${AES}"/></EncryptedKey></KeyInfo>`;
    const font = encryptedWith("http://www.idpf.org/2008/embedding");
    expect(findLock(readMarkup(font.replace("<enc:EncryptionMethod", `${key}$&`)))).toBeUndefined();
  });

  it("reads a hundred entries inside each other, around a long row of others, in a moment", () => {
    const entry = `<EncryptedData><EncryptionMethod Algorithm="http://www.idpf.org/2008/embedding"/>`;
    const tree = readMarkup(entry.repeat(95) + "<b/>".repeat(900_000));
    const start = performance.now();
    expect(findLock(tree)).toBeUndefined();
    expect(performance.now() - start).toBeLessThan(5000);
  });

  it("takes a file whose encryption is not named for locked", () => {
    expect(findLock(readMarkup("<EncryptedData/>"))).toBe(
      "A file is encrypted with an unnamed method.",
    );
  });
});
