// What a drawing needs on its way into a finished picture: opened files, and the canvas as a file.

/** Opens a picture, ready to be drawn. */
export async function openPicture(address: string): Promise<HTMLImageElement> {
  const picture = new Image();
  picture.src = address;
  await picture.decode();
  return picture;
}

/** Opens a drawing that was written just now, as the text of an SVG file. */
export async function openDrawing(drawing: string): Promise<HTMLImageElement> {
  const address = URL.createObjectURL(new Blob([drawing], { type: "image/svg+xml" }));
  try {
    return await openPicture(address);
  } finally {
    URL.revokeObjectURL(address);
  }
}

/** How much of a JPEG is kept: at this the letters have no shadow around them. */
const QUALITY = 0.93;

/** Makes a file of it. A PNG keeps what is clear, a JPEG is a fraction of its size. */
export function toFile(canvas: HTMLCanvasElement, type: "image/png" | "image/jpeg"): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob === null) reject(new Error("The canvas did not become a picture."));
        else resolve(blob);
      },
      type,
      QUALITY,
    );
  });
}
