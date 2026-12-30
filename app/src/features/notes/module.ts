// The manifest of this module.
import { defineModule } from "@app/core/contracts";
import type { Feature } from "../../shell/layers/index.ts";
import { notesWords } from "./words.ts";

/** Describes `feature.notes`. */
export const featureNotes = defineModule({
  id: "feature.notes",
  wave: 3,
  what: "Bookmarks, highlights, notes; export to a file",
  needs: [
    "core.library",
    "core.locator",
    "core.notes",
    "engine.player",
    "platform.files",
    "platform.storage",
    "shell.layers",
    "shell.look",
    "shell.reading",
    "shell.sound",
    "shell.words",
  ],
  switchedOff: {
    by: ["release"],
    readerNotices: "No highlights or notes; existing ones stay saved",
  },
  emits: ["note.changed"],
  hears: {},
  slots: {
    "main.notes": () => import("./ui/notes-screen.tsx").then((file) => file.NotesScreen),
    "sheet.notes": () => import("./ui/notes-sheet.tsx").then((file) => file.NotesSheet),
    "sheet.note": () => import("./ui/note-sheet.tsx").then((file) => file.NoteSheet),
    "reader.opened": () => import("./follow-book.ts").then((file) => file.followBook),
    "reader.selection": () => import("./ui/selection-bar.tsx").then((file) => file.SelectionBar),
    "reader.button": () => import("./ui/bookmark-button.tsx").then((file) => file.BookmarkButton),
    "player.button": () =>
      import("./ui/bookmark-button.tsx").then((file) => file.ListeningBookmark),
    "reader.sign": () => import("./ui/bookmark-ribbon.tsx").then((file) => file.BookmarkRibbon),
  },
  menu: { place: "notes", label: "title", opens: "main.notes" },
  words: notesWords,
  publicWords: { sentence: "public.sentence", questions: [] },
} satisfies Feature);
