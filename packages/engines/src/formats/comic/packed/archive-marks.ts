// What the bytes of an archive say that the unpacker does not: whether its files lean on each other, and whether its end is there.
import { type Bytes, charactersOf } from "@app/core/contracts";

const SEVEN_ZIP = 0x37;
/** The mark of a RAR 5, eight bytes, and the check sum of its first block. */
const FIRST_BLOCK = 12;
/** The last block of a RAR 5. It is the same in all of them, but for one that goes on in another file. */
const LAST_BLOCK = "\x1d\x77\x56\x51\x03\x05\x04\0";

const HAS_EXTRA = 1;
const IS_SOLID = 4;

/**
 * Says by the first bytes whether the files lean on each other. Then the tenth can only be unpacked after the nine before it. A 7z may be packed either way, and is taken for solid: that is
 * never wrong, only slower.
 */
export function isSolid(bytes: Bytes): boolean {
  if (bytes[0] === SEVEN_ZIP) return true;
  if (bytes[6] !== 1) return false; // an old RAR: the unpacker says itself that it knows no solid one
  let at = FIRST_BLOCK;
  // A number in a RAR 5 has seven bits in each byte, the lowest first. The highest bit says that another byte follows.
  const readNumber = (): number => {
    let [number, unit] = [0, 1];
    for (; at < bytes.length; unit *= 128) {
      const byte = bytes[at] ?? 0;
      at += 1;
      number += (byte % 128) * unit;
      if (byte < 128) break;
    }
    return number;
  };
  readNumber(); // the size of the block
  readNumber(); // its kind
  if ((readNumber() & HAS_EXTRA) !== 0) readNumber();
  return (readNumber() & IS_SOLID) !== 0;
}

/**
 * Says whether the end of a RAR 5 is missing, by the last bytes. An
 * old RAR often has no such block, and a 7z does not open without its end.
 */
export function isCutOff(firstBytes: Bytes, lastBytes: Bytes): boolean {
  return (
    firstBytes[0] !== SEVEN_ZIP &&
    firstBytes[6] === 1 &&
    !charactersOf(lastBytes).includes(LAST_BLOCK)
  );
}
