// The room of one piece on a roll. Near the window its text stands in it; far away only its height is left, so that nothing moves.
import type { PageMark, PagesOptions, Publication } from "@app/core/contracts";
import { describeSelection } from "../marks-in-piece.ts";
import type { PieceInBook } from "../near-chapters.ts";
import { passOnInput } from "../pass-on-input.ts";
import { openLockedFrame } from "./locked-frame.ts";
import type { RollRoom } from "./roll-room.ts";
import { standPiece, type StandingPiece } from "./standing-piece.ts";

/** What every piece of a book shares. */
export interface PieceSurroundings extends Pick<
  PagesOptions<HTMLElement>,
  "host" | "onTap" | "onSelect" | "onMark" | "onLink" | "glass"
> {
  readonly publication: Publication;
  /** The marks of the book now. */
  readonly marks: () => readonly PageMark[];
  /** Ends what is selected in another piece. Returns whether something was. */
  readonly endOthers: (piece: RollPiece) => boolean;
  /** Something in a piece has another size, and it was laid out anew. */
  readonly onGrown: () => void;
  /** Resolves when the book is closed. */
  readonly gone: Promise<undefined>;
}

/** One piece on the roll. */
export interface RollPiece {
  readonly chapter: number;
  /** The number of the piece in its chapter. */
  readonly piece: number;
  readonly box: HTMLElement;
  /** The text, while it stands there. */
  readonly standing: () => StandingPiece | undefined;
  /** Puts the text in. */
  readonly fill: (at: PieceInBook, room: RollRoom) => Promise<void>;
  /** Makes the box as high as its text. */
  readonly fit: () => void;
  /** Takes the text out. The box stays as high as it was. */
  readonly empty: () => void;
  readonly hasSelection: () => boolean;
  readonly deselect: () => void;
}

/** Makes an empty box, which is not on the roll yet. */
export function createRollPiece(
  { chapter, piece }: PieceInBook,
  around: PieceSurroundings,
): RollPiece {
  const { box, root } = createBox();
  let standing: StandingPiece | undefined;
  let hands: ReturnType<typeof listenTo> | undefined;
  const fit = (): void => {
    if (standing !== undefined) box.style.height = `${String(standing.height())}px`;
  };
  const self: RollPiece = {
    ...{ chapter, piece, box, fit },
    standing: () => standing,
    fill: async (at, room) => {
      const frame = await openLockedFrame(root, around.publication.title, around.gone);
      if (frame === undefined) return;
      const { publication, glass, onGrown } = around;
      const text = standPiece({
        ...{ at, frame, publication, glass, room },
        onGrown: () => {
          text.layAgain();
          onGrown();
        },
      });
      standing = text;
      text.marks.set(around.marks());
      hands = listenTo(self, text, around);
      hands.listenIn(frame.document);
      const font = text.bringFont(room);
      if (font !== undefined) {
        await font;
        text.layAgain();
      }
      fit();
    },
    empty: () => {
      standing?.release();
      standing = undefined;
      hands = undefined;
      root.replaceChildren(); // with what lay over the frame
    },
    hasSelection: () => hands?.hasSelection() ?? false,
    deselect: () => hands?.deselect(),
  };
  return self;
}

function createBox(): { readonly box: HTMLElement; readonly root: ShadowRoot } {
  const box = document.createElement("div");
  Object.assign(box.style, { position: "relative", width: "100%", height: "0" });
  return { box, root: box.attachShadow({ mode: "closed" }) };
}

/** Hands on what the reader does in a piece. A tap that ends what is selected in another piece means nothing else. */
function listenTo(
  self: RollPiece,
  { at, marks, openPicture }: StandingPiece,
  { host, onTap, onSelect, onMark, onLink, endOthers }: PieceSurroundings,
): ReturnType<typeof passOnInput> {
  return passOnInput({
    host,
    around: self.box,
    findMark: marks.findAt,
    openPicture: (target, across) => endOthers(self) || openPicture(target, across),
    onTap: (across) => {
      if (!endOthers(self)) onTap(across);
    },
    onMark:
      onMark &&
      ((id, down) => {
        if (!endOthers(self)) onMark(id, down);
      }),
    onLink:
      onLink &&
      ((link) => {
        if (!endOthers(self)) onLink(link);
      }),
    onSelect: (range) => {
      if (range !== undefined) endOthers(self);
      onSelect?.(range && describeSelection(at, range, host));
    },
  });
}
