// What a reader can choose for a wide window: how many pages of text, and on which side the contents and the settings open.
import type { Failure, ModuleContext } from "@app/core/contracts";
import type { ReadingSettings } from "@app/core/library";
import { type ReactNode, useState } from "react";
import { FailureNote } from "../../../shell/layers/index.ts";
import { swapPages, useIsSwapped } from "../../../shell/panes/index.ts";
import { ChoiceRow } from "./choice-row.tsx";

const COLUMNS = [
  { value: undefined, name: "wide.automatic" },
  { value: 1, name: "wide.one" },
  { value: 2, name: "wide.two" },
] as const;

const SIDES = [
  { value: true, name: "wide.left" },
  { value: false, name: "wide.right" },
] as const;

interface WideRowsProps {
  readonly context: ModuleContext;
  readonly settings: ReadingSettings;
  readonly choose: (change: ReadingSettings) => void;
  /** Whether each line says what it means. The sheet "Text" has no room for that. */
  readonly isExplained?: boolean;
}

/** Draws the two lines, for the sheet "Text" and for Settings. */
export function WideRows({
  context,
  settings,
  choose,
  isExplained = false,
}: WideRowsProps): ReactNode {
  const isSwapped = useIsSwapped();
  const [failure, setFailure] = useState<Failure>();
  const swap = async (next: boolean): Promise<void> => {
    setFailure(undefined);
    const kept = await swapPages(context.contextOf("shell.panes"), next);
    if (!kept.ok) setFailure(kept.error);
  };
  return (
    <>
      {/* On a roll nothing stands side by side. */}
      {settings.flow !== "roll" && (
        <ChoiceRow<ReadingSettings["columns"]>
          name="wide.columns"
          note={isExplained ? "wide.columnsNote" : undefined}
          choices={COLUMNS}
          chosen={settings.columns}
          onChoose={(columns) => {
            choose({ columns });
          }}
        />
      )}
      <ChoiceRow
        name="wide.side"
        note={isExplained ? "wide.sideNote" : undefined}
        choices={SIDES}
        chosen={isSwapped}
        onChoose={(next) => void swap(next)}
      />
      {failure && <FailureNote failure={failure} />}
    </>
  );
}
