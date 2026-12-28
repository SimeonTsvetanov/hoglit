// The sheet "Text" as Settings opens it: no book lies above it, so a sample stands for the page.
import type { ReadingSettings } from "@app/core/library";
import type { ReactNode } from "react";
import type { PartProps } from "../../../shell/layers/index.ts";
import { pageColourFor } from "../../../shell/look/index.ts";
import { useSampleLetters } from "../use-sample-letters.ts";
import { PageSample } from "./page-sample.tsx";
import { TextSheet } from "./text-sheet.tsx";

/** Changes what a new book begins with, and the colour and margins of all books. */
export function NewBooksSheet({ context }: PartProps): ReactNode {
  return (
    <TextSheet
      context={context}
      sample={(settings) => <SampleOfText context={context} settings={settings} />}
    />
  );
}

interface SampleOfTextProps extends PartProps {
  readonly settings: ReadingSettings;
}

function SampleOfText({ context, settings }: SampleOfTextProps): ReactNode {
  const letters = useSampleLetters(context, settings);
  return (
    <PageSample
      colour={pageColourFor(settings.pageColour)}
      letters={letters}
      warmLight={settings.warmLight}
    />
  );
}
