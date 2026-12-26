// Remembers that the open book was read to its end, until it is put back on the shelf: then the hedgehog holds it up (trophy.ts).

let isFinished = false;

/** A book was finished just now. */
export function noteFinished(): void {
  isFinished = true;
}

/** Tells whether that was so, and forgets it. Also asked when a book opens: one that was marked on the shelf has no such moment. */
export function takeFinished(): boolean {
  const was = isFinished;
  isFinished = false;
  return was;
}
