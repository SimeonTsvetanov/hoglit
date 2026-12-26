// Comics in a RAR and in a 7z. No program of ours can pack them, so they lie here as the programs "rar" 7.00 and "7z" 23.01 made them.
// Each holds "1.png", "2.png" and "2 The storm/10.png", of 60 by 180 points, and a "ComicInfo.xml" with the title "The lighthouse".
import type { Files } from "./files.ts";
import { crc32 } from "node:zlib";

const PACKED = {
  /** A RAR 5 whose files are packed one by one, as nearly all CBR files are. */
  plain:
    "UmFyIRoHAQDz4YLrCwEFBwAGAQGAgIAAQ80TWysCAwvNAATOAKSDAuHxceiAAwENQ29taWNJbmZvLnhtbAoDE7xOL2vY8SQAwNBKJVQ0L5Q6V2" +
    "g2gYTi8V4PPQeyJFmBFgR1v/nOChtO5h/4fqjx6rixfob598OZVFmQ6qlGHK2V/fELD4paxOpB6CNqZBmlH4Z5dIC3UulBMAIDC/sABPsApIMC" +
    "IZfPpYAAARIyIFRoZSBzdG9ybS8xMC5wbmcKAxO8Ti9r2PEkAIlQTkcNChoKAAAADUlIRFIAAAA8AAAAtAgDAAAA/8G/9QAAAAZQTFRFPG7IyD" +
    "w8gASzXAAAADBJREFUeJzty6EBAAAIA6D5/9PWdY3QSQAAAAAAeDIHsizLsizLsizLsizLsizLcllmehUZRlHXYAAAAABJRU5ErkJggug/Wooj" +
    "AgML+wAE+wCkgwIabrBKgAABBTIucG5nCgMTvE4va9jxJACJUE5HDQoaCgAAAA1JSERSAAAAPAAAALQIAwAAAP/Bv/UAAAAGUExURcg8PDxuyM" +
    "VAJ9cAAAAwSURBVHic7cuhAQAACAOg+f/T1nWN0EkAAAAAAHgyB7Isy7Isy7Isy7Isy7Isy3JZZnoVGUZR12AAAAAASUVORK5CYIIai5KjIwID" +
    "C/sABPsApIMCGm6wSoAAAQUxLnBuZwoDE7xOL2vY8SQAiVBORw0KGgoAAAANSUhEUgAAADwAAAC0CAMAAAD/wb/1AAAABlBMVEXIPDw8bsjFQC" +
    "fXAAAAMElEQVR4nO3LoQEAAAgDoPn/09Z1jdBJAAAAAAB4MgeyLMuyLMuyLMuyLMuyLMtyWWZ6FRlGUddgAAAAAElFTkSuQmCCHUpN9CMCAwsA" +
    "AQDtgwGAAAELMiBUaGUgc3Rvcm0KAxO8Ti9r2PEkAB13VlEDBQQA",
  /** A RAR 5 that is "solid": each file is packed with the help of those before it. */
  solid:
    "UmFyIRoHAQAJ78hvCwEFBwQGAQGAgIAAuEbArysCAwuHAQTOAKSDAuHxceiAHQENQ29taWNJbmZvLnhtbAoDE7xOL2vY8SQAxxmEJlVFMvZgNI" +
    "iiog2NC1NbSgo3eIP4j+PAqRSAiDRESRngjIEZAg1I1tDoNoXQLQrejQhAlKCDNFNjQ1SlfeRQWtrdE4ZmdzO5hnTNT9DpwOByn7Q32jAUFcAr" +
    "wVEVSwHCXTQLOSQjpivpLpKsYUASvRoLSwxQWLrCWux6gk0x4PZI6PjmKnsw0yMCAwvUAAT7AKSDAhpusErAHQEFMS5wbmcKAxO8Ti9r2PEkAE" +
    "dMUcptenDhRoRRRUMNQyyQQEjbBekm7v3dSA/NqnUWgDZRrhNkOEJlhMnHM5+jel4Oweujs7y5sZuISvBmZA1yW/p1raOKJFpWHD/OcNGuZqnn" +
    "5ACAyzwwAgMLjQAE+wCkgwIhl8+lwB0BEjIgVGhlIHN0b3JtLzEwLnBuZwoDE7xOL2vY8SQARRUK/dUihFsb7Zc72IAXAaojAgMLhgAE+wCkgw" +
    "IabrBKwB0BBTIucG5nCgMTvE4va9jxJABDGgP/P/A+LZcwIwIDCwABAO2DAcAAAQsyIFRoZSBzdG9ybQoDE7xOL2vY8SQAHXdWUQMFBAA=",
  /** A RAR 5 whose list of files asks for a password too. */
  locked:
    "UmFyIRoHAQBQXF7lIQQAAAEPUH/xfChioVFdHlcBc+fhDxMSsUa0vfo6fHZBDtsWpFpgOYsBxMDCe4rfq54IqPaFhrfiZmHWFPJFUxQ6L/u0iU" +
    "vl14Mra15d1h86bCc/0Zze50RNtsMmQ6xcCgtlBTVON7EcKnIIkYMJM8Ieq4KCRMfBD9+U+4xj5FkJaYTIs4Q/bkuLI/Gf3wGL0Zg9cBj7y34Z" +
    "ZX7h5GSRJm8Airk2j6O5qym7JrpgH1vU8xHZFhF2D3jKoWloz6zOicTUJsKoIPxodS2sEkI5XCf0rYxwfqgORXJRg/HkwlLrXoHnT2XZJQEkeq" +
    "v/p9D9/Ddp4mx3NRCrhOJxIIW7Zjljj2YE1NKYOl3E9jPoYqAzX7U28yE8pY9Zf5mBbopzC0ng10/IXwb0Kwl82JXZyRmiBI/65aMcpsrsXAjm" +
    "G4PG8YrXrzgdlNYt1AaVR6X+sU9045QpPy3jeHY6GnL6ek8f+rGtxOnQb+LHZbWOAZq53DfLOWu3UEoNRS7jsXwvmKUhWTtUue6e6qHT3A8uOK" +
    "SkTV7CDF4abPEMP3ztmlOHsulWkYS6bXQ4CfuqmOdYdP+X2bJxF42q9oWBfpXf3P9NW+SztfLrBLSyMb5HtRw1oD0qtV+WihRudaV3UrvzMryG" +
    "wlH+4t+N8G1LcvtPGP+GLJ5IlhX4lu4XNwwAkB0777bUL/cLaRm7OFgGEUQpirDUn0TYmbJG+uHcv3+uHxTaeciz8Sfgb0MJ5sMn57PQMHw+JW" +
    "P5kI1KtdvASR+j5Grz+PVzUHt6BVu6VvswIiK45e2zjBKX08jyKtQR32JrS7GRNUMTuO8bvTdOpsonOR/vJJOfXBDFKwlj/O6A2Eb0mwVJ281e" +
    "pOxuKvQ9sx7hduiTtDLyIQLhr/lpowCZ7ReyQS2gPL6yaaToltKf0QgkjePYRra1Buz+b0kfl2dTBeWQIrarlT1KzD2TUV6Hy+8czHtwfz4IKX" +
    "Jj/OuPSNDRSws6Kbnekib8FGOYUvNyDrgISIXtcFJwJLvnsn3w0nPfSnql9YHKk0vrleesaBKdR4GSO+uCgzC0NbTGz4904y+sbBeFF6pe9T1X" +
    "rEPlXbKEuNmnBxvzaUgOrsidqIlmPVwXHTq/2uH8Zn/vBqkABwzBtUjZmYCRHUIuvCX/Znzz7TD+6YepkY7l9Hlnm5wnBsw98M1osZ8Onkz/cU" +
    "OXgzDva0PC98liAckz0PpoQvH21jqhNHnifURZW5POy8mk+7ezSwBKzXWnESU6N7AqKrOmwbx7AdSFYcAvlc6BnvkpQNwS4su5P9t1xGmN9UZ3" +
    "XrfUDBsv2kGLDkBY5HAxHTRlzSbdO5ysr1kkrSc5GxLm1uo5VDbFe1kJEOlQUhErIMQKc3Fso0r2IK08CN16moM1IrjtxGxOiYB0sPMm5XjbOm" +
    "OEFftWGlGOPCOTnlH0gO6O2WTNAbytOkBSldJQxFD5lz1V4az4vLRkTZ4ZoU+UqdLAf3kn+JdOPgzpXGTYeE9TarcUxpVT1dFgv+0Po7eM/c+e" +
    "494MX0KUQpYj+jQXwkYNOzqCO+hT5fXVKnoYdsD00gl5X4ivODw8E0w/isaS3CkeiAtn2tO/0rGCKSU=",
  /** A RAR 5 whose files ask for a password. Its list can be read. */
  lockedPages:
    "UmFyIRoHAQDz4YLrCwEFBwAGAQGAgIAAQ6B5+lwCAzzQAATOAKSDAn5pNeyAAwENQ29taWNJbmZvLnhtbDABAAMP9lCz3hMrC4US2WCxx20bBd" +
    "ea+qF/G7JuFqhC3zt15NzuOKo9iCEhYU5leK0KAxO8Ti9r2PEkAIKnNyQUgTa5qgO5qpiVHprtF7QGs+QJuSvIJqvzTngw5GVHK/8kCeNmCmza" +
    "L0MzmYGqgbPztU80W8r/kiPAsVNDGaCCpzX+6eAHVxuEG9IHpGNXTmECAzygAQT7AKSDAlmdIp+AAwESMiBUaGUgc3Rvcm0vMTAucG5nMAEAAw" +
    "/2ULPeEysLhRLZYLHHbRsFjlVJL2mzPYI0YAsWqwSNB+44qj2IISFhTmV4rQoDE7xOL2vY8SQA1c4Bv+uqW4Hkrjzdb1UxoXmIweAfmSNBqcol" +
    "iiXPFcfgkydIB8vlD/LS6EbIy3w2Wr/Ol29vqHbazGXxYOzy3h3dXshXw3Xw97FX1r3a36Sb011i9NZ//KxcO56HbaIbXXimRm/T8bCrY4Kgus" +
    "xCrtorlL+vROR5m3NlXgrRkKShGEOQLnCRPX+UXRPLvNPvn4CidZRLGNKsNypJGIT71oMf/KJUAgM8oAEE+wCkgwJJWVr8gAMBBTIucG5nMAEA" +
    "Aw/2ULPeEysLhRLZYLHHbRsFVu/c8TAYYn9euW82XKbaFu44qj2IISFhTmV4rQoDE7xOL2vY8SQA30wmpLGWeQQZROvP3w3kEyxPrbuPdv8QNR" +
    "jl9WaXuW7S31/lZxfjP6O8EdioLJX6pNXOMaQZol6RMvSkqk0mwVX6u4AyOrYtvOQ3yyK5IQZzUoPTXiugE/CAWYx/l5+G6UGVPTxpG6TiLjBD" +
    "9mP3RrzMyJGmN2Mof+fl6bP7rTvW9g0vOjeEWHo2MqzZybWHMT//rrZ2uKRAJO3FV0uNh7aInDBUAgM8oAEE+wCkgwJJWVr8gAMBBTEucG5nMA" +
    "EAAw/2ULPeEysLhRLZYLHHbRsFmUCkN1ku+b+RNvJfrSoz/u44qj2IISFhTmV4rQoDE7xOL2vY8SQAWohHBbhcQkmQfnrWozsTbNs5yaWmgqcz" +
    "qkWQH1gFF+uMRLzgfF+h9xFrfieixzDtmnUVNhC7j4EL3e/1zzF8EdnCxL3VhGF+7l6baFz+ao+iQ/qDb8Gpa7OYxuzksnhOyCg5yj5XUvEHt0" +
    "FxocLSrJba37MrS6LTSfPuE4cSHf/GYRYxsie+pOGw6lAo9AnVwVNkODuROblkja4vJjfJuh1KTfQjAgMLAAEA7YMBgAABCzIgVGhlIHN0b3Jt" +
    "CgMTvE4va9jxJAAdd1ZRAwUEAA==",
  /** A RAR 5 with one text file, "note.txt". */
  noPage:
    "UmFyIRoHAQAzkrXlCgEFBgAFAQGAgABGfZBIJgIDC4UABIUApIMCFG/CKIAAAQhub3RlLnR4dAoDE7xOL2vUyd0Fbm90ZQodd1ZRAwUEAA==",
  /** A 7z, which is always solid. */
  seven:
    "N3q8ryccAAS5QarWXAEAAAAAAAAjAAAAAAAAANz0GCDgAb4AuV0ARJQFxHon9vfuiY5QkIizqtVQLslMStuzNmnYMmVKNsxkHcadNvmMgSxBdm" +
    "XyoAMIbGrJ9zBYM2cJULQG7+R63lIP2VTplzeCd4qphxvUBptwRAGpPc4jsWBrTiJqnV0zrkP7fRZ5ylR+H/9+HLh44N4v6Fpv9dcuVUZZRx+B" +
    "o+hq3x426dfuRZHYA7vbzteAGcuRfVzu5vI9Ke1tKX1ypoOh+dlhLD01t3PK9Ep5FZdTmK5yOXrpeQAAAACBMweuD9UxGC1XJNP+s3AYgUAeRt" +
    "3TpU6Ctci/eLemhDccDXemlVdzdRaLilLCGBqXQTLbeSxN2WxD0C/HtYW4QDS96jJF7Dcm2hwoFIlkISqnOHXAcrUMrkmzb2N7/E0vLrIV8yQh" +
    "ipP+i2KfEwFaK9I7TDXk58MTE0wa+kJgKPffL/JuIkoBzaNfd9iJFS+QOLui9WgAAAAXBoDBAQmAmwAHCwEAASMDAQEFXQAQAAAMgPoKAVc7i6" +
    "MAAA==",
  /** A 7z that asks for a password. */
  lockedSeven:
    "N3q8ryccAATDBF4MkAEAAAAAAAA/AAAAAAAAADynvrKKPolgwLZIhtx+/c/dUG2wSCF6JpkbTYdb509jSLLECqLWOqZb3uL5JMuSHhENLMlYu5" +
    "h2a0f17mjKdG9bWNaComCKPk7kodmqAMWPaEMhEdROFjDstP6s33LGDRhMx3ywdIG1q1HNvkF/RX2HTodAq70gHg03i+dWoGaqg3WC9sd/12j5" +
    "Pet8egjJvqLW3j3pxYqrsgGXWMS13CXwF5DOwbAoOxxYFjKr7aCsF843bDlBe8NC/HJ8y0MON1xL2N1TWoC+4v62ZGsEWXQd9pnV9DRnqtmRRO" +
    "e13HuLPWOYXxSqDVeANQLOQE9fRcm+EUauYCK7o5I4N5fe6sv+yh6260aX+/Rqh4j12mUw8boGLUSBk/5menGujEbRLind+s1wnf14x4TsMD77" +
    "wy/fhfQd1F4K6ntwrKgCxLH9tdH9loHCMcdNJ6oT6n+VZJGz6t1imX+WnH5YGnZGJTF16XOs+ddvKAIr8XSvB0ONhr2NpaUWbxWepn3BSh1SzO" +
    "FjXfZJ831bzHvMzKxiQsvChYW1FwaA0AEJgMAABwsBAAIkBvEHARJTD6BpJg/x/NJMo4z1JWnhTlgjAwEBBV0AEAAAAQAMgLeBGgoBSOqaMAAA",
} as const;

