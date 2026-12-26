// The notes of a text that keeps them apart from it, as an office document does.
import { attributeOf, makeElement, walk } from "../markup/markup.ts";
import { type Content, write, type WrittenText } from "./written-text.ts";

/** Puts each note to the end of the first chapter that asks for it, in the order in which it is asked for. */
export function placeNotes(
  chapters: readonly Content[],
  notes: WrittenText["notes"] = new Map(),
): readonly Content[] {
  const waiting = new Map(notes);
  return chapters.map((chapter) => {
    const placed = [];
    for (const node of walk(makeElement("", {}, chapter))) {
      if (typeof node === "string" || node.name !== "a") continue;
      const id = attributeOf(node, "href")?.slice(1) ?? "";
      const note = waiting.get(id);
      if (note === undefined) continue;
      waiting.delete(id);
      const title = write("p", "note-title", [note.mark]);
      placed.push(makeElement("div", { id, class: "note-text" }, [title, ...note.blocks]));
    }
    return placed.length === 0 ? chapter : [...chapter, write("div", "notes", placed)];
  });
}
