// What the reader wants, and what comes of it: the types that the writers of all formats share.
import type { Bytes, Result } from "@app/core/contracts";
import type { PageTarget, Screen } from "@app/core/convert";
import type { Block } from "./blocks/block.ts";
import type { BookContent } from "./content/book-content.ts";
import type { PictureShelf } from "./pictures/picture-shelf.ts";
import { type BookElement, elementsOf } from "./tree/node.ts";

/** What a book is to become. */
export interface Wishes {
  readonly target: PageTarget;
  /** For which screen the pictures and the cover are repaired. Missing: they go along as they are. */
  readonly repairFor: Screen | undefined;
  /** The words that stand in the new file, in the language of the reader. */
  readonly labels: { readonly contents: string; readonly cover: string };
  /** The new file gets an id and a time, as every EPUB has to. */
  readonly made: { readonly id: string; readonly at: Date };
}

/** What was done to the pictures. */
export interface Report {
  /** How many pictures the new file has, with the cover. */
  readonly pictures: number;
  /** How many of them were drawn anew. */
  readonly repaired: number;
  /** How many are left out, because nothing can show them. */
  readonly lost: number;
  /** `drawn`: the book had none and has one now, with its title. */
  readonly cover: "kept" | "drawn" | "none";
}

/** The new file. */
export interface Converted {
  readonly file: Blob;
  readonly report: Report;
}

/** How a conversion is followed and stopped. */
export interface Followed {
  /** Hears how much is done, from 0 to 1. */
  readonly onProgress: (part: number) => void;
  readonly signal: AbortSignal;
}

/** What the writer of a format gets. */
export interface Writing {
  readonly content: BookContent;
  readonly pictures: PictureShelf;
  readonly wishes: Wishes;
  /** To be called after each chapter with the number of those that are written. */
  readonly onChapter: (done: number) => void;
  readonly signal: AbortSignal;
}

/** Writes a book in one format. After a stop its answer is of no use. */
export type Writer = (writing: Writing) => Promise<Result<Blob>>;

/** A picture in the new file. */
export interface PlacedPicture {
  /** Its name there, such as "img-0001.jpg". */
  readonly file: string;
  readonly mediaType: string;
  /** Missing for a picture that goes along as it is and says nothing of its size. */
  readonly size: { readonly width: number; readonly height: number } | undefined;
  readonly bytes: Bytes;
}

/** Lists the names of the pictures in a chapter, in the order of its text. */
export const namesIn = (body: BookElement): readonly string[] =>
  [...elementsOf(body)].flatMap(({ attributes }) => attributes.get("data-picture") ?? []);

/** Lists the names of the pictures in blocks. */
export function namesInBlocks(blocks: readonly Block[]): readonly string[] {
  return blocks
    .flatMap((block) => {
      if (block.kind === "rule") return [];
      return block.kind === "text"
        ? block.content
        : block.rows.flatMap(({ cells }) => cells.flat());
    })
    .flatMap((inline) => (inline.kind === "picture" ? [inline.name] : []));
}