/** Returns one of the packed comics. What each is stands above. */
export function readPackedComic(name: keyof typeof PACKED): Uint8Array<ArrayBuffer> {
  return new Uint8Array(Buffer.from(PACKED[name], "base64"));
}

/** How the RAR of {@link packOldRar} says that a file leans on the one before it, and that it is only stored. */
const [SOLID, STORED] = [0x10, 0x30];

/**
 * Returns a RAR of the kind that programs wrote before 2013 (RAR 3 and 4), with the files as they are.
 *
 * @param isSolid - Marks each file but the first as packed with the help of the one before, which nothing free can unpack.
 */
export function packOldRar(files: Files, isSolid = false): Uint8Array<ArrayBuffer> {
  const blocks = [...files].map(([path, bytes], index) => {
    const name = Buffer.from(path);
    const facts = Buffer.alloc(25);
    facts.writeUInt32LE(bytes.length, 0);
    facts.writeUInt32LE(bytes.length, 4);
    facts.writeUInt8(3, 8); // made on Unix
    facts.writeUInt32LE(crc32(bytes), 9);
    facts.writeUInt8(29, 17); // to be unpacked by version 2.9
    facts.writeUInt8(isSolid && index > 0 ? STORED + 3 : STORED, 18);
    facts.writeUInt16LE(name.length, 19);
    facts.writeUInt32LE(0o100644, 21);
    const flags = 0x8000 + (isSolid && index > 0 ? SOLID : 0);
    return Buffer.concat([writeBlock(0x74, flags, Buffer.concat([facts, name])), bytes]);
  });
  const mark = Buffer.from("Rar!\x1a\x07\0", "latin1");
  const main = writeBlock(0x73, isSolid ? 8 : 0, Buffer.alloc(6));
  return new Uint8Array(Buffer.concat([mark, main, ...blocks, writeBlock(0x7b, 0x4000)]));
}

function writeBlock(kind: number, flags: number, body: Uint8Array = new Uint8Array()): Buffer {
  const head = Buffer.alloc(5);
  head.writeUInt8(kind, 0);
  head.writeUInt16LE(flags, 1);
  head.writeUInt16LE(7 + body.length, 3);
  const block = Buffer.concat([head, body]);
  const sum = Buffer.alloc(2);
  sum.writeUInt16LE(crc32(block) & 0xffff);
  return Buffer.concat([sum, block]);
}
