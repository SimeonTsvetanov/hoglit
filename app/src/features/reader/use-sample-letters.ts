// The letters of the sample in the sheet "Text", when no book lies above it. The app itself has only its own font, so the chosen
// one is let into its page too.
import type { ModuleContext, PageFont } from "@app/core/contracts";
import type { ReadingSettings } from "@app/core/library";
import { useEffect, useState } from "react";
import { bringFont } from "./bring-font.ts";
import { followOwnFonts } from "./own-fonts.ts";
import { USUAL } from "./text-steps.ts";

/** How the letters of the sample look. */
export interface SampleLetters {
  /** As in CSS. */
  readonly family: string;
  /** In CSS pixels. `undefined`: that of the texts of the app, which grows with the setting of the browser. */
  readonly size: number | undefined;
  readonly lineSpacing: number;
}

/** The names of the fonts that the page of the app has. */
const letIn = new Set<string>();

function letFontIn({ name, files }: PageFont): void {
  if (letIn.has(name)) return;
  letIn.add(name);
  for (const { bytes, style, weight } of files) {
    document.fonts.add(new FontFace(name, bytes, { style, weight }));
  }
}

/** Returns the letters that a new book begins with. A font that did not come leaves those of the device. */
export function useSampleLetters(
  context: ModuleContext,
  { font, size, lineSpacing }: ReadingSettings,
): SampleLetters {
  const [family, setFamily] = useState("serif");
  useEffect(() => {
    let isOver = false;
    const bring = async (): Promise<void> => {
      const brought = await bringFont(context, font);
      if (isOver || !brought.ok) return;
      letFontIn(brought.value);
      setFamily(`${CSS.escape(brought.value.name)}, serif`);
    };
    void bring();
    const end = followOwnFonts(() => void bring());
    return () => {
      isOver = true;
      end();
    };
  }, [context, font]);
  return {
    family,
    size,
    lineSpacing: lineSpacing ?? USUAL.lineSpacing,
  };
}
