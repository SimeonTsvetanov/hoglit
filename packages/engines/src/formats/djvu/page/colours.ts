// A picture in colours, as it is before it becomes a file.

/** The points, from the lowest row up: three bytes for each, red, green and blue. */
export interface Colours {
  readonly width: number;
  readonly height: number;
  readonly points: Uint8ClampedArray<ArrayBuffer>;
}
