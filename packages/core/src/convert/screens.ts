// The screens for which a book can be prepared, and how large a picture may be on each.

/** A size in points of the screen. */
export interface Size {
  readonly width: number;
  readonly height: number;
}

/** The screens, from the smallest to the largest. */
export const SCREENS = ["small", "medium", "large"] as const;

/** The screen that a book is read on. */
export type Screen = (typeof SCREENS)[number];

/** How the pictures of a book are made. */
export interface PictureRules {
  /** A picture may be as large as this, standing or lying. */
  readonly box: Size;
  /** Without colours, for a screen that has none: such a picture is smaller and drawn sooner. */
  readonly isGrey: boolean;
  /** Of the JPEG, from 0 to 1. */
  readonly quality: number;
}

/**
 * The rules for each screen.
 *
 * @remarks
 * `small`: e-ink readers as small as a phone, 480 × 800 and 528 × 792 points, with 380 KB of memory; the box holds both.
 * `medium`: 6 and 7 inches, up to 1264 × 1680. `large`: 10 inches, 1860 × 2480. No box is above 2048 × 3072, from which on the smallest
 * readers show no cover at all. Read in their source and in the tables of their makers on 2026-12-30.
 */
export const PICTURE_RULES: Readonly<Record<Screen, PictureRules>> = {
  small: { box: { width: 528, height: 800 }, isGrey: true, quality: 0.88 },
  medium: { box: { width: 1264, height: 1680 }, isGrey: false, quality: 0.85 },
  large: { box: { width: 1860, height: 2480 }, isGrey: false, quality: 0.85 },
};

/** Makes a picture fit into a box and keeps its form. It never becomes larger. */
export function fitInto({ width, height }: Size, box: Size): Size {
  const part = Math.min(1, box.width / width, box.height / height);
  return {
    width: Math.max(1, Math.round(width * part)),
    height: Math.max(1, Math.round(height * part)),
  };
}
