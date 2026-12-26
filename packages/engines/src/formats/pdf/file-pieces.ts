// The way by which pdf.js reads a file on this device: piece by piece, when it needs one. A book of 200 MB is never in memory as a whole.
import type { BookFile, Failure, Result } from "@app/core/contracts";
import { PDFDataRangeTransport } from "pdfjs-dist/legacy/build/pdf.mjs";

/**
 * The file of a PDF.
 *
 * @remarks
 * pdf.js waits for a piece without an end, and knows no answer for one that cannot be read. So a piece that did not come is
 * kept in mind. Every question that waits then gets the failure of the file, and the next question asks for the piece again:
 * when the folder of the file is back, the book goes on.
 */
export class FilePieces extends PDFDataRangeTransport {
  readonly #file: BookFile;
  /** Where the pieces begin that did not come, and where they end. */
  readonly #missing = new Map<number, number>();
  /** Those who wait for an answer and have to hear when none will come. */
  readonly #waiting = new Set<(failure: Failure) => void>();

  constructor(file: BookFile) {
    super(file.size, null);
    this.#file = file;
  }

  /** pdf.js calls it when it needs a piece. */
  override requestDataRange(begin: number, end: number): void {
    void this.#give(begin, end);
  }

  /** Asks pdf.js for something, and answers with the failure of the file when it cannot be read meanwhile. */
  async ask<Answer>(question: () => Promise<Answer>): Promise<Result<Answer>> {
    const { promise: unread, resolve } = Promise.withResolvers<Failure>();
    this.#waiting.add(resolve);
    try {
      const missing = [...this.#missing];
      this.#missing.clear();
      for (const [begin, end] of missing) void this.#give(begin, end);
      return await Promise.race([
        question().then((value) => ({ ok: true as const, value })),
        unread.then((error) => ({ ok: false as const, error })),
      ]);
    } finally {
      this.#waiting.delete(resolve);
    }
  }

  async #give(begin: number, end: number): Promise<void> {
    const piece = await this.#file.read(begin, Math.min(end, this.#file.size));
    if (piece.ok) {
      this.onDataRange(begin, piece.value);
      return;
    }
    this.#missing.set(begin, end);
    for (const tell of this.#waiting) tell(piece.error);
  }
}
