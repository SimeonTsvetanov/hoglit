// Pictures for the covers of made-up books, as large as those of real ones.

/** The size of a cover in pixels. */
export interface CoverSize {
  readonly width: number;
  readonly height: number;
}

/**
 * Draws a JPEG that no other book has. Its fine lines keep it as heavy for the browser as a photograph: a flat colour would
 * be a small file and hide what a real cover costs.
 */
export async function drawCover(number: number, { width, height }: CoverSize): Promise<Blob> {
  const canvas = new OffscreenCanvas(width, height);
  const pen = canvas.getContext("2d");
  if (pen === null) throw new Error("This browser cannot draw a cover for the test.");
  const colour = (turn: number, light: number): string =>
    `hsl(${String((number * 47 + turn) % 360)} 55% ${String(light)}%)`;
  const ground = pen.createLinearGradient(0, 0, width, height);
  ground.addColorStop(0, colour(0, 30));
  ground.addColorStop(1, colour(70, 62));
  pen.fillStyle = ground;
  pen.fillRect(0, 0, width, height);
  for (let line = 0; line < 900; line += 1) {
    pen.fillStyle = colour(line * 13, 25 + (line % 50));
    const [across, down] = [(line * 7919) % width, (line * 104_729) % height];
    pen.fillRect(across, down, width / 30, height / 300);
  }
  pen.fillStyle = "white";
  pen.font = `900 ${String(width / 3)}px sans-serif`;
  pen.fillText(String(number), width / 10, height / 2);
  return canvas.convertToBlob({ type: "image/jpeg", quality: 0.85 });
}
