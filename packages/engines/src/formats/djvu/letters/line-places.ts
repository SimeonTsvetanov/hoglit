// Where the letters stand. A letter is measured from the one before it on its line, or, when it begins a line, from the first letter of
// the line above. Columns and rows are counted from 1, and rows from below.

/** How far a letter stands from the one that it is measured from. */
export interface Distance {
  readonly beginsLine: boolean;
  readonly across: number;
  readonly up: number;
}

/** Keeps the line that is being written. */
export class LinePlaces {
  /** The left and the lower edge of the first letter of the line. */
  #first: readonly [left: number, bottom: number];
  /** The right edge of the last letter. */
  #right = 0;
  /** The lower edges of the last three letters, the newest last. Theirs in the middle is the line on which the next one stands. */
  #bottoms: readonly [number, number, number];

  /** Before the first letter the line is at the top of the page. */
  constructor(height: number) {
    this.#first = [0, height];
    this.#bottoms = [height, height, height];
  }

  /** Returns where a letter of this size stands, and goes on behind it. */
  place(
    { beginsLine, across, up }: Distance,
    { width, height }: { readonly width: number; readonly height: number },
  ): { readonly left: number; readonly bottom: number } {
    if (beginsLine) {
      const [firstLeft, firstBottom] = this.#first;
      const left = firstLeft + across;
      const bottom = firstBottom + up - height + 1;
      this.#first = [left, bottom];
      this.#bottoms = [bottom, bottom, bottom];
      this.#right = left + width - 1;
      return { left, bottom };
    }
    const [one, other, third] = this.#bottoms;
    const middle = Math.max(Math.min(one, other), Math.min(Math.max(one, other), third));
    const left = this.#right + across;
    const bottom = middle + up;
    this.#bottoms = [other, third, bottom];
    this.#right = left + width - 1;
    return { left, bottom };
  }
}
