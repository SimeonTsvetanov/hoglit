// The pictures of a piece with the glasses on them: whoever shows a piece has one thing to call after a layout.
import type { PageDress, PictureGlass, Publication } from "@app/core/contracts";
import { createNearPictures, type NearPictures, type PicturePages } from "./near-pictures.ts";
import { createPictureGlasses, type OpenPictureAt } from "./picture-glasses.ts";

/** The pictures of a piece, and what lies on them. */
export interface PagePictures extends Pick<NearPictures, "draw" | "release"> {
  /** Opens the picture under a tap, when it can be looked at closely. */
  readonly openAt: OpenPictureAt;
  /** Lays the glasses where the pictures stand now. To be called when the text was laid out anew. */
  readonly lay: () => void;
}

/** What they are made of. */
export interface PagePicturesParts {
  readonly publication: Pick<Publication, "loadPicture">;
  /** The elements with a picture, in the order of the text. */
  readonly elements: readonly Element[];
  readonly pages: PicturePages;
  /** Without it no picture has a glass. */
  readonly glass: PictureGlass | undefined;
  readonly dress: () => PageDress;
  /** Where on the page a tap turns nothing. Missing on a roll, where none does. */
  readonly isMiddle?: ((across: number) => boolean) | undefined;
  /** Whether the keyboard can go to a glass anywhere on the piece, as on a roll, which then scrolls there. */
  readonly isRoll?: boolean;
}

/** Keeps room for the pictures, before the text around them is laid out. */
export function createPagePictures(parts: PagePicturesParts): PagePictures {
  const { publication, elements, pages, glass, dress, isMiddle, isRoll = false } = parts;
  const lay = (): void => {
    glasses?.lay();
  };
  const near = createNearPictures(publication, elements, pages, lay);
  const glasses =
    glass &&
    createPictureGlasses({
      ...{ glass, colours: dress, drawn: near.drawn, loadPicture: publication.loadPicture },
      isMiddle,
      isSeen: (element) => isRoll || pages.pageOf(element) === pages.page(),
    });
  return {
    lay,
    openAt: (target, across) => glasses?.openAt(target, across) ?? false,
    draw: () => {
      near.draw();
      lay();
    },
    release: () => {
      glasses?.release();
      near.release();
    },
  };
}

/** The same for a window that shows one piece after another. */
export interface PicturesInTurn extends Pick<PagePictures, "draw" | "openAt" | "release"> {
  /** Lets go of the pictures of the last piece, and takes those of the next. */
  readonly fill: (elements: readonly Element[]) => void;
}

/** Has no pictures until the first piece comes. */
export function createPicturesInTurn(
  parts: Omit<PagePicturesParts, "elements" | "isRoll">,
): PicturesInTurn {
  let now: PagePictures | undefined;
  return {
    fill: (elements) => {
      now?.release();
      now = createPagePictures({ ...parts, elements });
    },
    draw: () => {
      now?.draw();
    },
    openAt: (target, across) => now?.openAt(target, across) ?? false,
    release: () => {
      now?.release();
    },
  };
}
