// What a chapter is called on the screen.
import type { TimedChapter } from "@app/engines/player";
import { fillText, useWords } from "../../shell/words/index.ts";
import { playerWords } from "./words.ts";

/** Returns the function that names a chapter: its title, or its number when the recording gives none. */
export function useChapterName(): (chapter: Pick<TimedChapter, "title" | "number">) => string {
  const say = useWords(playerWords);
  return ({ title, number }) =>
    title.trim() || fillText(say("chapter.noTitle"), { number: String(number + 1) });
}
