// Draws a page of a PDF as a picture, as sharp as it will be seen.
import type { Bytes, PageRoom } from "@app/core/contracts";
import type { PDFPageProxy } from "pdfjs-dist/legacy/build/pdf.mjs";
import { MOST_POINTS } from "./limits.ts";

/** Draws a page so large that it fills the room, whole. As PNG: letters stay sharp, and it takes no longer than a JPEG. */
export async function drawPage(page: PDFPageProxy, room: PageRoom): Promise<Bytes> {
  const viewport = page.getViewport({ scale: scaleFor(page, room) });
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.floor(viewport.width));
  canvas.height = Math.max(1, Math.floor(viewport.height));
  try {
    await page.render({ canvas, viewport }).promise;
    const picture = await toPng(canvas);
    return new Uint8Array(await picture.arrayBuffer());
  } finally {
    canvas.width = 0; // gives the memory back at once, for which Safari would wait
    page.cleanup();
  }
}

function scaleFor(page: PDFPageProxy, room: PageRoom): number {
  const { width, height } = page.getViewport({ scale: 1 });
  const filling = Math.min(room.width / width, room.height / height);
  return Math.min(filling, Math.sqrt(MOST_POINTS / (width * height)));
}

const toPng = (canvas: HTMLCanvasElement): Promise<Blob> =>
  new Promise((resolve, reject) => {
    canvas.toBlob((picture) => {
      if (picture === null) reject(new Error("The browser made no picture of the page."));
      else resolve(picture);
    }, "image/png");
  });
